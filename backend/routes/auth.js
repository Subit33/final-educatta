const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const { register, login, getMe, forgotPassword, resetPassword, logout } = require('../controllers/authController');

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', authenticate, getMe);
router.post('/logout', authenticate, logout);

module.exports = router;