const db = require('../config/db');
const fs = require('fs');
const path = require('path');

// Simple ID generator function
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// Get all weekly syllabus entries
const getAllWeeklySyllabus = async (req, res) => {
  try {
    const { page = 1, limit = 100, search = '', course_id = 'all', term_number = 'all' } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT ws.*, c.code as course_code, c.title as course_title
      FROM public.weekly_syllabus ws
      JOIN public.courses c ON ws.course_id = c.id
      WHERE ws.is_deleted = false
    `;

    const queryParams = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (ws.title ILIKE $${paramIndex} OR ws.description ILIKE $${paramIndex})`;
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    if (course_id !== 'all') {
      query += ` AND ws.course_id = $${paramIndex}`;
      queryParams.push(course_id);
      paramIndex++;
    }

    if (term_number !== 'all') {
      query += ` AND ws.term_number = $${paramIndex}`;
      queryParams.push(term_number);
      paramIndex++;
    }

    query += ` ORDER BY ws.course_id, ws.week_number LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, offset);

    const result = await db.query(query, queryParams);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM public.weekly_syllabus ws
      WHERE ws.is_deleted = false
    `;
    const countParams = [];
    let countIndex = 1;

    if (search) {
      countQuery += ` AND (ws.title ILIKE $${countIndex} OR ws.description ILIKE $${countIndex})`;
      countParams.push(`%${search}%`);
      countIndex++;
    }

    if (course_id !== 'all') {
      countQuery += ` AND ws.course_id = $${countIndex}`;
      countParams.push(course_id);
      countIndex++;
    }

    if (term_number !== 'all') {
      countQuery += ` AND ws.term_number = $${countIndex}`;
      countParams.push(term_number);
    }

    const countResult = await db.query(countQuery, countParams);
    const totalSyllabus = parseInt(countResult.rows[0].total);

    res.json({
      weeklySyllabus: result.rows,
      pagination: {
        total: totalSyllabus,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(totalSyllabus / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching weekly syllabus:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get weekly syllabus by ID
const getWeeklySyllabusById = async (req, res) => {
  try {
    const syllabusId = parseInt(req.params.id, 10);
    
    if (isNaN(syllabusId)) {
      return res.status(400).json({ message: 'Invalid syllabus ID' });
    }
    
    const query = `
      SELECT ws.*, c.code as course_code, c.title as course_title
      FROM public.weekly_syllabus ws
      JOIN public.courses c ON ws.course_id = c.id
      WHERE ws.id = $1 AND ws.is_deleted = false
    `;
    
    const result = await db.query(query, [syllabusId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Weekly syllabus not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching weekly syllabus details:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create a new weekly syllabus entry
const createWeeklySyllabus = async (req, res) => {
  try {
    const { 
      course_id,
      week_number,
      term_number,
      title, 
      description, 
      content,
      is_active = true
    } = req.body;
    
    // Validation
    if (!course_id || !week_number || !term_number || !title) {
      return res.status(400).json({ message: 'Course ID, week number, term number, and title are required' });
    }
    
    // Check if course exists
    const courseCheckQuery = 'SELECT * FROM public.courses WHERE id = $1 AND is_deleted = false';
    const courseCheckResult = await db.query(courseCheckQuery, [course_id]);
    
    if (courseCheckResult.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    // Check if weekly syllabus entry already exists for this course and week
    const duplicateCheckQuery = 'SELECT * FROM public.weekly_syllabus WHERE course_id = $1 AND week_number = $2 AND is_deleted = false';
    const duplicateCheckResult = await db.query(duplicateCheckQuery, [course_id, week_number]);
    
    if (duplicateCheckResult.rows.length > 0) {
      return res.status(409).json({ message: 'Weekly syllabus already exists for this course and week' });
    }
    
    // Create weekly syllabus entry
    const createSyllabusQuery = `
      INSERT INTO public.weekly_syllabus (course_id, week_number, term_number, title, description, content, is_active)
      VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *
    `;
    
    const syllabusValues = [course_id, week_number, term_number, title, description, content, is_active];
    const syllabusResult = await db.query(createSyllabusQuery, syllabusValues);
    const newSyllabus = syllabusResult.rows[0];
    
    res.status(201).json({
      message: 'Weekly syllabus created successfully',
      weeklySyllabus: newSyllabus
    });
  } catch (error) {
    console.error('Error creating weekly syllabus:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update a weekly syllabus entry
const updateWeeklySyllabus = async (req, res) => {
  try {
    const syllabusId = parseInt(req.params.id, 10);
    const { 
      title, 
      description, 
      content,
      is_active
    } = req.body;
    
    if (isNaN(syllabusId)) {
      return res.status(400).json({ message: 'Invalid syllabus ID' });
    }
    
    // Check if syllabus exists
    const checkQuery = 'SELECT * FROM public.weekly_syllabus WHERE id = $1 AND is_deleted = false';
    const checkResult = await db.query(checkQuery, [syllabusId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Weekly syllabus not found' });
    }
    
    // Update syllabus
    const updateQuery = `
      UPDATE public.weekly_syllabus 
      SET title = $1, description = $2, content = $3, is_active = $4, updated_at = NOW()
      WHERE id = $5 RETURNING *
    `;
    
    const values = [title, description, content, is_active, syllabusId];
    const result = await db.query(updateQuery, values);
    
    res.json({
      message: 'Weekly syllabus updated successfully',
      weeklySyllabus: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating weekly syllabus:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete a weekly syllabus entry (soft delete)
const deleteWeeklySyllabus = async (req, res) => {
  try {
    const syllabusId = parseInt(req.params.id, 10);
    
    if (isNaN(syllabusId)) {
      return res.status(400).json({ message: 'Invalid syllabus ID' });
    }
    
    // Check if syllabus exists
    const checkQuery = 'SELECT * FROM public.weekly_syllabus WHERE id = $1 AND is_deleted = false';
    const checkResult = await db.query(checkQuery, [syllabusId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Weekly syllabus not found' });
    }
    
    // Soft delete syllabus
    const updateQuery = 'UPDATE public.weekly_syllabus SET is_deleted = true WHERE id = $1';
    await db.query(updateQuery, [syllabusId]);
    
    res.json({
      message: 'Weekly syllabus deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting weekly syllabus:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Upload student booklet
const uploadStudentBooklet = async (req, res) => {
  try {
    const syllabusId = parseInt(req.params.id, 10);
    
    if (isNaN(syllabusId)) {
      return res.status(400).json({ message: 'Invalid syllabus ID' });
    }
    
    // Check if syllabus exists
    const checkQuery = 'SELECT * FROM public.weekly_syllabus WHERE id = $1 AND is_deleted = false';
    const checkResult = await db.query(checkQuery, [syllabusId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Weekly syllabus not found' });
    }
    
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    
    // Generate a unique filename using our custom function
    const fileExtension = path.extname(req.file.originalname);
    const fileName = `student_booklet_${generateId()}${fileExtension}`;
    const filePath = path.join('uploads', 'student_booklets', fileName);
    
    // Ensure directory exists
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // Save file
    fs.writeFileSync(filePath, req.file.buffer);
    
    // Update database with file path
    const updateQuery = 'UPDATE public.weekly_syllabus SET student_booklet_url = $1, updated_at = NOW() WHERE id = $2 RETURNING *';
    const result = await db.query(updateQuery, [filePath, syllabusId]);
    
    res.json({
      message: 'Student booklet uploaded successfully',
      weeklySyllabus: result.rows[0]
    });
  } catch (error) {
    console.error('Error uploading student booklet:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Upload teacher lesson plan
const uploadTeacherLessonPlan = async (req, res) => {
  try {
    const syllabusId = parseInt(req.params.id, 10);
    
    if (isNaN(syllabusId)) {
      return res.status(400).json({ message: 'Invalid syllabus ID' });
    }
    
    // Check if syllabus exists
    const checkQuery = 'SELECT * FROM public.weekly_syllabus WHERE id = $1 AND is_deleted = false';
    const checkResult = await db.query(checkQuery, [syllabusId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Weekly syllabus not found' });
    }
    
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    
    // Generate a unique filename using our custom function
    const fileExtension = path.extname(req.file.originalname);
    const fileName = `teacher_lesson_plan_${generateId()}${fileExtension}`;
    const filePath = path.join('uploads', 'teacher_lesson_plans', fileName);
    
    // Ensure directory exists
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // Save file
    fs.writeFileSync(filePath, req.file.buffer);
    
    // Update database with file path
    const updateQuery = 'UPDATE public.weekly_syllabus SET teacher_lesson_plan_url = $1, updated_at = NOW() WHERE id = $2 RETURNING *';
    const result = await db.query(updateQuery, [filePath, syllabusId]);
    
    res.json({
      message: 'Teacher lesson plan uploaded successfully',
      weeklySyllabus: result.rows[0]
    });
  } catch (error) {
    console.error('Error uploading teacher lesson plan:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all courses for dropdown
const getCourses = async (req, res) => {
  try {
    const query = `
      SELECT id, code, title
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

// Generate weekly syllabus for all courses
const generateWeeklySyllabus = async (req, res) => {
  try {
    const { course_id } = req.body;
    
    if (!course_id) {
      return res.status(400).json({ message: 'Course ID is required' });
    }
    
    // Check if course exists
    const courseCheckQuery = 'SELECT * FROM public.courses WHERE id = $1 AND is_deleted = false';
    const courseCheckResult = await db.query(courseCheckQuery, [course_id]);
    
    if (courseCheckResult.rows.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    // Check if weekly syllabus already exists for this course
    const existingCheckQuery = 'SELECT COUNT(*) as count FROM public.weekly_syllabus WHERE course_id = $1 AND is_deleted = false';
    const existingCheckResult = await db.query(existingCheckQuery, [course_id]);
    
    if (parseInt(existingCheckResult.rows[0].count) > 0) {
      return res.status(409).json({ message: 'Weekly syllabus already exists for this course' });
    }
    
    // Generate 40 weeks of syllabus
    const insertQuery = `
      INSERT INTO public.weekly_syllabus (course_id, week_number, term_number, title, description, content)
      VALUES 
    `;
    
    const values = [];
    const params = [];
    
    for (let week = 1; week <= 40; week++) {
      const termNumber = Math.ceil(week / 10);
      const weekInTerm = week % 10 || 10;
      
      values.push(`($${params.length + 1}, $${params.length + 2}, $${params.length + 3}, $${params.length + 4}, $${params.length + 5}, $${params.length + 6})`);
      params.push(course_id, week, termNumber, `Week ${week}`, `Description for Week ${week}`, `Content for Week ${week}`);
    }
    
    const fullQuery = insertQuery + values.join(', ') + ' RETURNING *';
    const result = await db.query(fullQuery, params);
    
    res.status(201).json({
      message: 'Weekly syllabus generated successfully',
      weeklySyllabus: result.rows
    });
  } catch (error) {
    console.error('Error generating weekly syllabus:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Batch update weekly syllabus
const batchUpdateWeeklySyllabus = async (req, res) => {
  try {
    const { syllabusUpdates } = req.body;
    
    if (!syllabusUpdates || !Array.isArray(syllabusUpdates) || syllabusUpdates.length === 0) {
      return res.status(400).json({ message: 'Invalid syllabus updates data' });
    }
    
    const updatePromises = syllabusUpdates.map(async (update) => {
      const { id, title, description, content, is_active } = update;
      
      if (!id) {
        throw new Error('Syllabus ID is required for each update');
      }
      
      // Check if syllabus exists
      const checkQuery = 'SELECT * FROM public.weekly_syllabus WHERE id = $1 AND is_deleted = false';
      const checkResult = await db.query(checkQuery, [id]);
      
      if (checkResult.rows.length === 0) {
        throw new Error(`Weekly syllabus with ID ${id} not found`);
      }
      
      // Update syllabus
      const updateQuery = `
        UPDATE public.weekly_syllabus 
        SET title = $1, description = $2, content = $3, is_active = $4, updated_at = NOW()
        WHERE id = $5 RETURNING *
      `;
      
      const values = [title, description, content, is_active, id];
      return await db.query(updateQuery, values);
    });
    
    const results = await Promise.all(updatePromises);
    
    res.json({
      message: 'Weekly syllabus batch updated successfully',
      weeklySyllabus: results.map(result => result.rows[0])
    });
  } catch (error) {
    console.error('Error batch updating weekly syllabus:', error);
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

module.exports = {
  getAllWeeklySyllabus,
  getWeeklySyllabusById,
  createWeeklySyllabus,
  updateWeeklySyllabus,
  deleteWeeklySyllabus,
  uploadStudentBooklet,
  uploadTeacherLessonPlan,
  getCourses,
  generateWeeklySyllabus,
  batchUpdateWeeklySyllabus
};