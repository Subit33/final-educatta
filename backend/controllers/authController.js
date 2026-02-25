const bcrypt = require('bcrypt');
const db = require('../config/db');
const { generateToken } = require('../config/auth');

const register = async (req, res) => {
  try {
    const { 
      email, 
      password, 
      role, 
      first_name, 
      last_name, 
      high_school_id,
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
        INSERT INTO public.students (user_id, student_id, high_school_id)
        VALUES ($1, $2, $3)
      `;
      
      await db.query(createStudentQuery, [
        newUser.id, 
        studentId, 
        high_school_id || null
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
    }
    
    // Generate token
    const token = generateToken(newUser);
    
    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        role: newUser.role,
        first_name: newUser.first_name,
        last_name: newUser.last_name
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
    
    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    
    // Generate token
    const token = generateToken(user);
    
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        first_name: user.first_name,
        last_name: user.last_name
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
    
    res.json({
      user: {
        id: req.user.id,
        email: req.user.email,
        role: req.user.role,
        first_name: req.user.first_name,
        last_name: req.user.last_name
      }
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { register, login, getMe };