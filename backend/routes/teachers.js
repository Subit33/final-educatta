const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const checkRole = require('../middleware/roleCheck');
const {
  getTeacherProfile,
  bookInterview,
  completeMilestone,
  getMilestones,
  updateTeacherProfile,
} = require('../controllers/teacherController');

const {
  getTeacherCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse
} = require('../controllers/teacherCourseController');

router.get('/courses', authenticate, checkRole('teacher'), getTeacherCourses);
router.get('/courses/:id', authenticate, checkRole('teacher'), getCourseById);
router.post('/courses', authenticate, checkRole('teacher'), createCourse);
router.put('/courses/:id', authenticate, checkRole('teacher'), updateCourse);
router.delete('/courses/:id', authenticate, checkRole('teacher'), deleteCourse);

// Get teacher profile
router.get('/me', authenticate, checkRole('teacher'), getTeacherProfile);

// Book interview
router.post('/interview', authenticate, checkRole('teacher'), bookInterview);

// Milestone management
router.get('/milestones', authenticate, checkRole('teacher'), getMilestones);
router.post('/milestones/:id/complete', authenticate, checkRole('teacher'), completeMilestone);

router.put('/profile', authenticate, checkRole('teacher'), updateTeacherProfile);


module.exports = router;