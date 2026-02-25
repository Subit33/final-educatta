const db = require('../config/db');

const getTeacherCourses = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get teacher ID from users table
    const teacherQuery = `
      SELECT t.id FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE u.id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [userId]);
    
    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacherId = teacherResult.rows[0].id;
    
    // Get courses for this teacher through course_offerings
    const coursesQuery = `
      SELECT DISTINCT c.id, c.code, c.title, c.description, c.level,
             COUNT(DISTINCT e.id) as student_count
      FROM public.courses c
      JOIN public.course_offerings co ON c.id = co.course_id
      LEFT JOIN public.enrollments e ON co.id = e.course_offering_id AND e.is_deleted = false
      WHERE co.teacher_id = $1 AND co.is_deleted = false AND c.is_deleted = false
      GROUP BY c.id, c.code, c.title, c.description, c.level
      ORDER BY c.code
    `;
    
    const result = await db.query(coursesQuery, [teacherId]);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching teacher courses:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getCourseById = async (req, res) => {
  try {
    const userId = req.user.id;
    const { courseId } = req.params;
    
    // Get teacher ID from users table
    const teacherQuery = `
      SELECT t.id FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE u.id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [userId]);
    
    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacherId = teacherResult.rows[0].id;
    
    // Get course details
    const courseQuery = `
      SELECT c.*, 
             COUNT(DISTINCT e.id) as student_count,
             array_agg(DISTINCT s.id) as student_ids
      FROM public.courses c
      JOIN public.course_offerings co ON c.id = co.course_id
      LEFT JOIN public.enrollments e ON co.id = e.course_offering_id AND e.is_deleted = false
      LEFT JOIN public.students s ON e.student_id = s.id
      WHERE c.id = $1 AND co.teacher_id = $2 AND c.is_deleted = false
      GROUP BY c.id
    `;
    
    const result = await db.query(courseQuery, [courseId, teacherId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching course details:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const createCourse = async (req, res) => {
  try {
    const userId = req.user.id;
    const { title, description, subject, grade_level } = req.body;
    
    // Validate required fields
    if (!title || !description || !subject || !grade_level) {
      return res.status(400).json({ 
        message: 'Missing required fields',
        required: ['title', 'description', 'subject', 'grade_level']
      });
    }
    
    // Get teacher ID from users table
    const teacherQuery = `
      SELECT t.id FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE u.id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [userId]);
    
    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacherId = teacherResult.rows[0].id;
    
    // Create course
    const createQuery = `
      INSERT INTO public.courses (title, description, subject, grade_level, status, created_at, updated_at)
      VALUES ($1, $2, $3, $4, 'draft', NOW(), NOW())
      RETURNING *
    `;
    
    const result = await db.query(createQuery, [
      title, description, subject, grade_level
    ]);
    
    res.status(201).json({
      message: 'Course created successfully',
      course: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating course:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateCourse = async (req, res) => {
  try {
    const userId = req.user.id;
    const { courseId } = req.params;
    const { title, description, subject, grade_level, status } = req.body;
    
    // Get teacher ID from users table
    const teacherQuery = `
      SELECT t.id FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE u.id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [userId]);
    
    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacherId = teacherResult.rows[0].id;
    
    // Check if course exists and belongs to this teacher through course_offerings
    const checkQuery = `
      SELECT c.id FROM public.courses c
      JOIN public.course_offerings co ON c.id = co.course_id
      WHERE c.id = $1 AND co.teacher_id = $2 AND c.is_deleted = false
    `;
    
    const checkResult = await db.query(checkQuery, [courseId, teacherId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    // Update course
    const updateQuery = `
      UPDATE public.courses
      SET title = COALESCE($2, title),
          description = COALESCE($3, description),
          subject = COALESCE($4, subject),
          grade_level = COALESCE($5, grade_level),
          status = COALESCE($6, status),
          updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
    
    const result = await db.query(updateQuery, [
      courseId, title, description, subject, grade_level, status
    ]);
    
    res.json({
      message: 'Course updated successfully',
      course: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating course:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const deleteCourse = async (req, res) => {
  try {
    const userId = req.user.id;
    const { courseId } = req.params;
    
    // Get teacher ID from users table
    const teacherQuery = `
      SELECT t.id FROM public.teachers t
      JOIN public.users u ON t.user_id = u.id
      WHERE u.id = $1
    `;
    
    const teacherResult = await db.query(teacherQuery, [userId]);
    
    if (teacherResult.rows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    const teacherId = teacherResult.rows[0].id;
    
    // Check if course exists and belongs to this teacher through course_offerings
    const checkQuery = `
      SELECT c.id FROM public.courses c
      JOIN public.course_offerings co ON c.id = co.course_id
      WHERE c.id = $1 AND co.teacher_id = $2 AND c.is_deleted = false
    `;
    
    const checkResult = await db.query(checkQuery, [courseId, teacherId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    // Soft delete course
    const deleteQuery = `
      UPDATE public.courses
      SET is_deleted = true, updated_at = NOW()
      WHERE id = $1
    `;
    
    await db.query(deleteQuery, [courseId]);
    
    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    console.error('Error deleting course:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getTeacherCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse
};