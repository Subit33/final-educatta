const router = require('express').Router();
const authenticate = require('../middleware/auth');
const checkRole = require('../middleware/roleCheck');
const db = require('../config/db');
const {
  getStudentProfile,
  bookInterview,
  updateStudentProfile,
  completeProfile,
  getUpcomingClasses,
  getRecentAssignments,
  getNotifications,
  getGrades,
  getPaymentOptions,
  createPaymentIntent,
  getPaymentStatus
} = require('../controllers/studentController');

// Get student profile
router.get('/me', authenticate, checkRole('student'), getStudentProfile);

// Book interview
router.post('/interview', authenticate, checkRole('student'), bookInterview);

// Update student profile
router.put('/profile', authenticate, checkRole('student'), updateStudentProfile);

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