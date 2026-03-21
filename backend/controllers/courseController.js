const db = require('../config/db');

const SUPPORTED_CURRENCIES = ['AUD', 'USD', 'EUR', 'GBP', 'NZD', 'CAD'];
const MAX_ENROLLMENT_FEE = 100000;

const parsePricingAmount = (value) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  return Math.round(parsed * 100) / 100;
};

const normalizeCurrency = (currency) => {
  if (!currency || typeof currency !== 'string') {
    return null;
  }

  return currency.trim().toUpperCase();
};

const validatePricingPayload = ({ enrollment_fee, currency }) => {
  const amount = parsePricingAmount(enrollment_fee);
  const normalizedCurrency = normalizeCurrency(currency);

  if (amount === null) {
    return { valid: false, message: 'Enrollment fee must be a valid number' };
  }

  if (amount <= 0) {
    return { valid: false, message: 'Enrollment fee must be greater than 0' };
  }

  if (amount > MAX_ENROLLMENT_FEE) {
    return { valid: false, message: `Enrollment fee must be less than or equal to ${MAX_ENROLLMENT_FEE}` };
  }

  if (!normalizedCurrency || !SUPPORTED_CURRENCIES.includes(normalizedCurrency)) {
    return {
      valid: false,
      message: `Currency must be one of: ${SUPPORTED_CURRENCIES.join(', ')}`
    };
  }

  return {
    valid: true,
    amount,
    currency: normalizedCurrency
  };
};

