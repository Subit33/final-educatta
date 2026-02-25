const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const checkRole = require('../middleware/roleCheck');
const {
  getStudentProfile,
  updateStudentProfile,
  bookInterview
} = require('../controllers/studentController');

// Get student profile
router.get('/me', authenticate, checkRole('student'), getStudentProfile);

// Update student profile
router.put('/profile', authenticate, checkRole('student'), updateStudentProfile);

// Book interview
router.post('/interview', authenticate, checkRole('student'), bookInterview);

// Get high schools
router.get('/high-schools', async (req, res) => {
  try {
    const query = 'SELECT * FROM public.high_schools WHERE is_active = true ORDER BY name';
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching high schools:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;