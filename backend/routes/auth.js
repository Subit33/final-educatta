const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { register, login, getMe, forgotPassword, resetPassword } = require('../controllers/authController');

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', authenticate, getMe); // Add authenticate middleware

module.exports = router;