// Get all courses (course codes like CHEM12, HBIO11)
const getAllCourses = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;
    const offset = (page - 1) * limit;

    let query = `
            SELECT c.id, c.code, c.title, c.description, c.level, c.status, c.created_at,
              d.name as department_name, p.name as program_name,
              (
           SELECT COUNT(*)::int
           FROM public.course_offerings co
           WHERE co.course_id = c.id AND co.is_deleted = false
              ) AS class_count
      FROM public.courses c
      LEFT JOIN public.departments d ON c.department_id = d.id
      LEFT JOIN public.programs p ON c.program_id = p.id
      WHERE c.is_deleted = false
    `;

    const queryParams = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (c.title ILIKE $${paramIndex} OR c.code ILIKE $${paramIndex})`;
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    query += ` ORDER BY c.code ASC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, offset);

    const result = await db.query(query, queryParams);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM public.courses c
      WHERE c.is_deleted = false
    `;
    const countParams = [];
    let countIndex = 1;

    if (search) {
      countQuery += ` AND (c.title ILIKE $${countIndex} OR c.code ILIKE $${countIndex})`;
      countParams.push(`%${search}%`);
      countIndex++;
    }

    const countResult = await db.query(countQuery, countParams);
    const totalCourses = parseInt(countResult.rows[0].total);

    res.json({
      courses: result.rows,
      pagination: {
        total: totalCourses,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(totalCourses / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get course by ID
const getCourseById = async (req, res) => {
  try {
    const courseId = parseInt(req.params.id, 10);
    
    if (isNaN(courseId)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }
    
    // Get course details
    const courseQuery = `
      SELECT c.*, d.name as department_name, p.name as program_name
      FROM public.courses c
      LEFT JOIN public.departments d ON c.department_id = d.id
      LEFT JOIN public.programs p ON c.program_id = p.id
      WHERE c.id = $1 AND c.is_deleted = false
    `;
    
    const courseResult = await db.query(courseQuery, [courseId]);
    
    if (courseResult.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    const course = courseResult.rows[0];
    
    // Get all classes for this course
    const classesQuery = `
      SELECT co.*, co.status AS class_status, u.first_name || ' ' || u.last_name as teacher_name, t.teacher_id
      FROM public.course_offerings co
      LEFT JOIN public.teachers t ON co.teacher_id = t.id
      LEFT JOIN public.users u ON t.user_id = u.id
      WHERE co.course_id = $1 AND co.is_deleted = false
      ORDER BY co.academic_year DESC, co.term DESC
    `;
    
    const classesResult = await db.query(classesQuery, [courseId]);
    course.classes = classesResult.rows;
    
    // Get schedules for each class
    for (const classItem of course.classes) {
      const scheduleQuery = `
        SELECT day_of_week, start_time, end_time, room_number
        FROM public.course_schedules
        WHERE course_offering_id = $1
        ORDER BY day_of_week
      `;
      
      const scheduleResult = await db.query(scheduleQuery, [classItem.id]);
      classItem.schedules = scheduleResult.rows;
    }
    
    res.json(course);
  } catch (error) {
    console.error('Error fetching course details:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create a new course
const createCourse = async (req, res) => {
  try {
    const { 
      program_id,
      department_id,
      code, 
      title, 
      description, 
      level = 'intermediate', 
      prerequisites = [], 
      syllabus_url
    } = req.body;
    
    // Validation
    if (!code || !title) {
      return res.status(400).json({ message: 'Course code and title are required' });
    }
    
    // Check if course code already exists
    const checkQuery = 'SELECT * FROM public.courses WHERE code = $1 AND is_deleted = false';
    const checkResult = await db.query(checkQuery, [code]);
    
    if (checkResult.rows.length > 0) {
      return res.status(400).json({ message: 'Course code already exists' });
    }
    
    // Create course
    const createCourseQuery = `
      INSERT INTO public.courses (program_id, department_id, code, title, description, level, prerequisites, syllabus_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *
    `;
    
    const courseValues = [
      program_id || null,
      department_id || null,
      code, 
      title, 
      description, 
      level, 
      prerequisites, 
      syllabus_url
    ];
    
    const courseResult = await db.query(createCourseQuery, courseValues);
    const newCourse = courseResult.rows[0];
    
    res.status(201).json({
      message: 'Course created successfully',
      course: newCourse
    });
  } catch (error) {
    console.error('Error creating course:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update a course
const updateCourse = async (req, res) => {
  try {
    const courseId = parseInt(req.params.id, 10);
    const { 
      program_id,
      department_id,
      title, 
      description, 
      level, 
      prerequisites, 
      syllabus_url
    } = req.body;
    
    if (isNaN(courseId)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }
    
    // Check if course exists
    const checkQuery = 'SELECT * FROM public.courses WHERE id = $1 AND is_deleted = false';
    const checkResult = await db.query(checkQuery, [courseId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    // Update course
    const updateQuery = `
      UPDATE public.courses 
      SET program_id = $1, department_id = $2, title = $3, description = $4, level = $5, 
          prerequisites = $6, syllabus_url = $7, updated_at = NOW()
      WHERE id = $8 RETURNING *
    `;
    
    const values = [
      program_id || null,
      department_id || null,
      title, 
      description, 
      level, 
      prerequisites, 
      syllabus_url, 
      courseId
    ];
    
    const result = await db.query(updateQuery, values);
    
    res.json({
      message: 'Course updated successfully',
      course: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating course:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete a course (soft delete)
const deleteCourse = async (req, res) => {
  try {
    const courseId = parseInt(req.params.id, 10);
    
    if (isNaN(courseId)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }
    
    // Check if course exists
    const checkQuery = 'SELECT * FROM public.courses WHERE id = $1 AND is_deleted = false';
    const checkResult = await db.query(checkQuery, [courseId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    // Check if course has active classes
    const classQuery = `
      SELECT COUNT(*) as count
      FROM public.course_offerings
      WHERE course_id = $1 AND is_deleted = false AND status != 'completed'
    `;
    
    const classResult = await db.query(classQuery, [courseId]);
    const classCount = parseInt(classResult.rows[0].count);
    
    if (classCount > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete course with active classes' 
      });
    }
    
    // Soft delete course
    const updateQuery = 'UPDATE public.courses SET is_deleted = true WHERE id = $1';
    await db.query(updateQuery, [courseId]);
    
    res.json({
      message: 'Course deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting course:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateCourseOfferingPricing = async (req, res) => {
  try {
    const courseId = parseInt(req.params.id, 10);
    const offeringId = parseInt(req.params.offeringId, 10);
    const { enrollment_fee, currency } = req.body;

    if (isNaN(courseId) || isNaN(offeringId)) {
      return res.status(400).json({ message: 'Invalid course or offering ID' });
    }

    const validation = validatePricingPayload({ enrollment_fee, currency });
    if (!validation.valid) {
      return res.status(400).json({ message: validation.message });
    }

    const offeringQuery = `
      SELECT id, course_id, enrollment_fee, currency, status
      FROM public.course_offerings
      WHERE id = $1 AND course_id = $2 AND is_deleted = false
    `;
    const offeringResult = await db.query(offeringQuery, [offeringId, courseId]);

    if (offeringResult.rows.length === 0) {
      return res.status(404).json({ message: 'Course offering not found for this course' });
    }

    const pendingPaymentsQuery = `
      SELECT COUNT(*)::int AS pending_count
      FROM public.student_payments
      WHERE course_offering_id = $1 AND status = 'pending'
    `;
    const pendingPaymentsResult = await db.query(pendingPaymentsQuery, [offeringId]);
    const pendingCount = pendingPaymentsResult.rows[0].pending_count;

    if (pendingCount > 0) {
      return res.status(409).json({
        message: 'Cannot update pricing while there are pending payments for this class. Resolve or cancel pending payments first.'
      });
    }

    const updateQuery = `
      UPDATE public.course_offerings
      SET enrollment_fee = $1,
          currency = $2,
          updated_at = NOW()
      WHERE id = $3
      RETURNING id, course_id, academic_year, term, status, enrollment_fee, currency
    `;

    const updateResult = await db.query(updateQuery, [validation.amount, validation.currency, offeringId]);

    res.json({
      message: 'Class pricing updated successfully',
      offering: updateResult.rows[0]
    });
  } catch (error) {
    console.error('Error updating course offering pricing:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const bulkUpdateCoursePricing = async (req, res) => {
  try {
    const courseId = parseInt(req.params.id, 10);
    const { enrollment_fee, currency, statuses } = req.body;

    if (isNaN(courseId)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }

    const validation = validatePricingPayload({ enrollment_fee, currency });
    if (!validation.valid) {
      return res.status(400).json({ message: validation.message });
    }

    const defaultStatuses = ['planned', 'active'];
    const allowedStatuses = ['planned', 'active', 'completed', 'cancelled'];
    const selectedStatuses = Array.isArray(statuses) && statuses.length > 0
      ? statuses.filter((status) => allowedStatuses.includes(status))
      : defaultStatuses;

    if (selectedStatuses.length === 0) {
      return res.status(400).json({ message: 'At least one valid status is required' });
    }

    const targetOfferingsQuery = `
      SELECT id, academic_year, term, status
      FROM public.course_offerings
      WHERE course_id = $1
        AND is_deleted = false
        AND status = ANY($2::text[])
    `;
    const targetOfferingsResult = await db.query(targetOfferingsQuery, [courseId, selectedStatuses]);

    if (targetOfferingsResult.rows.length === 0) {
      return res.status(404).json({ message: 'No matching classes found for bulk pricing update' });
    }

    const offeringIds = targetOfferingsResult.rows.map((row) => row.id);

    const pendingPaymentsQuery = `
      SELECT DISTINCT course_offering_id
      FROM public.student_payments
      WHERE course_offering_id = ANY($1::int[])
        AND status = 'pending'
    `;
    const pendingPaymentsResult = await db.query(pendingPaymentsQuery, [offeringIds]);

    if (pendingPaymentsResult.rows.length > 0) {
      return res.status(409).json({
        message: 'Bulk pricing update blocked because some target classes have pending payments.',
        blocked_offering_ids: pendingPaymentsResult.rows.map((row) => row.course_offering_id)
      });
    }

    const updateQuery = `
      UPDATE public.course_offerings
      SET enrollment_fee = $1,
          currency = $2,
          updated_at = NOW()
      WHERE id = ANY($3::int[])
      RETURNING id, academic_year, term, status, enrollment_fee, currency
    `;
    const updateResult = await db.query(updateQuery, [validation.amount, validation.currency, offeringIds]);

    res.json({
      message: `Pricing updated for ${updateResult.rows.length} class(es)`,
      updated_count: updateResult.rows.length,
      offerings: updateResult.rows
    });
  } catch (error) {
    console.error('Error bulk updating course pricing:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  updateCourseOfferingPricing,
  bulkUpdateCoursePricing
};