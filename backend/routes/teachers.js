const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const authenticate = require('../middleware/auth');
const checkRole = require('../middleware/roleCheck');
const {
  getTeacherProfile,
  bookInterview,
  cancelTeacherInterview,
  handleCalendlyWebhook,
  getModuleQuiz,
  submitModuleQuiz,
  completeMilestone,
  getMilestones,
  updateTeacherProfile,
  uploadTeacherProfilePicture,
} = require('../controllers/teacherController');

const {
  getTeacherCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  getClassSessionRecords,
  saveClassSessionRecords,
  getTeacherReports,
  getTeacherAssignments,
  createTeacherAssignment,
  updateTeacherAssignment,
  deleteTeacherAssignment,
  getTeacherSchedule,
  getTeacherResources,
  uploadTeacherResource,
  deleteTeacherResource
} = require('../controllers/teacherCourseController');

const wwccUploadDir = path.join(__dirname, '..', 'uploads', 'teacher_wwcc');
const atarUploadDir = path.join(__dirname, '..', 'uploads', 'teacher_atar_transcripts');
const profilePictureUploadDir = path.join(__dirname, '..', 'uploads', 'profile_pictures');
const teacherResourceUploadDir = path.join(__dirname, '..', 'uploads', 'teacher_resources');
fs.mkdirSync(wwccUploadDir, { recursive: true });
fs.mkdirSync(atarUploadDir, { recursive: true });
fs.mkdirSync(profilePictureUploadDir, { recursive: true });
fs.mkdirSync(teacherResourceUploadDir, { recursive: true });

const teacherMilestoneStorage = multer.diskStorage({
  destination: (_req, file, cb) => {
    if (file.fieldname === 'atarTranscriptFile') {
      cb(null, atarUploadDir);
      return;
    }

    cb(null, wwccUploadDir);
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname || '').toLowerCase();
    const safeBase = String(req.user?.id || 'teacher').replace(/[^a-zA-Z0-9_-]/g, '');
    const prefix = file.fieldname === 'atarTranscriptFile' ? 'atar-transcript' : 'wwcc';
    cb(null, `${safeBase}-${prefix}-${Date.now()}${extension}`);
  }
});

const teacherMilestoneUpload = multer({
  storage: teacherMilestoneStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedMimeTypes = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      cb(new Error('Upload must be a PDF, PNG, or JPG file.'));
      return;
    }
    cb(null, true);
  }
});

const handleMilestoneUploads = (req, res, next) => {
  teacherMilestoneUpload.fields([
    { name: 'wwccFile', maxCount: 1 },
    { name: 'atarTranscriptFile', maxCount: 1 }
  ])(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ message: 'Upload must be 5MB or smaller.' });
      return;
    }

    res.status(400).json({ message: error.message || 'Unable to upload milestone file.' });
  });
};

const profilePictureStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, profilePictureUploadDir);
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname || '').toLowerCase();
    const safeBase = String(req.user?.id || 'teacher').replace(/[^a-zA-Z0-9_-]/g, '');
    cb(null, `${safeBase}-profile-${Date.now()}${extension}`);
  }
});

const profilePictureUpload = multer({
  storage: profilePictureStorage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedMimeTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      cb(new Error('Profile picture must be a PNG, JPG, or WebP image.'));
      return;
    }
    cb(null, true);
  }
});

const handleProfilePictureUpload = (req, res, next) => {
  profilePictureUpload.single('profilePicture')(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ message: 'Profile picture must be 3MB or smaller.' });
      return;
    }

    res.status(400).json({ message: error.message || 'Unable to upload profile picture.' });
  });
};

const teacherResourceUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, teacherResourceUploadDir);
    },
    filename: (req, file, cb) => {
      const extension = path.extname(file.originalname || '').toLowerCase();
      const safeBase = String(req.user?.id || 'teacher').replace(/[^a-zA-Z0-9_-]/g, '');
      cb(null, `${safeBase}-resource-${Date.now()}${extension || '.pdf'}`);
    }
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedMimeTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      cb(new Error('Resource file must be PDF, DOC, or DOCX.'));
      return;
    }

    cb(null, true);
  }
});

const handleTeacherResourceUpload = (req, res, next) => {
  teacherResourceUpload.single('resourceFile')(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ message: 'Resource file must be 10MB or smaller.' });
      return;
    }

    res.status(400).json({ message: error.message || 'Unable to upload resource file.' });
  });
};

router.get('/courses', authenticate, checkRole('teacher'), getTeacherCourses);

// Calendly webhook — no auth required, receives events directly from Calendly
router.post('/webhooks/calendly', handleCalendlyWebhook);
router.get('/courses/:id', authenticate, checkRole('teacher'), getCourseById);
router.post('/courses', authenticate, checkRole('teacher'), createCourse);
router.put('/courses/:id', authenticate, checkRole('teacher'), updateCourse);
router.delete('/courses/:id', authenticate, checkRole('teacher'), deleteCourse);
router.get('/classes/:classId/session-records', authenticate, checkRole('teacher'), getClassSessionRecords);
router.post('/classes/:classId/session-records', authenticate, checkRole('teacher'), saveClassSessionRecords);
router.get('/reports', authenticate, checkRole('teacher'), getTeacherReports);
router.get('/assignments', authenticate, checkRole('teacher'), getTeacherAssignments);
router.post('/assignments', authenticate, checkRole('teacher'), createTeacherAssignment);
router.put('/assignments/:assignmentId', authenticate, checkRole('teacher'), updateTeacherAssignment);
router.delete('/assignments/:assignmentId', authenticate, checkRole('teacher'), deleteTeacherAssignment);
router.get('/schedule', authenticate, checkRole('teacher'), getTeacherSchedule);
router.get('/resources', authenticate, checkRole('teacher'), getTeacherResources);
router.post('/resources/upload', authenticate, checkRole('teacher'), handleTeacherResourceUpload, uploadTeacherResource);
router.delete('/resources/:syllabusId', authenticate, checkRole('teacher'), deleteTeacherResource);

// Get teacher profile
router.get('/me', authenticate, checkRole('teacher'), getTeacherProfile);

// Book interview
router.post('/interview', authenticate, checkRole('teacher'), bookInterview);
router.post('/interview/cancel', authenticate, checkRole('teacher'), cancelTeacherInterview);

// Milestone management
router.get('/module-quiz', authenticate, checkRole('teacher'), getModuleQuiz);
router.post('/module-quiz/submit', authenticate, checkRole('teacher'), submitModuleQuiz);
router.get('/milestones', authenticate, checkRole('teacher'), getMilestones);
router.post('/milestones/:id/complete', authenticate, checkRole('teacher'), handleMilestoneUploads, completeMilestone);

router.put('/profile', authenticate, checkRole('teacher'), updateTeacherProfile);
router.post('/profile-picture', authenticate, checkRole('teacher'), handleProfilePictureUpload, uploadTeacherProfilePicture);


module.exports = router;