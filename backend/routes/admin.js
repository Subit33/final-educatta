const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const checkRole = require('../middleware/roleCheck');
const authorize = require('../middleware/authorize');
const fs = require('fs');
const path = require('path');

const multer = require('multer');
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept only PDF files
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  }
});

const settingsUploadDir = path.join(__dirname, '..', 'uploads', 'settings', 'wwcc');
fs.mkdirSync(settingsUploadDir, { recursive: true });

const wwccDocumentStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, settingsUploadDir);
  },
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname || '').toLowerCase() || '.pdf';
    cb(null, `wwcc-document-${Date.now()}${extension}`);
  }
});

const wwccDocumentUpload = multer({
  storage: wwccDocumentStorage,
  limits: {
    fileSize: 10 * 1024 * 1024
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
      return;
    }

    cb(new Error('Only PDF files are allowed for the WWCC document.'), false);
  }
});

const handleWwccDocumentUpload = (req, res, next) => {
  wwccDocumentUpload.single('wwccDocument')(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ message: 'WWCC document must be 10MB or smaller.' });
      return;
    }

    res.status(400).json({ message: error.message || 'Unable to upload WWCC document.' });
  });
};

// Import all controller functions
const {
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
  approveStudentFinal,
  
  // Notification Management
  getAdminNotifications,
  markNotificationAsRead,
  deleteNotification,
} = require('../controllers/adminController');

const {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  updateCourseOfferingPricing,
  bulkUpdateCoursePricing
} = require('../controllers/courseController');

const {
  getAllClasses,
  getClassById,
  createClass,
  updateClass,
  deleteClass,
  getTeachers,
  getRooms,
  getCourses: getCoursesForClasses
} = require('../controllers/classController');

const {
  getSettings,
  updateSettings,
  uploadWwccDocument,
  removeWwccDocument,
  getUserPreferences,
  updateUserPreferences
} = require('../controllers/settingsController');

const {
  getEnrollmentStats,
  getRevenueStats,
  getTeacherPerformance,
  getCoursePopularity,
  getStudentProgress,
  getFinancialSummary
} = require('../controllers/reportsController');

const {
  getAccessReferenceData,
  getUsersAccessList,
  createAccessUser,
  updateUserAccess,
  createBranch
} = require('../controllers/accessController');

// Import weekly syllabus controller functions with a different name for getCourses
const {
  getAllWeeklySyllabus,
  getWeeklySyllabusById,
  createWeeklySyllabus,
  updateWeeklySyllabus,
  deleteWeeklySyllabus,
  uploadStudentBooklet,
  uploadTeacherLessonPlan,
  getCourses: getCoursesForWeeklySyllabus,
  generateWeeklySyllabus,
  batchUpdateWeeklySyllabus
} = require('../controllers/weeklySyllabusController');

// --- Student Interview Routes ---
router.get('/interviews/students', authenticate, checkRole('admin'), getPendingStudentInterviews);
router.put('/interviews/students/:id/approve', authenticate, checkRole('admin'), approveStudentInterview);
router.put('/interviews/:id/reject', authenticate, checkRole('admin'), rejectInterview);

// --- Teacher Application Routes ---
router.get('/teachers/pending', authenticate, checkRole('admin'), getPendingTeacherApplications);
router.get('/teachers/all', authenticate, checkRole('admin'), getAllTeachers);
router.get('/teachers/:id', authenticate, checkRole('admin'), getTeacherById); 
router.put('/teachers/:id/approve', authenticate, checkRole('admin'), approveTeacherApplication);
router.put('/teachers/:id/reject', authenticate, checkRole('admin'), rejectTeacherApplication);
router.put('/teachers/:id/milestones/:milestoneId/reopen', authenticate, checkRole('admin'), requestTeacherMilestoneRedo);
router.put('/teachers/:id/details', authenticate, checkRole('admin'), updateTeacherDetails);

// --- Teacher Interview Routes ---
router.get('/interviews/teachers', authenticate, checkRole('admin'), getTeacherInterviews);
router.put('/interviews/teachers/:id/approve', authenticate, checkRole('admin'), approveTeacherInterview);

// --- Milestone Management Routes ---
router.get('/milestones', authenticate, checkRole('admin'), getMilestones);
router.post('/milestones/wwcc-document', authenticate, checkRole('admin'), handleWwccDocumentUpload, uploadWwccDocument);
router.delete('/milestones/wwcc-document', authenticate, checkRole('admin'), removeWwccDocument);

// --- Student Management Routes ---
router.get('/students', authenticate, checkRole('admin'), getAllStudents);
router.get('/students/:id', authenticate, checkRole('admin'), getStudentById);
router.put('/students/:id/status', authenticate, checkRole('admin'), updateStudentStatus);
router.delete('/students/:id', authenticate, checkRole('admin'), deleteStudent);
router.put('/students/:id/approve-final', authenticate, checkRole('admin'), approveStudentFinal);

