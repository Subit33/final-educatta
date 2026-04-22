const db = require('../config/db');
const {
  sendTeacherWelcomeOnboardingEmail,
  buildTeacherInPersonInterviewBookingEmail,
  buildTeacherMilestoneRedoEmail
} = require('../services/email');
const CalendlyService = require('../services/calendly');
const {
  createInAppNotification,
  sendUserEmailNotification
} = require('../services/notificationService');
const {
  serializeMilestonePayload,
  shapeMilestoneRecord
} = require('../utils/milestoneContent');
const {
  buildTeacherInterviewBookingProgressNotification
} = require('../utils/teacherApplicationNotifications');
const { syncFixedTeacherMilestones } = require('../utils/defaultTeacherMilestones');
const {
  ensureTeacherMilestoneProgressReviewColumns
} = require('../utils/teacherMilestoneProgress');

// Student Interview Management
const getPendingStudentInterviews = async (req, res) => {
  try {
    const query = `
      SELECT si.*, u.email, u.first_name, u.last_name 
      FROM public.student_interviews si
      JOIN public.students s ON si.student_id = s.id
      JOIN public.users u ON s.user_id = u.id
      WHERE si.status = 'scheduled'
      ORDER BY si.created_at DESC
    `;
    
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching student interviews:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const approveStudentInterview = async (req, res) => {
  try {
    const interviewId = parseInt(req.params.id, 10);
    
    // Get interview details
    const interviewQuery = `
      SELECT si.*, s.user_id, u.email, u.first_name, u.last_name 
      FROM public.student_interviews si
      JOIN public.students s ON si.student_id = s.id
      JOIN public.users u ON s.user_id = u.id
      WHERE si.id = $1
    `;
    
    const interviewResult = await db.query(interviewQuery, [interviewId]);
    
    if (interviewResult.rows.length === 0) {
      return res.status(404).json({ message: 'Interview not found' });
    }
    
    const interview = interviewResult.rows[0];
    
    // Start transaction
    await db.query('BEGIN');
    
    try {
      // Update interview status
      const updateInterviewQuery = `
        UPDATE public.student_interviews 
        SET status = 'approved'
        WHERE id = $1 RETURNING *
      `;
      
      await db.query(updateInterviewQuery, [interviewId]);
      
      const isSecondInterview = Boolean(interview.is_second_interview);

      if (isSecondInterview) {
        // For second interview, move student to payment_pending.
        // Access is unlocked only after a successful course payment.
        const updateStudentQuery = `
          UPDATE public.students 
          SET second_interview_completed = true,
              is_paid = false
          WHERE id = $1
        `;
        
        await db.query(updateStudentQuery, [interview.student_id]);
        
        // Update user sign_up_status to 'payment_pending'
        const updateUserQuery = `
          UPDATE public.users 
          SET sign_up_status = 'payment_pending'
          WHERE id = $1
        `;
        
        await db.query(updateUserQuery, [interview.user_id]);
        console.log('Student second interview completed and status updated to payment_pending');
      } else {
        // For first interview, activate trial period
        const trialEndDate = new Date();
        trialEndDate.setDate(trialEndDate.getDate() + 7); // 7-day trial
        
        const updateStudentQuery = `
          UPDATE public.students 
          SET trial_start_date = NOW(), trial_end_date = $1
          WHERE id = $2
        `;
        
        await db.query(updateStudentQuery, [trialEndDate, interview.student_id]);
        
        // Update user sign_up_status to 'trial'
        const updateUserQuery = `
          UPDATE public.users 
          SET sign_up_status = 'trial'
          WHERE id = $1
        `;
        
        await db.query(updateUserQuery, [interview.user_id]);
        console.log('Student trial period activated');
      }
      
      await db.query('COMMIT');

      const interviewApprovedTitle = 'Interview approved';
      const interviewApprovedMessage = isSecondInterview
        ? 'Your second interview was approved. You can now complete your course payment to unlock full access.'
        : 'Your first interview was approved. Your 7-day trial has now started.';

      try {
        await createInAppNotification({
          userId: interview.user_id,
          title: interviewApprovedTitle,
          message: interviewApprovedMessage,
          type: 'success'
        });

        await sendUserEmailNotification({
          userId: interview.user_id,
          to: interview.email,
          systemSettingKey: 'interview_reminders',
          userPreferenceKey: 'email_notifications',
          subject: isSecondInterview
            ? 'Educatta: Second Interview Approved'
            : 'Educatta: First Interview Approved',
          text: `Hi ${interview.first_name || 'there'},\n\n${interviewApprovedMessage}\n\nRegards,\nEducatta Team`,
          html: `<p>Hi ${interview.first_name || 'there'},</p><p>${interviewApprovedMessage}</p><p>Regards,<br/><strong>Educatta Team</strong></p>`
        });
      } catch (notificationError) {
        console.warn('Student interview approval notification issue:', notificationError.message);
      }
      
      res.json({
        message: `Student ${isSecondInterview ? 'second ' : 'first '}interview approved successfully`,
        interview: interviewResult.rows[0]
      });
    } catch (error) {
      await db.query('ROLLBACK');
      console.error('Error approving student interview:', error);
      res.status(500).json({ message: 'Server error' });
    }
  } catch (error) {
    console.error('Error approving student interview:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Teacher Application Management
const getPendingTeacherApplications = async (req, res) => {
  try {
    const query = `
      SELECT t.*, u.email, u.first_name, u.last_name 
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.application_status = 'pending'
      ORDER BY t.created_at DESC
    `;
    
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching teacher applications:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const approveTeacherApplication = async (req, res) => {
  try {
    const teacherId = parseInt(req.params.id, 10);
    
    if (isNaN(teacherId)) {
      return res.status(400).json({ message: 'Invalid teacher ID' });
    }
    
    // Check if teacher exists
    const checkQuery = 'SELECT * FROM public.teachers WHERE id = $1';
    const checkResult = await db.query(checkQuery, [teacherId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    // Update teacher status and ensure account access is active.
    const updateQuery = `
      UPDATE public.teachers
      SET application_status = 'approved', updated_at = NOW()
      WHERE id = $1 RETURNING *
    `;

    const result = await db.query(updateQuery, [teacherId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    // Get teacher details for email
    const teacherQuery = `
      SELECT t.*, u.email, u.first_name, u.last_name 
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [teacherId]);
    const teacher = teacherResult.rows[0];

    try {
      await db.query(
        `
          UPDATE public.users
          SET status = 'active', updated_at = NOW()
          WHERE id = $1
        `,
        [teacher.user_id]
      );

      const interviewBookingEmail = buildTeacherInPersonInterviewBookingEmail({
        firstName: teacher.first_name
      });
      const progressNotification = buildTeacherInterviewBookingProgressNotification();

      await createInAppNotification({
        userId: teacher.user_id,
        title: progressNotification.title,
        message: progressNotification.message,
        type: progressNotification.type
      });

      await sendUserEmailNotification({
        userId: teacher.user_id,
        to: teacher.email,
        systemSettingKey: 'email_notifications',
        userPreferenceKey: 'email_notifications',
        subject: interviewBookingEmail.subject,
        text: interviewBookingEmail.text,
        html: interviewBookingEmail.html
      });
    } catch (notificationError) {
      console.warn(`Teacher approval notification issue for ${teacher.email}:`, notificationError.message);
    }
    
    res.json({
      message: 'Teacher application approved successfully',
      teacher: result.rows[0]
    });
  } catch (error) {
    console.error('Error approving teacher application:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const rejectTeacherApplication = async (req, res) => {
  try {
    const teacherId = parseInt(req.params.id, 10);
    const rejectionReason = String(req.body?.reason || '').trim();
    
    if (isNaN(teacherId)) {
      return res.status(400).json({ message: 'Invalid teacher ID' });
    }
    
    // Check if teacher exists
    const checkQuery = 'SELECT * FROM public.teachers WHERE id = $1';
    const checkResult = await db.query(checkQuery, [teacherId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    // Update teacher status and block login access.
    const updateQuery = `
      UPDATE public.teachers
      SET application_status = 'rejected', updated_at = NOW()
      WHERE id = $1 RETURNING *
    `;
    
    const result = await db.query(updateQuery, [teacherId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    // Get teacher details for email
    const teacherQuery = `
      SELECT t.*, u.email, u.first_name, u.last_name 
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [teacherId]);
    const teacher = teacherResult.rows[0];

    try {
      await db.query(
        `
          UPDATE public.users
          SET status = 'inactive', updated_at = NOW()
          WHERE id = $1
        `,
        [teacher.user_id]
      );

      const reasonText = rejectionReason
        ? `\n\nReason: ${rejectionReason}`
        : '';
      const reasonHtml = rejectionReason
        ? `<p><strong>Reason:</strong> ${rejectionReason}</p>`
        : '';

      await createInAppNotification({
        userId: teacher.user_id,
        title: 'Application update',
        message: 'Your tutor application was not approved at this stage.',
        type: 'warning'
      });

      await sendUserEmailNotification({
        userId: teacher.user_id,
        to: teacher.email,
        systemSettingKey: 'email_notifications',
        userPreferenceKey: 'email_notifications',
        subject: 'Educatta Application Update',
        text: `Hi ${teacher.first_name || 'there'},\n\nThank you for your interest in tutoring with Educatta.\n\nAfter review, we are sorry to let you know we cannot proceed with your application at this stage.${reasonText}\n\nRegards,\nEducatta Team`,
        html: `<p>Hi ${teacher.first_name || 'there'},</p><p>Thank you for your interest in tutoring with Educatta.</p><p>After review, we are sorry to let you know we cannot proceed with your application at this stage.</p>${reasonHtml}<p>Regards,<br/><strong>Educatta Team</strong></p>`
      });
    } catch (notificationError) {
      console.warn(`Teacher rejection notification issue for ${teacher.email}:`, notificationError.message);
    }
    
    res.json({
      message: 'Teacher application rejected',
      teacher: result.rows[0]
    });
  } catch (error) {
    console.error('Error rejecting teacher application:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Teacher Interview Management
const getTeacherInterviews = async (req, res) => {
  try {
    const query = `
      SELECT ti.*, u.email, u.first_name, u.last_name 
      FROM public.teacher_interviews ti
      JOIN public.teachers t ON ti.teacher_id = t.id
      JOIN public.users u ON t.user_id = u.id
      WHERE ti.status = 'scheduled'
      ORDER BY ti.start_time ASC
    `;
    
    const result = await db.query(query);
    const rows = result.rows;

    // Best-effort: re-sync each interview's start_time from Calendly.
    // This repairs records where a teacher rescheduled directly via Calendly
    // (native reschedule link) and our webhook was not yet configured.
    const syncedRows = await Promise.all(rows.map(async (row) => {
      if (!row.email) return row;
      try {
        const activeEvents = await CalendlyService.getActiveEventsForInvitee(row.email);
        if (!activeEvents.length) return row;

        // Pick the soonest upcoming active event
        const latest = activeEvents[0];
        if (!latest.start_time) return row;

        const storedTime = new Date(row.start_time).getTime();
        const calendlyTime = new Date(latest.start_time).getTime();

        if (Math.abs(storedTime - calendlyTime) > 60_000) {
          // Times differ by more than 1 minute — update DB and return corrected row
          await db.query(
            `UPDATE public.teacher_interviews
             SET event_uri = $1, start_time = $2, end_time = $3, updated_at = NOW()
             WHERE id = $4`,
            [latest.uri, latest.start_time, latest.end_time, row.id]
          );
          console.log(`Synced interview ${row.id}: ${row.start_time} → ${latest.start_time}`);
          return { ...row, start_time: latest.start_time, end_time: latest.end_time, event_uri: latest.uri };
        }
      } catch (err) {
        // Non-fatal — just use the stored value if Calendly is unreachable
        console.warn(`Could not sync interview ${row.id} from Calendly:`, err.message);
      }
      return row;
    }));

    res.json(syncedRows);
  } catch (error) {
    console.error('Error fetching teacher interviews:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const approveTeacherInterview = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Update interview status
    const updateQuery = `
      UPDATE public.teacher_interviews 
      SET status = 'approved', updated_at = NOW()
      WHERE id = $1 RETURNING *
    `;
    
    const result = await db.query(updateQuery, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Interview not found' });
    }
    
    // Get teacher_id from the interview
    const teacherId = result.rows[0].teacher_id;
    
    // Update teacher status - interview is complete and milestones should unlock immediately.
    await db.query(
      `
        UPDATE public.teachers
        SET interview_completed = true,
            interview_scheduled = true,
            application_status = 'interview_completed',
            updated_at = NOW()
        WHERE id = $1
      `,
      [teacherId]
    );

    try {
      const teacherContactQuery = `
        SELECT u.email, u.first_name
        FROM public.teachers t
        JOIN public.users u ON t.user_id = u.id
        WHERE t.id = $1
      `;
      const teacherContactResult = await db.query(teacherContactQuery, [teacherId]);
      const teacherContact = teacherContactResult.rows[0];

      if (teacherContact?.email) {
        const emailResult = await sendTeacherWelcomeOnboardingEmail({
          to: teacherContact.email,
          firstName: teacherContact.first_name
        });

        if (!emailResult.sent) {
          console.warn(`Teacher onboarding email not sent for ${teacherContact.email}: ${emailResult.reason}`);
        }
      }
    } catch (emailError) {
      console.warn(`Failed to send teacher onboarding email after interview approval ${id}:`, emailError.message);
    }
    
    res.json({
      message: 'Teacher interview approved successfully',
      interview: result.rows[0]
    });
  } catch (error) {
    console.error('Error approving teacher interview:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Milestone Management
const getMilestones = async (req, res) => {
  try {
    await syncFixedTeacherMilestones();

    const query = `
      SELECT * FROM public.milestones
      WHERE is_active = true
      ORDER BY order_index
    `;
    
    const result = await db.query(query);
    res.json(result.rows.map((milestone) => shapeMilestoneRecord(milestone)));
  } catch (error) {
    console.error('Error fetching milestones:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const createMilestone = async (req, res) => {
  try {
    const { title, summary, description, order_index, is_active = true } = req.body;
    
    // Validation
    if (!title || !(summary || description)) {
      return res.status(400).json({ message: 'Title and summary are required' });
    }
    
    if (!order_index || order_index < 1) {
      return res.status(400).json({ message: 'Valid order index is required' });
    }

    const serializedDescription = serializeMilestonePayload(req.body);
    
    const query = `
      INSERT INTO public.milestones (title, description, order_index, is_active)
      VALUES ($1, $2, $3, $4) RETURNING *
    `;
    
    const result = await db.query(query, [title, serializedDescription, order_index, is_active]);
    
    res.status(201).json({
      message: 'Milestone created successfully',
      milestone: shapeMilestoneRecord(result.rows[0])
    });
  } catch (error) {
    console.error('Error creating milestone:', error);
    res.status(500).json({ message: 'Server error' });
  }
};


const updateMilestone = async (req, res) => {
  try {
    const milestoneId = parseInt(req.params.id, 10);
    const { title, summary, description, order_index, is_active } = req.body;
    
    if (isNaN(milestoneId)) {
      return res.status(400).json({ message: 'Invalid milestone ID' });
    }
    
    // Validation
    if (!title || !(summary || description)) {
      return res.status(400).json({ message: 'Title and summary are required' });
    }
    
    if (!order_index || order_index < 1) {
      return res.status(400).json({ message: 'Valid order index is required' });
    }
    
    // Check if milestone exists
    const checkQuery = 'SELECT * FROM public.milestones WHERE id = $1';
    const checkResult = await db.query(checkQuery, [milestoneId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Milestone not found' });
    }
    
    const serializedDescription = serializeMilestonePayload(req.body);

    const query = `
      UPDATE public.milestones 
      SET title = $1, description = $2, order_index = $3, is_active = $4, updated_at = NOW()
      WHERE id = $5 RETURNING *
    `;
    
    const result = await db.query(query, [title, serializedDescription, order_index, is_active, milestoneId]);
    
    res.json({
      message: 'Milestone updated successfully',
      milestone: shapeMilestoneRecord(result.rows[0])
    });
  } catch (error) {
    console.error('Error updating milestone:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const deleteMilestone = async (req, res) => {
  try {
    const milestoneId = parseInt(req.params.id, 10);
    
    if (isNaN(milestoneId)) {
      return res.status(400).json({ message: 'Invalid milestone ID' });
    }
    
    // Check if milestone exists
    const checkQuery = 'SELECT * FROM public.milestones WHERE id = $1';
    const checkResult = await db.query(checkQuery, [milestoneId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Milestone not found' });
    }
    
    // Check if milestone is in use
    const progressQuery = 'SELECT COUNT(*) as count FROM public.teacher_milestone_progress WHERE milestone_id = $1';
    const progressResult = await db.query(progressQuery, [milestoneId]);
    
    if (parseInt(progressResult.rows[0].count, 10) > 0) {
      const archiveQuery = `
        UPDATE public.milestones
        SET is_active = false, updated_at = NOW()
        WHERE id = $1
        RETURNING *
      `;

      const archiveResult = await db.query(archiveQuery, [milestoneId]);

      return res.json({
        message: 'Milestone is already assigned to teachers, so it was archived instead of permanently deleted.',
        milestone: shapeMilestoneRecord(archiveResult.rows[0]),
        archived: true
      });
    }
    
    const query = `
      DELETE FROM public.milestones 
      WHERE id = $1
    `;
    
    const result = await db.query(query, [milestoneId]);
    
    res.json({
      message: 'Milestone deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting milestone:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// General Interview Rejection (for both student and teacher)
const rejectInterview = async (req, res) => {
  try {
    const interviewId = parseInt(req.params.id, 10);
    const { userType } = req.body; // 'student' or 'teacher'
    const cancellationReason = String(req.body?.cancellationReason || '').trim();

    if (!Number.isFinite(interviewId)) {
      return res.status(400).json({ message: 'Invalid interview ID' });
    }
    
    if (!userType || !['student', 'teacher'].includes(userType)) {
      return res.status(400).json({ message: 'Valid user type (student or teacher) is required' });
    }
    
    console.log('Rejecting interview:', interviewId, 'userType:', userType);
    
    // Determine table based on user type
    const tableName = userType === 'student' ? 'student_interviews' : 'teacher_interviews';
    
    // Check if interview exists
    const checkQuery = `SELECT * FROM public.${tableName} WHERE id = $1`;
    const checkResult = await db.query(checkQuery, [interviewId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Interview not found' });
    }
    
    // Update interview status
    const updateQuery = `
      UPDATE public.${tableName}
      SET status = 'rejected', updated_at = NOW()
      WHERE id = $1 RETURNING *
    `;
    
    const result = await db.query(updateQuery, [interviewId]);

    let userContact = null;
    if (userType === 'student') {
      const studentContactQuery = `
        SELECT u.id AS user_id, u.email, u.first_name
        FROM public.students s
        JOIN public.users u ON u.id = s.user_id
        WHERE s.id = $1
      `;
      const studentContactResult = await db.query(studentContactQuery, [result.rows[0].student_id]);
      userContact = studentContactResult.rows[0] || null;
    } else {
      const teacherContactQuery = `
        SELECT u.id AS user_id, u.email, u.first_name
        FROM public.teachers t
        JOIN public.users u ON u.id = t.user_id
        WHERE t.id = $1
      `;
      const teacherContactResult = await db.query(teacherContactQuery, [result.rows[0].teacher_id]);
      userContact = teacherContactResult.rows[0] || null;
    }
    
    // If it's a teacher interview, also update teacher status
    if (userType === 'teacher') {
      await db.query(
        'UPDATE public.teachers SET application_status = $1, updated_at = NOW() WHERE id = $2',
        ['rejected', result.rows[0].teacher_id]
      );

      if (userContact?.user_id) {
        await db.query(
          `
            UPDATE public.users
            SET status = 'inactive', updated_at = NOW()
            WHERE id = $1
          `,
          [userContact.user_id]
        );
      }
    }

    if (userContact?.user_id) {
      try {
        const title = 'Interview update';
        const reasonSuffix = cancellationReason ? ` Reason: ${cancellationReason}` : '';
        const message = userType === 'teacher'
          ? `Your interview was cancelled by admin and your application has been closed.${reasonSuffix}`
          : `Your interview was not approved. Please check your dashboard for next steps.${reasonSuffix}`;

        await createInAppNotification({
          userId: userContact.user_id,
          title,
          message,
          type: 'warning'
        });

        await sendUserEmailNotification({
          userId: userContact.user_id,
          to: userContact.email,
          systemSettingKey: 'interview_reminders',
          userPreferenceKey: 'email_notifications',
          subject: `Educatta ${userType === 'student' ? 'Student' : 'Teacher'} Interview Update`,
          text: `Hi ${userContact.first_name || 'there'},\n\n${message}\n\nRegards,\nEducatta Team`,
          html: `<p>Hi ${userContact.first_name || 'there'},</p><p>${message}</p>${cancellationReason ? `<p><strong>Cancellation reason:</strong> ${cancellationReason}</p>` : ''}<p>Regards,<br/><strong>Educatta Team</strong></p>`
        });
      } catch (notificationError) {
        console.warn(`Interview rejection notification issue (${userType}):`, notificationError.message);
      }
    }
    
    res.json({
      message: `${userType.charAt(0).toUpperCase() + userType.slice(1)} interview rejected`,
      interview: result.rows[0]
    });
  } catch (error) {
    console.error('Error rejecting interview:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getAllTeachers = async (req, res) => {
  try {
    console.log('Query parameters:', req.query); // Add this for debugging
    
    const { page = 1, limit = 10, search = '', status = 'all' } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT t.*, u.first_name, u.last_name, u.email, u.phone_number, u.status as user_status, u.created_at
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.is_deleted = false
    `;

    const queryParams = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (u.first_name ILIKE $${paramIndex} OR u.last_name ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex} OR t.teacher_id ILIKE $${paramIndex})`;
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    if (status !== 'all') {
      query += ` AND t.application_status = $${paramIndex}`;
      queryParams.push(status);
      paramIndex++;
    }

    query += ` ORDER BY u.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, offset);

    console.log('Final query:', query); // Add this for debugging
    console.log('Query params:', queryParams); // Add this for debugging

    const result = await db.query(query, queryParams);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.is_deleted = false
    `;
    const countParams = [];
    let countIndex = 1;

    if (search) {
      countQuery += ` AND (u.first_name ILIKE $${countIndex} OR u.last_name ILIKE $${countIndex} OR u.email ILIKE $${countIndex} OR t.teacher_id ILIKE $${countIndex})`;
      countParams.push(`%${search}%`);
      countIndex++;
    }

    if (status !== 'all') {
      countQuery += ` AND t.application_status = $${countIndex}`;
      countParams.push(status);
    }

    const countResult = await db.query(countQuery, countParams);
    const totalTeachers = parseInt(countResult.rows[0].total);

    res.json({
      teachers: result.rows,
      pagination: {
        total: totalTeachers,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(totalTeachers / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching all teachers:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getTeacherById = async (req, res) => {
  try {
    await ensureTeacherMilestoneProgressReviewColumns();
    const teacherId = parseInt(req.params.id, 10);
    
    console.log('Getting teacher by ID:', teacherId); // Add this for debugging
    
    if (isNaN(teacherId)) {
      return res.status(400).json({ message: 'Invalid teacher ID' });
    }
    
    // Get teacher details with all information
    const teacherQuery = `
      SELECT
        t.*,
        u.email,
        u.first_name,
        u.last_name,
        u.phone_number AS user_phone_number,
        COALESCE(NULLIF(t.phone_number, ''), NULLIF(u.phone_number, '')) AS contact_phone_number,
        u.created_at AS user_created_at
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.id = $1 AND t.is_deleted = false
    `;
    
    const teacherResult = await db.query(teacherQuery, [teacherId]);
    
    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacher = teacherResult.rows[0];
    
    // Get milestone progress
    const milestoneQuery = `
      SELECT m.*, tmp.is_completed, tmp.completed_at, tmp.admin_redo_required, tmp.admin_review_note, tmp.admin_reviewed_at
      FROM public.milestones m
      LEFT JOIN public.teacher_milestone_progress tmp ON m.id = tmp.milestone_id AND tmp.teacher_id = $1
      WHERE m.is_active = true
      ORDER BY m.order_index
    `;
    
    const milestoneResult = await db.query(milestoneQuery, [teacherId]);
    teacher.milestones = milestoneResult.rows.map((milestone) =>
      shapeMilestoneRecord(milestone, { includeAnswers: false })
    );
    
    // Get interview history
    const interviewQuery = `
      SELECT * FROM public.teacher_interviews
      WHERE teacher_id = $1
      ORDER BY created_at DESC
    `;
    
    const interviewResult = await db.query(interviewQuery, [teacherId]);
    teacher.interviews = interviewResult.rows;

    // Get milestone submissions so admins can review uploaded evidence and saved responses.
    const milestoneSubmissionQuery = `
      SELECT
        tms.*,
        m.title AS milestone_title
      FROM public.teacher_milestone_submissions tms
      LEFT JOIN public.milestones m ON m.id = tms.milestone_id
      WHERE tms.teacher_id = $1
      ORDER BY tms.updated_at DESC
    `;

    const milestoneSubmissionResult = await db.query(milestoneSubmissionQuery, [teacherId]);
    const normalizedSubmissions = milestoneSubmissionResult.rows.map((submission) => ({
      ...submission,
      file_url: submission.file_path || null
    }));
    teacher.milestone_submissions = normalizedSubmissions;
    teacher.wwcc_submissions = normalizedSubmissions.filter((submission) => submission.submission_type === 'wwcc');
    
    res.json(teacher);
  } catch (error) {
    console.error('Error fetching teacher details:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const requestTeacherMilestoneRedo = async (req, res) => {
  try {
    await ensureTeacherMilestoneProgressReviewColumns();
    const teacherId = parseInt(req.params.id, 10);
    const milestoneId = parseInt(req.params.milestoneId, 10);
    const reviewNote = String(req.body?.note || '').trim();

    if (Number.isNaN(teacherId) || Number.isNaN(milestoneId)) {
      return res.status(400).json({ message: 'Valid teacher and milestone IDs are required.' });
    }

    const teacherResult = await db.query(
      `
        SELECT t.id, t.user_id, u.email, u.first_name, t.application_status
        FROM public.teachers t
        JOIN public.users u ON u.id = t.user_id
        WHERE t.id = $1 AND t.is_deleted = false
      `,
      [teacherId]
    );

    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found.' });
    }

    const milestoneResult = await db.query(
      'SELECT id, title FROM public.milestones WHERE id = $1 AND is_active = true',
      [milestoneId]
    );

    if (milestoneResult.rows.length === 0) {
      return res.status(404).json({ message: 'Milestone not found.' });
    }

    const teacher = teacherResult.rows[0];
    const milestone = milestoneResult.rows[0];

    await db.query('BEGIN');

    await db.query(
      `
        INSERT INTO public.teacher_milestone_progress (
          uuid,
          teacher_id,
          milestone_id,
          is_completed,
          completed_at,
          admin_redo_required,
          admin_review_note,
          admin_reviewed_at
        )
        VALUES (gen_random_uuid(), $1, $2, false, NULL, true, $3, NOW())
        ON CONFLICT (teacher_id, milestone_id)
        DO UPDATE SET
          is_completed = false,
          completed_at = NULL,
          admin_redo_required = true,
          admin_review_note = $3,
          admin_reviewed_at = NOW()
      `,
      [teacherId, milestoneId, reviewNote || null]
    );

    const completedCountResult = await db.query(
      `
        SELECT COUNT(*)::int AS completed_count
        FROM public.teacher_milestone_progress tmp
        JOIN public.milestones m ON m.id = tmp.milestone_id
        WHERE tmp.teacher_id = $1 AND tmp.is_completed = true AND m.is_active = true
      `,
      [teacherId]
    );

    const completedCount = completedCountResult.rows[0]?.completed_count || 0;

    await db.query(
      'UPDATE public.teachers SET milestones_completed = $1, application_status = $2, updated_at = NOW() WHERE id = $3',
      [completedCount, 'interview_completed', teacherId]
    );

    await db.query('COMMIT');

    await createInAppNotification({
      userId: teacher.user_id,
      title: 'Milestone needs to be redone',
      message: reviewNote
        ? `${milestone.title} needs to be completed again. Admin note: ${reviewNote}`
        : `${milestone.title} needs to be completed again. Please review and resubmit it.`,
      type: 'warning'
    });

    if (teacher.email) {
      const milestoneRedoEmail = buildTeacherMilestoneRedoEmail({
        firstName: teacher.first_name,
        milestoneTitle: milestone.title,
        note: reviewNote,
        dashboardUrl: process.env.TEACHER_PORTAL_URL || (process.env.FRONTEND_URL ? `${process.env.FRONTEND_URL.replace(/\/$/, '')}/teacher/dashboard` : undefined)
      });

      await sendUserEmailNotification({
        userId: teacher.user_id,
        to: teacher.email,
        systemSettingKey: 'email_notifications',
        userPreferenceKey: 'email_notifications',
        subject: milestoneRedoEmail.subject,
        text: milestoneRedoEmail.text,
        html: milestoneRedoEmail.html
      });
    }

    res.json({
      message: 'Milestone marked for redo successfully.',
      teacherId,
      milestoneId,
      reviewNote: reviewNote || null
    });
  } catch (error) {
    try {
      await db.query('ROLLBACK');
    } catch (_rollbackError) {
      // ignore rollback errors
    }
    console.error('Error requesting milestone redo:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
const getDashboardStats = async (req, res) => {
  try {
    const stats = {};
    
    // --- User Counts ---
    const totalStudentsQuery = 'SELECT COUNT(*) as count FROM public.students WHERE is_deleted = false';
    const totalStudentsResult = await db.query(totalStudentsQuery);
    stats.totalStudents = parseInt(totalStudentsResult.rows[0].count);

    const totalTeachersQuery = 'SELECT COUNT(*) as count FROM public.teachers WHERE is_deleted = false';
    const totalTeachersResult = await db.query(totalTeachersQuery);
    stats.totalTeachers = parseInt(totalTeachersResult.rows[0].count);
    
    // --- Status-Specific Counts ---
    const activeTeachersQuery = 'SELECT COUNT(*) as count FROM public.teachers WHERE application_status = $1 AND is_deleted = false';
    const activeTeachersResult = await db.query(activeTeachersQuery, ['active']);
    stats.activeTeachers = parseInt(activeTeachersResult.rows[0].count);

    const pendingTeacherApplicationsQuery = 'SELECT COUNT(*) as count FROM public.teachers WHERE application_status = $1 AND is_deleted = false';
    const pendingTeacherApplicationsResult = await db.query(pendingTeacherApplicationsQuery, ['pending']);
    stats.pendingTeacherApplications = parseInt(pendingTeacherApplicationsResult.rows[0].count);

    const pendingStudentInterviewsQuery = 'SELECT COUNT(*) as count FROM public.student_interviews WHERE status = $1';
    const pendingStudentInterviewsResult = await db.query(pendingStudentInterviewsQuery, ['scheduled']);
    stats.pendingStudentInterviews = parseInt(pendingStudentInterviewsResult.rows[0].count);

     const teacherInterviewsQuery = `
      SELECT COUNT(*) as count
      FROM public.teacher_interviews
      WHERE status = 'scheduled'
    `;
    
    const teacherInterviewsResult = await db.query(teacherInterviewsQuery);
    const pendingTeacherInterviews = parseInt(teacherInterviewsResult.rows[0].count);
    
    const pendingTeacherInterviewsQuery = 'SELECT COUNT(*) as count FROM public.teacher_interviews WHERE status = $1';
    const pendingTeacherInterviewsResult = await db.query(pendingTeacherInterviewsQuery, ['scheduled']);
    stats.pendingTeacherInterviews = parseInt(pendingTeacherInterviewsResult.rows[0].count);
    
    // --- Recent Activity (This Month) ---
    const newStudentsThisMonthQuery = `
      SELECT COUNT(*) as count FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      WHERE s.is_deleted = false AND u.created_at >= date_trunc('month', CURRENT_DATE)
    `;
    const newStudentsResult = await db.query(newStudentsThisMonthQuery);
    stats.newStudentsThisMonth = parseInt(newStudentsResult.rows[0].count);

    const newTeachersThisMonthQuery = `
      SELECT COUNT(*) as count FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE t.is_deleted = false AND u.created_at >= date_trunc('month', CURRENT_DATE)
    `;
    const newTeachersResult = await db.query(newTeachersThisMonthQuery);
    stats.newTeachersThisMonth = parseInt(newTeachersResult.rows[0].count);
    
    // --- Data for Charts (Status Distribution) ---
    const studentStatusQuery = `
      SELECT u.sign_up_status, COUNT(*) as count
      FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      WHERE s.is_deleted = false
      GROUP BY u.sign_up_status
      ORDER BY count DESC
    `;
    const studentStatusResult = await db.query(studentStatusQuery);
    stats.studentStatusDistribution = studentStatusResult.rows;

    const teacherStatusQuery = `
      SELECT application_status, COUNT(*) as count
      FROM public.teachers
      WHERE is_deleted = false
      GROUP BY application_status
      ORDER BY count DESC
    `;
    const teacherStatusResult = await db.query(teacherStatusQuery);
    stats.teacherStatusDistribution = teacherStatusResult.rows;
    
    // --- Additional Stats for a Richer Dashboard ---
    const paidStudentsQuery = 'SELECT COUNT(*) as count FROM public.students WHERE is_paid = true AND is_deleted = false';
    const paidStudentsResult = await db.query(paidStudentsQuery);
    stats.paidStudents = parseInt(paidStudentsResult.rows[0].count);

    const trialStudentsQuery = 'SELECT COUNT(*) as count FROM public.students WHERE trial_end_date >= NOW() AND is_deleted = false';
    const trialStudentsResult = await db.query(trialStudentsQuery);
    stats.trialStudents = parseInt(trialStudentsResult.rows[0].count);

    res.json(stats);
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get interview by ID (for detailed view)
const getInterviewById = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const { userType } = req.query; // 'student' or 'teacher'
    
    if (!userType || !['student', 'teacher'].includes(userType)) {
      return res.status(400).json({ message: 'Valid user type (student or teacher) is required' });
    }
    
    // Determine table based on user type
    const tableName = userType === 'student' ? 'student_interviews' : 'teacher_interviews';
    
    let query;
    if (userType === 'student') {
      query = `
        SELECT si.*, u.email, u.first_name, u.last_name 
        FROM public.student_interviews si
        JOIN public.students s ON si.student_id = s.id
        JOIN public.users u ON s.user_id = u.id
        WHERE si.id = $1
      `;
    } else {
      query = `
        SELECT ti.*, u.email, u.first_name, u.last_name 
        FROM public.teacher_interviews ti
        JOIN public.teachers t ON ti.teacher_id = t.id
        JOIN public.users u ON t.user_id = u.id
        WHERE ti.id = $1
      `;
    }
    
    const result = await db.query(query, [interviewId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Interview not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching interview details:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all interviews (for admin dashboard)
const getAllInterviews = async (req, res) => {
  try {
    const { userType } = req.query; // 'student', 'teacher', or 'all'
    
    let query;
    if (userType === 'student') {
      query = `
        SELECT si.*, u.email, u.first_name, u.last_name, 'student' as user_type
        FROM public.student_interviews si
        JOIN public.students s ON si.student_id = s.id
        JOIN public.users u ON s.user_id = u.id
        ORDER BY si.created_at DESC
      `;
    } else if (userType === 'teacher') {
      query = `
        SELECT ti.*, u.email, u.first_name, u.last_name, 'teacher' as user_type
        FROM public.teacher_interviews ti
        JOIN public.teachers t ON ti.teacher_id = t.id
        JOIN public.users u ON t.user_id = u.id
        ORDER BY ti.created_at DESC
      `;
    } else {
      // Get both student and teacher interviews
      query = `
        SELECT si.*, u.email, u.first_name, u.last_name, 'student' as user_type
        FROM public.student_interviews si
        JOIN public.students s ON si.student_id = s.id
        JOIN public.users u ON s.user_id = u.id
        
        UNION ALL
        
        SELECT ti.*, u.email, u.first_name, u.last_name, 'teacher' as user_type
        FROM public.teacher_interviews ti
        JOIN public.teachers t ON ti.teacher_id = t.id
        JOIN public.users u ON t.user_id = u.id
        
        ORDER BY created_at DESC
      `;
    }
    
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching all interviews:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Student Management Functions
const getAllStudents = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = 'all' } = req.query;
    const offset = (page - 1) * limit;

    let query = `
          SELECT s.id, s.student_id, s.is_paid, s.trial_start_date, s.trial_end_date,
            u.id as user_id, u.first_name, u.last_name, u.email, u.phone_number, u.sign_up_status, u.status as user_status, u.created_at,
             hs.name as high_school_name
      FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      LEFT JOIN public.high_schools hs ON s.high_school_id = hs.id
      WHERE s.is_deleted = false
    `;

    const queryParams = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (u.first_name ILIKE $${paramIndex} OR u.last_name ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex} OR s.student_id ILIKE $${paramIndex})`;
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    if (status !== 'all') {
      query += ` AND u.sign_up_status = $${paramIndex}`;
      queryParams.push(status);
      paramIndex++;
    }

    query += ` ORDER BY u.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, offset);

    const result = await db.query(query, queryParams);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      WHERE s.is_deleted = false
    `;
    const countParams = [];
    let countIndex = 1;

    if (search) {
      countQuery += ` AND (u.first_name ILIKE $${countIndex} OR u.last_name ILIKE $${countIndex} OR u.email ILIKE $${countIndex} OR s.student_id ILIKE $${countIndex})`;
      countParams.push(`%${search}%`);
      countIndex++;
    }

    if (status !== 'all') {
      countQuery += ` AND u.sign_up_status = $${countIndex}`;
      countParams.push(status);
    }

    const countResult = await db.query(countQuery, countParams);
    const totalStudents = parseInt(countResult.rows[0].total);

    res.json({
      students: result.rows,
      pagination: {
        total: totalStudents,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(totalStudents / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching all students:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getStudentById = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get basic student and user info
    const studentQuery = `
      SELECT s.*, u.first_name, u.last_name, u.email, u.phone_number, u.sign_up_status, u.status as user_status, u.created_at,
             hs.name as high_school_name
      FROM public.students s
      JOIN public.users u ON s.user_id = u.id
      LEFT JOIN public.high_schools hs ON s.high_school_id = hs.id
      WHERE s.id = $1 AND s.is_deleted = false
    `;
    
    const studentResult = await db.query(studentQuery, [id]);
    
    if (studentResult.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    const student = studentResult.rows[0];
    
    // ... rest of the function remains the same
    
    res.json(student);
  } catch (error) {
    console.error('Error fetching student details:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateStudentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { sign_up_status, is_paid, trial_start_date, trial_end_date } = req.body;
    
    // Get the user_id associated with this student
    const getStudentQuery = 'SELECT user_id FROM public.students WHERE id = $1';
    const studentResult = await db.query(getStudentQuery, [id]);
    
    if (studentResult.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    const userId = studentResult.rows[0].user_id;
    
    // Update the students table
    const updateStudentQuery = `
      UPDATE public.students 
      SET is_paid = $1, trial_start_date = $2, trial_end_date = $3, updated_at = NOW()
      WHERE id = $4 RETURNING *
    `;
    
    const studentValues = [is_paid, trial_start_date, trial_end_date, id];
    await db.query(updateStudentQuery, studentValues);
    
    // Update the users table for the sign_up_status
    const updateUserQuery = `
      UPDATE public.users 
      SET sign_up_status = $1
      WHERE id = $2 RETURNING *
    `;
    
    const userValues = [sign_up_status, userId];
    await db.query(updateUserQuery, userValues);
    
    res.json({
      message: 'Student status updated successfully',
    });
  } catch (error) {
    console.error('Error updating student status:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Soft delete the student
    const updateStudentQuery = `
      UPDATE public.students SET is_deleted = true WHERE id = $1
    `;
    await db.query(updateStudentQuery, [id]);
    
    // Soft delete the associated user
    const getStudentQuery = 'SELECT user_id FROM public.students WHERE id = $1';
    const studentResult = await db.query(getStudentQuery, [id]);
    
    if (studentResult.rows.length > 0) {
      const userId = studentResult.rows[0].user_id;
      const updateUserQuery = `
        UPDATE public.users SET is_deleted = true WHERE id = $1
      `;
      await db.query(updateUserQuery, [userId]);
    }
    
    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    console.error('Error deleting student:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateTeacherDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const { department, specialization, qualification, experience_years, application_status } = req.body;
    
    const updateQuery = `
      UPDATE public.teachers 
      SET department = $1, specialization = $2, qualification = $3, experience_years = $4, application_status = $5, updated_at = NOW()
      WHERE id = $6 RETURNING *
    `;
    
    const values = [department, specialization, qualification, experience_years, application_status, id];
    const result = await db.query(updateQuery, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    res.json({
      message: 'Teacher details updated successfully',
      teacher: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating teacher details:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// NEW: Approve student final (after profile completion)
const approveStudentFinal = async (req, res) => {
  try {
    const studentId = parseInt(req.params.id, 10);
    
    if (isNaN(studentId)) {
      return res.status(400).json({ message: 'Invalid student ID' });
    }
    
    // Get student's user_id
    const studentQuery = 'SELECT user_id FROM public.students WHERE id = $1';
    const studentResult = await db.query(studentQuery, [studentId]);
    
    if (studentResult.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    const userId = studentResult.rows[0].user_id;
    
    // Update user status to active
    const updateQuery = `
      UPDATE public.users 
      SET sign_up_status = 'active'
      WHERE id = $1
    `;
    
    await db.query(updateQuery, [userId]);
    
    // Update student to paid
    await db.query(
      'UPDATE public.students SET is_paid = true WHERE id = $1',
      [studentId]
    );

    const userQuery = `
      SELECT id, email, first_name
      FROM public.users
      WHERE id = $1
      LIMIT 1
    `;
    const userResult = await db.query(userQuery, [userId]);
    const user = userResult.rows[0];

    if (user?.id) {
      try {
        const title = 'Account approved';
        const message = 'Your student profile has been approved and your account is now active.';

        await createInAppNotification({
          userId: user.id,
          title,
          message,
          type: 'success'
        });

        await sendUserEmailNotification({
          userId: user.id,
          to: user.email,
          systemSettingKey: 'enrollment_alerts',
          userPreferenceKey: 'email_notifications',
          subject: 'Educatta: Account Approved',
          text: `Hi ${user.first_name || 'there'},\n\n${message}\n\nRegards,\nEducatta Team`,
          html: `<p>Hi ${user.first_name || 'there'},</p><p>${message}</p><p>Regards,<br/><strong>Educatta Team</strong></p>`
        });
      } catch (notificationError) {
        console.warn(`Student final approval notification issue for user ${user.id}:`, notificationError.message);
      }
    }
    
    res.json({
      message: 'Student approved successfully'
    });
  } catch (error) {
    console.error('Error approving student:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Notification Management
const getAdminNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { unreadOnly = false } = req.query;

    let query = `
      SELECT id, uuid, title, message, type, is_read, created_at
      FROM public.notifications
      WHERE user_id = $1 AND is_deleted = false
    `;

    const params = [userId];

    if (unreadOnly === 'true') {
      query += ` AND is_read = false`;
    }

    query += ` ORDER BY created_at DESC LIMIT 20`;

    const result = await db.query(query, params);

    res.json({
      success: true,
      notifications: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching admin notifications:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const markNotificationAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user.id;

    const query = `
      UPDATE public.notifications
      SET is_read = true, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1 AND user_id = $2
      RETURNING id, is_read
    `;

    const result = await db.query(query, [notificationId, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    res.json({
      success: true,
      notification: result.rows[0]
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user.id;

    const query = `
      UPDATE public.notifications
      SET is_deleted = true, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1 AND user_id = $2
      RETURNING id
    `;

    const result = await db.query(query, [notificationId, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    res.json({
      success: true,
      message: 'Notification deleted'
    });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Export all functions
module.exports = {
  // Student Interview Management
  getPendingStudentInterviews,
  approveStudentInterview,
  
  // Teacher Application Management
  getPendingTeacherApplications,
  approveTeacherApplication,
  rejectTeacherApplication,
  getAllTeachers,
  getTeacherById,
  requestTeacherMilestoneRedo,
  updateTeacherDetails,
  
  // Teacher Interview Management
  getTeacherInterviews,
  approveTeacherInterview,
  
  // Milestone Management
  getMilestones,
  createMilestone,
  updateMilestone,
  deleteMilestone,
  
  // General Interview Management
  rejectInterview,
  getInterviewById,
  getAllInterviews,
  
  // Dashboard
  getDashboardStats,

  // Student Management
  getAllStudents,
  getStudentById,
  updateStudentStatus,
  deleteStudent,
  
  // Final Approval
  approveStudentFinal,

  // Notification Management
  getAdminNotifications,
  markNotificationAsRead,
  deleteNotification
};