const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const authenticate = require('../middleware/auth');
const checkRole = require('../middleware/roleCheck');
const db = require('../config/db');
const {
  getStudentProfile,
  bookInterview,
  updateStudentProfile,
  uploadStudentProfilePicture,
  completeProfile,
  getUpcomingClasses,
  getRecentAssignments,
  getNotifications,
  getGrades,
  getPaymentOptions,
  createPaymentIntent,
  getPaymentStatus
} = require('../controllers/studentController');

const profilePictureUploadDir = path.join(__dirname, '..', 'uploads', 'profile_pictures');
fs.mkdirSync(profilePictureUploadDir, { recursive: true });

const profilePictureStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, profilePictureUploadDir);
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname || '').toLowerCase();
    const safeBase = String(req.user?.id || 'student').replace(/[^a-zA-Z0-9_-]/g, '');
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

// Get student profile
router.get('/me', authenticate, checkRole('student'), getStudentProfile);

// Book interview
router.post('/interview', authenticate, checkRole('student'), bookInterview);

// Update student profile
router.put('/profile', authenticate, checkRole('student'), updateStudentProfile);
router.post('/profile-picture', authenticate, checkRole('student'), handleProfilePictureUpload, uploadStudentProfilePicture);

router.post('/profile-complete', authenticate, checkRole('student'), completeProfile);

router.get('/upcoming-classes', authenticate, checkRole('student'), getUpcomingClasses);
router.get('/recent-assignments', authenticate, checkRole('student'), getRecentAssignments);
router.get('/notifications', authenticate, checkRole('student'), getNotifications);
router.get('/grades', authenticate, checkRole('student'), getGrades);

router.get('/payment/options', authenticate, checkRole('student'), getPaymentOptions);
router.get('/payment/status', authenticate, checkRole('student'), getPaymentStatus);
router.post('/payment/intent', authenticate, checkRole('student'), createPaymentIntent);

// Get high schools
router.get('/high-schools', async (req, res) => {
  try {
    const db = require('../config/db');
    const query = 'SELECT * FROM public.high_schools WHERE is_active = true ORDER BY name';
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching high schools:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Request final approval
router.post('/request-approval', authenticate, checkRole('student'), async (req, res) => {
  try {
    const userId = req.user.id;
    
    const updateQuery = `
      UPDATE public.users 
      SET sign_up_status = 'pending_approval'
      WHERE id = $1
    `;
    
    await db.query(updateQuery, [userId]);
    
    res.json({
      message: 'Profile submitted for final approval'
    });
  } catch (error) {
    console.error('Error requesting final approval:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;