// --- Dashboard Routes ---
router.get('/dashboard/stats', authenticate, checkRole('admin'), getDashboardStats);

// --- Course Routes ---
router.get('/courses', authenticate, checkRole('admin'), getAllCourses);
router.get('/courses/:id', authenticate, checkRole('admin'), getCourseById);
router.post('/courses', authenticate, checkRole('admin'), createCourse);
router.put('/courses/:id', authenticate, checkRole('admin'), updateCourse);
router.delete('/courses/:id', authenticate, checkRole('admin'), deleteCourse);
router.put('/courses/:id/offerings/:offeringId/pricing', authenticate, checkRole('admin'), updateCourseOfferingPricing);
router.put('/courses/:id/pricing', authenticate, checkRole('admin'), bulkUpdateCoursePricing);

// --- Class Routes ---
router.get('/classes', authenticate, checkRole('admin'), getAllClasses);
router.get('/classes/:id', authenticate, checkRole('admin'), getClassById);
router.post('/classes', authenticate, checkRole('admin'), createClass);
router.put('/classes/:id', authenticate, checkRole('admin'), updateClass);
router.delete('/classes/:id', authenticate, checkRole('admin'), deleteClass);

// --- Reference Data Routes for Classes ---
router.get('/classes/reference/teachers', authenticate, checkRole('admin'), getTeachers);
router.get('/classes/reference/rooms', authenticate, checkRole('admin'), getRooms);
router.get('/classes/reference/courses', authenticate, checkRole('admin'), getCoursesForClasses);

// --- Settings Routes ---
router.get('/settings', authenticate, checkRole('admin'), getSettings);
router.put('/settings', authenticate, checkRole('admin'), updateSettings);
router.get('/settings/preferences', authenticate, getUserPreferences);
router.put('/settings/preferences', authenticate, updateUserPreferences);

// --- Reports Routes ---
router.get('/reports/enrollment-stats', authenticate, checkRole('admin'), getEnrollmentStats);
router.get('/reports/revenue-stats', authenticate, checkRole('admin'), getRevenueStats);
router.get('/reports/teacher-performance', authenticate, checkRole('admin'), getTeacherPerformance);
router.get('/reports/course-popularity', authenticate, checkRole('admin'), getCoursePopularity);
router.get('/reports/student-progress', authenticate, checkRole('admin'), getStudentProgress);
router.get('/reports/financial-summary', authenticate, checkRole('admin'), getFinancialSummary);

// --- Weekly Syllabus Routes ---
router.get('/weekly-syllabus', authenticate, checkRole('admin'), getAllWeeklySyllabus);
router.get('/weekly-syllabus/:id', authenticate, checkRole('admin'), getWeeklySyllabusById);
router.post('/weekly-syllabus', authenticate, checkRole('admin'), createWeeklySyllabus);
router.put('/weekly-syllabus/:id', authenticate, checkRole('admin'), updateWeeklySyllabus);
router.delete('/weekly-syllabus/:id', authenticate, checkRole('admin'), deleteWeeklySyllabus);
router.post('/weekly-syllabus/generate', authenticate, checkRole('admin'), generateWeeklySyllabus);
router.post('/weekly-syllabus/batch-update', authenticate, checkRole('admin'), batchUpdateWeeklySyllabus);
router.post('/weekly-syllabus/:id/student-booklet', authenticate, checkRole('admin'), upload.single('file'), uploadStudentBooklet);
router.post('/weekly-syllabus/:id/teacher-lesson-plan', authenticate, checkRole('admin'), upload.single('file'), uploadTeacherLessonPlan);
router.get('/weekly-syllabus/reference/courses', authenticate, checkRole('admin'), getCoursesForWeeklySyllabus);

// --- Access Management Routes ---
router.get('/access/reference', authenticate, authorize('users.read'), getAccessReferenceData);
router.get('/access/users', authenticate, authorize('users.read'), getUsersAccessList);
router.post('/access/users', authenticate, authorize('users.create'), createAccessUser);
router.put('/access/users/:id', authenticate, authorize('users.assign_roles'), updateUserAccess);
router.post('/access/branches', authenticate, authorize('branches.create'), createBranch);

// --- Debug/Test Routes (Optional) ---
router.get('/debug/interviews', authenticate, checkRole('admin'), async (req, res) => {
  try {
    const db = require('../config/db');
    const query = `
      SELECT si.*, u.email, u.first_name, u.last_name 
      FROM public.student_interviews si
      JOIN public.students s ON si.student_id = s.id
      JOIN public.users u ON s.user_id = u.id
    `;
    
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Debug error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/test', (req, res) => {
  res.json({ message: 'Admin routes working' });
});

// Notification Management Routes
router.get('/notifications', authenticate, checkRole('admin'), getAdminNotifications);
router.put('/notifications/:notificationId/read', authenticate, checkRole('admin'), markNotificationAsRead);
router.delete('/notifications/:notificationId', authenticate, checkRole('admin'), deleteNotification);

module.exports = router;