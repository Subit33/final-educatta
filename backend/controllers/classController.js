// controllers/classController.js
const db = require('../config/db');

const SUPPORTED_CURRENCIES = ['AUD', 'USD', 'EUR', 'GBP', 'NZD', 'CAD'];

const parseNullableAmount = (value) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  return Math.round(parsed * 100) / 100;
};

const validateClassPricing = (enrollmentFee, currency) => {
  const amount = parseNullableAmount(enrollmentFee);
  const normalizedCurrency = (currency || 'AUD').toString().trim().toUpperCase();

  if (amount === null) {
    return { valid: false, message: 'Enrollment fee must be a valid number' };
  }

  if (amount <= 0) {
    return { valid: false, message: 'Enrollment fee must be greater than 0' };
  }

  if (amount > 100000) {
    return { valid: false, message: 'Enrollment fee must be less than or equal to 100000' };
  }

  if (!SUPPORTED_CURRENCIES.includes(normalizedCurrency)) {
    return { valid: false, message: `Currency must be one of: ${SUPPORTED_CURRENCIES.join(', ')}` };
  }

  return {
    valid: true,
    amount,
    currency: normalizedCurrency
  };
};

// Helper function to sanitize ID inputs
const sanitizeId = (id) => {
  if (id === null || id === undefined || String(id).trim() === '') {
    return null;
  }
  const parsedId = parseInt(id, 10);
  return isNaN(parsedId) ? null : parsedId;
};

