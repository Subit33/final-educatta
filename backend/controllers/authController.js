const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../config/db');
const { generateToken } = require('../config/auth');
const {
  sendPasswordResetOtpEmail,
  sendTeacherApplicationReceivedEmail,
  isMailConfigured
} = require('../services/email');
const { getUserPermissionKeys } = require('../services/rbac');
const { createInAppNotification } = require('../services/notificationService');

const PASSWORD_RESET_EXPIRY = '30m';
const OTP_EXPIRY_MINUTES = 10;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_MAX_ATTEMPTS = 5;

const buildPasswordResetSecret = (passwordHash) => `${process.env.JWT_SECRET}:${passwordHash}`;
const buildOtpHash = (otpCode) => {
  const pepper = process.env.JWT_SECRET || 'educatta-otp-pepper';
  return crypto.createHash('sha256').update(`${otpCode}:${pepper}`).digest('hex');
};

const generateOtpCode = () => String(Math.floor(100000 + Math.random() * 900000));

const ensurePasswordResetOtpTable = async () => {
  await db.query(`
    CREATE TABLE IF NOT EXISTS public.password_reset_otps (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
      otp_hash VARCHAR(255) NOT NULL,
      expires_at TIMESTAMP NOT NULL,
      attempt_count INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 5,
      used_at TIMESTAMP NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  await db.query(`
    CREATE INDEX IF NOT EXISTS idx_password_reset_otps_user_created
    ON public.password_reset_otps(user_id, created_at DESC)
  `);
};

const register = async (req, res) => {
  try {
    const { 
      email, 
      password, 
      role, 
      first_name, 
      last_name, 
      high_school_id,
      home_address,
      // Teacher specific fields
      date_of_birth,
      gender,
      phone_number,
      qualification,
      atar_score,
      academic_awards,
      teaching_subjects,
      tutoring_experience,
      tutoring_details,
      currently_working,
      current_job,
      current_job_duration,
      current_job_hours,
      currently_studying,
      university_course,
      study_mode,
      study_year,
      description,
      how_hear_about_us,
      available_days,
      max_hours
    } = req.body;
    
    // Check if user exists
    const userQuery = 'SELECT * FROM public.users WHERE email = $1';
    const existingUser = await db.query(userQuery, [email]);
    
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }
    
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    // Create user
    const createUserQuery = `
      INSERT INTO public.users (email, password, role, first_name, last_name)
      VALUES ($1, $2, $3, $4, $5) RETURNING *
    `;
    
    const userResult = await db.query(createUserQuery, [
      email, 
      hashedPassword, 
      role, 
      first_name, 
      last_name
    ]);
    
    const newUser = userResult.rows[0];
    
    // Create role-specific profile
    if (role === 'student') {
      const studentId = `STU${Date.now()}`;
      const createStudentQuery = `
        INSERT INTO public.students (
          user_id,
          student_id,
          date_of_birth,
          gender,
          high_school_id,
          home_address
        )
        VALUES ($1, $2, $3, $4, $5, $6)
      `;
      
      await db.query(createStudentQuery, [
        newUser.id,
        studentId,
        date_of_birth || null,
        gender || null,
        high_school_id || null,
        home_address || null
      ]);
    } else if (role === 'teacher') {
      const teacherId = `TCH${Date.now()}`;
      const createTeacherQuery = `
        INSERT INTO public.teachers (
          user_id, 
          teacher_id, 
          application_status,
          date_of_birth,
          gender,
          phone_number,
          qualification,
          atar_score,
          academic_awards,
          teaching_subjects,
          tutoring_experience,
          tutoring_details,
          currently_working,
          current_job,
          current_job_duration,
          current_job_hours,
          currently_studying,
          university_course,
          study_mode,
          study_year,
          description,
          how_hear_about_us,
          available_days,
          max_hours
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)
      `;
      
      await db.query(createTeacherQuery, [
        newUser.id, 
        teacherId, 
        'pending',
        date_of_birth || null,
        gender || null,
        phone_number || null,
        qualification || null,
        atar_score || null,
        academic_awards || null,
        teaching_subjects || [],
        tutoring_experience || false,
        tutoring_details || null,
        currently_working || false,
        current_job || null,
        current_job_duration || null,
        current_job_hours || null,
        currently_studying || false,
        university_course || null,
        study_mode || null,
        study_year || null,
        description || null,
        how_hear_about_us || null,
        available_days || [],
        max_hours || null
      ]);

      try {
        const emailResult = await sendTeacherApplicationReceivedEmail({
          to: newUser.email,
          firstName: newUser.first_name
        });

        if (!emailResult.sent) {
          console.warn(`Teacher application received email not sent for ${newUser.email}: ${emailResult.reason}`);
        }
      } catch (emailError) {
        console.warn(`Failed to send teacher application received email for ${newUser.email}:`, emailError.message);
      }

      // Notify all admins about the new teacher application
      try {
        const adminUsers = await db.query(
          `SELECT id FROM public.users WHERE role = 'admin' AND status = 'active'`
        );
        await Promise.all(adminUsers.rows.map(admin =>
          createInAppNotification({
            userId: admin.id,
            title: 'New teacher application',
            message: `${newUser.first_name} ${newUser.last_name} has submitted a tutor application and is pending review.`,
            type: 'info'
          })
        ));
      } catch (notifError) {
        console.warn(`Failed to send admin notifications for new teacher ${newUser.email}:`, notifError.message);
      }
    }
    
    // Generate token
    const token = generateToken(newUser);
    const permissions = Array.from(await getUserPermissionKeys(newUser));
    
    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        role: newUser.role,
        first_name: newUser.first_name,
        last_name: newUser.last_name,
        permissions
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Find user
    const userQuery = 'SELECT * FROM public.users WHERE email = $1';
    const result = await db.query(userQuery, [email]);
    
    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    
    const user = result.rows[0];

    if (user.status && user.status !== 'active') {
      return res.status(403).json({
        message: 'Your account has been deactivated. Please contact support for assistance.'
      });
    }
    
    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    if (user.role === 'teacher') {
      const teacherStatusResult = await db.query(
        `
          SELECT application_status
          FROM public.teachers
          WHERE user_id = $1
          ORDER BY id DESC
          LIMIT 1
        `,
        [user.id]
      );

      const teacherStatus = teacherStatusResult.rows[0]?.application_status;
      if (teacherStatus === 'rejected') {
        return res.status(403).json({
          message: 'Your teacher application was not approved. Login is disabled for this account.'
        });
      }
    }
    
    // Generate token
    const token = generateToken(user);
    const permissions = Array.from(await getUserPermissionKeys(user));
    
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        first_name: user.first_name,
        last_name: user.last_name,
        profile_picture: user.profile_picture || null,
        sign_up_status: user.sign_up_status || null,
        permissions
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getMe = async (req, res) => {
  try {
    // The user should be attached to the request by the auth middleware
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }
    
    const permissions = Array.from(await getUserPermissionKeys(req.user));

    res.json({
      user: {
        id: req.user.id,
        email: req.user.email,
        role: req.user.role,
        first_name: req.user.first_name,
        last_name: req.user.last_name,
        profile_picture: req.user.profile_picture || null,
        sign_up_status: req.user.sign_up_status || null,
        permissions
      }
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const forgotPassword = async (req, res) => {
  try {
    await ensurePasswordResetOtpTable();

    const email = (req.body?.email || '').trim().toLowerCase();

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const userResult = await db.query(
      'SELECT id, email, password FROM public.users WHERE LOWER(email) = $1 LIMIT 1',
      [email]
    );

    // Do not reveal whether the account exists.
    if (userResult.rows.length === 0) {
      return res.json({
        message: 'If an account exists for this email, an OTP has been sent and is valid for 10 minutes.'
      });
    }

    const user = userResult.rows[0];

    const cooldownQuery = `
      SELECT created_at
      FROM public.password_reset_otps
      WHERE user_id = $1 AND used_at IS NULL
      ORDER BY created_at DESC
      LIMIT 1
    `;
    const cooldownResult = await db.query(cooldownQuery, [user.id]);

    if (cooldownResult.rows.length > 0) {
      const latestCreatedAt = new Date(cooldownResult.rows[0].created_at);
      const secondsSinceLast = Math.floor((Date.now() - latestCreatedAt.getTime()) / 1000);

      if (secondsSinceLast < OTP_RESEND_COOLDOWN_SECONDS) {
        return res.status(429).json({
          message: `Please wait ${OTP_RESEND_COOLDOWN_SECONDS - secondsSinceLast}s before requesting another OTP.`
        });
      }
    }

    const otpCode = generateOtpCode();
    const otpHash = buildOtpHash(otpCode);

    await db.query(
      `
        UPDATE public.password_reset_otps
        SET used_at = NOW(), updated_at = NOW()
        WHERE user_id = $1 AND used_at IS NULL
      `,
      [user.id]
    );

    await db.query(
      `
        INSERT INTO public.password_reset_otps (
          user_id,
          otp_hash,
          expires_at,
          attempt_count,
          max_attempts
        ) VALUES ($1, $2, NOW() + ($3 || ' minutes')::interval, 0, $4)
      `,
      [user.id, otpHash, OTP_EXPIRY_MINUTES, OTP_MAX_ATTEMPTS]
    );

    const emailResult = await sendPasswordResetOtpEmail({
      to: user.email,
      otp: otpCode
    });

    if (!emailResult.sent) {
      console.warn(`Password reset OTP email not sent for ${user.email}: ${emailResult.reason}`);
    }

    console.log(`Password reset OTP generated for ${user.email}`);

    const payload = {
      message: 'If an account exists for this email, an OTP has been sent and is valid for 10 minutes.'
    };

    if (process.env.NODE_ENV !== 'production' || !isMailConfigured()) {
      payload.dev_otp = otpCode;
      payload.delivery = emailResult.sent ? 'email' : 'console/dev';
    }

    return res.json(payload);
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const resetPassword = async (req, res) => {
  try {
    await ensurePasswordResetOtpTable();

    const { token, email, otp, password } = req.body || {};

    if (!password || password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long' });
    }

    // OTP-based flow
    if (!token) {
      const normalizedEmail = (email || '').trim().toLowerCase();
      const normalizedOtp = String(otp || '').trim();

      if (!normalizedEmail || !normalizedOtp) {
        return res.status(400).json({ message: 'Email and OTP are required' });
      }

      const userResult = await db.query(
        'SELECT id FROM public.users WHERE LOWER(email) = $1 LIMIT 1',
        [normalizedEmail]
      );

      if (userResult.rows.length === 0) {
        return res.status(400).json({ message: 'Invalid OTP or email' });
      }

      const user = userResult.rows[0];

      const otpResult = await db.query(
        `
          SELECT *
          FROM public.password_reset_otps
          WHERE user_id = $1
            AND used_at IS NULL
          ORDER BY created_at DESC
          LIMIT 1
        `,
        [user.id]
      );

      if (otpResult.rows.length === 0) {
        return res.status(400).json({ message: 'Invalid OTP or email' });
      }

      const otpRecord = otpResult.rows[0];

      if (new Date(otpRecord.expires_at) < new Date()) {
        await db.query(
          'UPDATE public.password_reset_otps SET used_at = NOW(), updated_at = NOW() WHERE id = $1',
          [otpRecord.id]
        );
        return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
      }

      if (otpRecord.attempt_count >= otpRecord.max_attempts) {
        await db.query(
          'UPDATE public.password_reset_otps SET used_at = NOW(), updated_at = NOW() WHERE id = $1',
          [otpRecord.id]
        );
        return res.status(400).json({ message: 'OTP attempt limit exceeded. Please request a new OTP.' });
      }

      const expectedHash = buildOtpHash(normalizedOtp);

      if (expectedHash !== otpRecord.otp_hash) {
        await db.query(
          `
            UPDATE public.password_reset_otps
            SET attempt_count = attempt_count + 1,
                updated_at = NOW()
            WHERE id = $1
          `,
          [otpRecord.id]
        );

        return res.status(400).json({ message: 'Invalid OTP or email' });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      await db.query('BEGIN');
      try {
        await db.query(
          'UPDATE public.users SET password = $1, updated_at = NOW() WHERE id = $2',
          [hashedPassword, user.id]
        );

        await db.query(
          `
            UPDATE public.password_reset_otps
            SET used_at = NOW(), updated_at = NOW()
            WHERE user_id = $1 AND used_at IS NULL
          `,
          [user.id]
        );

        await db.query('COMMIT');
      } catch (transactionError) {
        await db.query('ROLLBACK');
        throw transactionError;
      }

      return res.json({ message: 'Password reset successful. You can now log in.' });
    }

    // Token-based flow (legacy compatibility)

    const decoded = jwt.decode(token);
    if (!decoded || !decoded.sub || decoded.type !== 'password_reset') {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    const userId = Number(decoded.sub);
    if (!Number.isFinite(userId)) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    const userResult = await db.query(
      'SELECT id, password FROM public.users WHERE id = $1 LIMIT 1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    const user = userResult.rows[0];

    try {
      jwt.verify(token, buildPasswordResetSecret(user.password));
    } catch (verifyError) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await db.query(
      'UPDATE public.users SET password = $1, updated_at = NOW() WHERE id = $2',
      [hashedPassword, user.id]
    );

    return res.json({ message: 'Password reset successful. You can now log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const logout = async (req, res) => {
  try {
    // The user should be attached to the request by the auth middleware
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    // Log the logout event for audit purposes
    console.log(`User ${req.user.email} (ID: ${req.user.id}) logged out at ${new Date().toISOString()}`);

    // In a token-based auth system, logout is primarily handled client-side.
    // The backend just confirms the logout was processed.
    // If we implement token blacklisting in the future, this is where we'd add to the blacklist.

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { register, login, getMe, forgotPassword, resetPassword, logout };