const express = require('express');
const rateLimit = require('express-rate-limit');
const { register, login, refresh, logout, changePassword } = require('../controllers/authController');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Slow down brute-force attempts on login.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many login attempts. Please try again later.' },
});

router.post('/login', loginLimiter, login);
router.post('/refresh', refresh);
router.post('/logout', logout);

// Only an existing admin can create new staff accounts.
router.post('/register', requireAuth, requireRole('admin'), register);
router.put('/change-password', requireAuth, changePassword);

module.exports = router;