// Get all classes (specific instances of courses)
const getAllClasses = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', campus = 'all', course = 'all' } = req.query;
    const offset = (page - 1) * limit;

    let query = `
            SELECT co.id, co.academic_year, co.term, co.start_date, co.end_date, 
             co.max_capacity, co.current_enrollment, co.status as class_status, co.campus, co.room_number,
              co.enrollment_fee, co.currency,
             u.first_name || ' ' || u.last_name as teacher_name, t.teacher_id,
             c.code, c.title as course_title, c.level as course_level
      FROM public.course_offerings co
      LEFT JOIN public.teachers t ON co.teacher_id = t.id
      LEFT JOIN public.users u ON t.user_id = u.id
      LEFT JOIN public.courses c ON co.course_id = c.id
      WHERE co.is_deleted = false
    `;

    const queryParams = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (c.title ILIKE $${paramIndex} OR c.code ILIKE $${paramIndex} OR u.first_name ILIKE $${paramIndex} OR u.last_name ILIKE $${paramIndex})`;
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    if (campus !== 'all') {
      query += ` AND co.campus = $${paramIndex}`;
      queryParams.push(campus);
      paramIndex++;
    }

    if (course !== 'all') {
      query += ` AND c.id = $${paramIndex}`;
      queryParams.push(course);
      paramIndex++;
    }

    query += ` ORDER BY co.start_date DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, offset);

    const result = await db.query(query, queryParams);
    const classes = result.rows;

    // For each class, get its schedules
    for (const classItem of classes) {
      const scheduleQuery = `
        SELECT day_of_week, start_time, end_time, room_number
        FROM public.course_schedules
        WHERE course_offering_id = $1
        ORDER BY day_of_week
      `;
      
      const scheduleResult = await db.query(scheduleQuery, [classItem.id]);
      classItem.schedules = scheduleResult.rows;
    }

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM public.course_offerings co
      LEFT JOIN public.courses c ON co.course_id = c.id
      LEFT JOIN public.teachers t ON co.teacher_id = t.id
      LEFT JOIN public.users u ON t.user_id = u.id
      WHERE co.is_deleted = false
    `;
    const countParams = [];
    let countIndex = 1;

    if (search) {
      countQuery += ` AND (c.title ILIKE $${countIndex} OR c.code ILIKE $${countIndex} OR u.first_name ILIKE $${countIndex} OR u.last_name ILIKE $${countIndex})`;
      countParams.push(`%${search}%`);
      countIndex++;
    }

    if (campus !== 'all') {
      countQuery += ` AND co.campus = $${countIndex}`;
      countParams.push(campus);
      countIndex++;
    }

    if (course !== 'all') {
      countQuery += ` AND c.id = $${countIndex}`;
      countParams.push(course);
      countIndex++;
    }

    const countResult = await db.query(countQuery, countParams);
    const totalClasses = parseInt(countResult.rows[0].total);

    res.json({
      classes: classes,
      pagination: {
        total: totalClasses,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(totalClasses / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching classes:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get class by ID with schedules
const getClassById = async (req, res) => {
  try {
    const classId = parseInt(req.params.id, 10);
    
    if (isNaN(classId)) {
      return res.status(400).json({ message: 'Invalid class ID' });
    }
    
    // Get class details
    const classQuery = `
      SELECT co.*, u.first_name || ' ' || u.last_name as teacher_name, t.teacher_id,
             c.code, c.title as course_title, c.description as course_description, c.level as course_level
      FROM public.course_offerings co
      LEFT JOIN public.teachers t ON co.teacher_id = t.id
      LEFT JOIN public.users u ON t.user_id = u.id
      LEFT JOIN public.courses c ON co.course_id = c.id
      WHERE co.id = $1 AND co.is_deleted = false
    `;
    
    const classResult = await db.query(classQuery, [classId]);
    
    if (classResult.rows.length === 0) {
      return res.status(404).json({ message: 'Class not found' });
    }
    
    const classItem = classResult.rows[0];
    
    // Get schedules for this class
    const scheduleQuery = `
      SELECT day_of_week, start_time, end_time, room_number
      FROM public.course_schedules
      WHERE course_offering_id = $1
      ORDER BY day_of_week
    `;
    
    const scheduleResult = await db.query(scheduleQuery, [classId]);
    classItem.schedules = scheduleResult.rows;
    
    // Get enrolled students
    const enrollmentQuery = `
      SELECT e.id as enrollment_id, e.status as enrollment_status, e.grade, e.grade_points,
             s.id as student_id, s.student_id as student_code, u.first_name, u.last_name, u.email
      FROM public.enrollments e
      JOIN public.students s ON e.student_id = s.id
      JOIN public.users u ON s.user_id = u.id
      WHERE e.course_offering_id = $1 AND e.is_deleted = false
      ORDER BY u.last_name, u.first_name
    `;
    
    const enrollmentResult = await db.query(enrollmentQuery, [classId]);
    classItem.students = enrollmentResult.rows;
    
    res.json(classItem);
  } catch (error) {
    console.error('Error fetching class details:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create a new class
const createClass = async (req, res) => {
  try {
    const { 
      course_id,
      teacher_id,
      academic_year,
      term,
      start_date,
      end_date,
      campus = 'Bentley',
      max_capacity = 12,
      enrollment_fee,
      currency = 'AUD',
      schedules
    } = req.body;
    
    // Validation
    if (!course_id || !teacher_id || !academic_year || !term || !start_date || !end_date) {
      return res.status(400).json({ message: 'All required fields must be provided' });
    }
    
    // Check if course exists
    const courseCheckQuery = 'SELECT * FROM public.courses WHERE id = $1 AND is_deleted = false';
    const courseCheckResult = await db.query(courseCheckQuery, [course_id]);
    
    if (courseCheckResult.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    // Check if teacher exists
    const teacherCheckQuery = 'SELECT * FROM public.teachers WHERE id = $1 AND is_deleted = false';
    const teacherCheckResult = await db.query(teacherCheckQuery, [teacher_id]);
    
    if (teacherCheckResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const pricingValidation = validateClassPricing(enrollment_fee, currency);
    if (!pricingValidation.valid) {
      return res.status(400).json({ message: pricingValidation.message });
    }
    
    // Start transaction
    await db.query('BEGIN');
    
    try {
      // Create class
      const createClassQuery = `
        INSERT INTO public.course_offerings (
          course_id, teacher_id, academic_year, term, start_date, end_date, 
          campus, max_capacity, status, enrollment_fee, currency
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'planned', $9, $10) RETURNING *
      `;
      
      const classValues = [
        course_id, 
        teacher_id, 
        academic_year, 
        term, 
        start_date, 
        end_date, 
        campus, 
        max_capacity,
        pricingValidation.amount,
        pricingValidation.currency
      ];
      
      const classResult = await db.query(createClassQuery, classValues);
      const newClass = classResult.rows[0];
      
      // Create schedules if provided
      if (schedules && schedules.length > 0) {
        for (const schedule of schedules) {
          const { day_of_week, start_time, end_time, room_number } = schedule;
          
          // Check for schedule conflicts
          const conflictQuery = `
            SELECT cs.id
            FROM public.course_schedules cs
            JOIN public.course_offerings co ON cs.course_offering_id = co.id
            WHERE co.teacher_id = $1 
              AND cs.day_of_week = $2 
              AND (
                (cs.start_time <= $3 AND cs.end_time > $3) OR
                (cs.start_time < $4 AND cs.end_time >= $4) OR
                (cs.start_time >= $3 AND cs.end_time <= $4)
              )
              AND co.status != 'completed'
          `;
          
          const conflictResult = await db.query(conflictQuery, [
            teacher_id, day_of_week, start_time, end_time
          ]);
          
          if (conflictResult.rows.length > 0) {
            await db.query('ROLLBACK');
            return res.status(400).json({ 
              message: `Schedule conflict: Teacher is already booked on ${day_of_week} at this time` 
            });
          }
          
          // Check for room conflicts
          const roomConflictQuery = `
            SELECT cs.id
            FROM public.course_schedules cs
            JOIN public.course_offerings co ON cs.course_offering_id = co.id
            WHERE cs.day_of_week = $1 
              AND cs.room_number = $2
              AND co.campus = $3
              AND (
                (cs.start_time <= $4 AND cs.end_time > $4) OR
                (cs.start_time < $5 AND cs.end_time >= $5) OR
                (cs.start_time >= $4 AND cs.end_time <= $5)
              )
              AND co.status != 'completed'
          `;
          
          const roomConflictResult = await db.query(roomConflictQuery, [
            day_of_week, room_number, campus, start_time, end_time
          ]);
          
          if (roomConflictResult.rows.length > 0) {
            await db.query('ROLLBACK');
            return res.status(400).json({ 
              message: `Room conflict: Room ${room_number} is already booked on ${day_of_week} at this time` 
            });
          }
          
          // Create schedule
          const createScheduleQuery = `
            INSERT INTO public.course_schedules (
              course_offering_id, day_of_week, start_time, end_time, room_number
            ) VALUES ($1, $2, $3, $4, $5)
          `;
          
          await db.query(createScheduleQuery, [
            newClass.id, day_of_week, start_time, end_time, room_number
          ]);
        }
      }
      
      await db.query('COMMIT');
      
      res.status(201).json({
        message: 'Class created successfully',
        class: newClass
      });
    } catch (error) {
      await db.query('ROLLBACK');
      console.error('Error creating class:', error);
      res.status(500).json({ message: 'Server error' });
    }
  } catch (error) {
    console.error('Error creating class:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update a class
const updateClass = async (req, res) => {
  try {
    const classId = parseInt(req.params.id, 10);
    const { 
      teacher_id,
      academic_year,
      term,
      start_date,
      end_date,
      campus,
      max_capacity,
      status,
      enrollment_fee,
      currency,
      schedules
    } = req.body;
    
    if (isNaN(classId)) {
      return res.status(400).json({ message: 'Invalid class ID' });
    }
    
    // Check if class exists
    const checkQuery = 'SELECT * FROM public.course_offerings WHERE id = $1 AND is_deleted = false';
    const checkResult = await db.query(checkQuery, [classId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Class not found' });
    }

    const currentClass = checkResult.rows[0];
    const nextEnrollmentFee = enrollment_fee !== undefined ? enrollment_fee : currentClass.enrollment_fee;
    const nextCurrency = currency !== undefined ? currency : (currentClass.currency || 'AUD');
    const pricingValidation = validateClassPricing(nextEnrollmentFee, nextCurrency);
    if (!pricingValidation.valid) {
      return res.status(400).json({ message: pricingValidation.message });
    }
    
    // Start transaction
    await db.query('BEGIN');
    
    try {
      // Update class
      const updateQuery = `
        UPDATE public.course_offerings 
        SET teacher_id = $1, academic_year = $2, term = $3, start_date = $4, end_date = $5, 
          campus = $6, max_capacity = $7, status = $8, enrollment_fee = $9, currency = $10, updated_at = NOW()
        WHERE id = $11 RETURNING *
      `;
      
      const values = [
        teacher_id, 
        academic_year, 
        term, 
        start_date, 
        end_date, 
        campus, 
        max_capacity,
        status,
        pricingValidation.amount,
        pricingValidation.currency,
        classId
      ];
      
      const result = await db.query(updateQuery, values);
      
      // Update schedules if provided
      if (schedules && schedules.length > 0) {
        // Delete existing schedules
        await db.query('DELETE FROM public.course_schedules WHERE course_offering_id = $1', [classId]);
        
        // Create new schedules
        for (const schedule of schedules) {
          const { day_of_week, start_time, end_time, room_number } = schedule;
          
          // Check for schedule conflicts (excluding current class)
          const conflictQuery = `
            SELECT cs.id
            FROM public.course_schedules cs
            JOIN public.course_offerings co ON cs.course_offering_id = co.id
            WHERE co.teacher_id = $1 
              AND cs.day_of_week = $2 
              AND co.id != $3
              AND (
                (cs.start_time <= $4 AND cs.end_time > $4) OR
                (cs.start_time < $5 AND cs.end_time >= $5) OR
                (cs.start_time >= $4 AND cs.end_time <= $5)
              )
              AND co.status != 'completed'
          `;
          
          const conflictResult = await db.query(conflictQuery, [
            teacher_id, day_of_week, classId, start_time, end_time
          ]);
          
          if (conflictResult.rows.length > 0) {
            await db.query('ROLLBACK');
            return res.status(400).json({ 
              message: `Schedule conflict: Teacher is already booked on ${day_of_week} at this time` 
            });
          }
          
          // Check for room conflicts (excluding current class)
          const roomConflictQuery = `
            SELECT cs.id
            FROM public.course_schedules cs
            JOIN public.course_offerings co ON cs.course_offering_id = co.id
            WHERE cs.day_of_week = $1 
              AND cs.room_number = $2
              AND co.campus = $3
              AND co.id != $4
              AND (
                (cs.start_time <= $5 AND cs.end_time > $5) OR
                (cs.start_time < $6 AND cs.end_time >= $6) OR
                (cs.start_time >= $5 AND cs.end_time <= $6)
              )
              AND co.status != 'completed'
          `;
          
          const roomConflictResult = await db.query(roomConflictQuery, [
            day_of_week, room_number, campus, classId, start_time, end_time
          ]);
          
          if (roomConflictResult.rows.length > 0) {
            await db.query('ROLLBACK');
            return res.status(400).json({ 
              message: `Room conflict: Room ${room_number} is already booked on ${day_of_week} at this time` 
            });
          }
          
          // Create schedule
          const createScheduleQuery = `
            INSERT INTO public.course_schedules (
              course_offering_id, day_of_week, start_time, end_time, room_number
            ) VALUES ($1, $2, $3, $4, $5)
          `;
          
          await db.query(createScheduleQuery, [
            classId, day_of_week, start_time, end_time, room_number
          ]);
        }
      }
      
      await db.query('COMMIT');
      
      res.json({
        message: 'Class updated successfully',
        class: result.rows[0]
      });
    } catch (error) {
      await db.query('ROLLBACK');
      console.error('Error updating class:', error);
      res.status(500).json({ message: 'Server error' });
    }
  } catch (error) {
    console.error('Error updating class:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete a class (soft delete)
const deleteClass = async (req, res) => {
  try {
    const classId = parseInt(req.params.id, 10);
    
    if (isNaN(classId)) {
      return res.status(400).json({ message: 'Invalid class ID' });
    }
    
    // Check if class exists
    const checkQuery = 'SELECT * FROM public.course_offerings WHERE id = $1 AND is_deleted = false';
    const checkResult = await db.query(checkQuery, [classId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Class not found' });
    }
    
    // Check if class has active enrollments
    const enrollmentQuery = `
      SELECT COUNT(*) as count
      FROM public.enrollments
      WHERE course_offering_id = $1 AND status = 'active' AND is_deleted = false
    `;
    
    const enrollmentResult = await db.query(enrollmentQuery, [classId]);
    const enrollmentCount = parseInt(enrollmentResult.rows[0].count);
    
    if (enrollmentCount > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete class with active enrollments' 
      });
    }
    
    // Soft delete class
    const updateQuery = 'UPDATE public.course_offerings SET is_deleted = true WHERE id = $1';
    await db.query(updateQuery, [classId]);
    
    res.json({
      message: 'Class deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting class:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all teachers
const getTeachers = async (req, res) => {
  try {
    const query = `
      SELECT 
        t.id, 
        t.teacher_id, 
        u.first_name, 
        u.last_name, 
        u.email
      FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE 
        u.role = 'teacher' 
        AND t.is_deleted = false
      ORDER BY u.first_name, u.last_name
    `;
    
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching teachers:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all rooms
const getRooms = async (req, res) => {
  try {
    const { campus = 'Bentley' } = req.query;
    
    const query = `
      SELECT *
      FROM public.rooms
      WHERE campus = $1 AND is_active = true
      ORDER BY room_number
    `;
    
    const result = await db.query(query, [campus]);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching rooms:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all courses (for dropdown)
const getCoursesForClasses = async (req, res) => {
  try {
    const query = `
      SELECT id, code, title, level
      FROM public.courses
      WHERE is_deleted = false
      ORDER BY code
    `;
    
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getAllClasses,
  getClassById,
  createClass,
  updateClass,
  deleteClass,
  getTeachers,
  getRooms,
  getCourses: getCoursesForClasses
};