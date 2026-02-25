const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const checkRole = require('../middleware/roleCheck');

// Import controller functions
const {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  getDepartments,
  getPrograms,
  getTeachers,
  getRooms,
  addCourseOffering
} = require('../controllers/courseController');

// --- Course Routes ---
router.get('/', authenticate, checkRole('admin'), getAllCourses);
router.get('/:id', authenticate, checkRole('admin'), getCourseById);
router.post('/', authenticate, checkRole('admin'), createCourse);
router.put('/:id', authenticate, checkRole('admin'), updateCourse);
router.delete('/:id', authenticate, checkRole('admin'), deleteCourse);

// --- Course Offering Routes ---
router.post('/:id/offerings', authenticate, checkRole('admin'), addCourseOffering);

// --- Reference Data Routes ---
router.get('/reference/departments', authenticate, checkRole('admin'), getDepartments);
router.get('/reference/programs', authenticate, checkRole('admin'), getPrograms);
router.get('/reference/teachers', authenticate, checkRole('admin'), getTeachers);
router.get('/reference/rooms', authenticate, checkRole('admin'), getRooms);

module.exports = router;