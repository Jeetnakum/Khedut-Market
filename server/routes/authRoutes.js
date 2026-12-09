const express = require('express');
const router = express.Router();
const { sendOtp, verifyOtp, register, demoLogin, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);
router.post('/register', register);
router.post('/demo-login', demoLogin);
router.get('/me', protect, getMe);

module.exports = router;
