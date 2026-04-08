// routes/auth.js
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

router.post('/register',         ctrl.register);
router.post('/login',            ctrl.login);
router.post('/refresh',          ctrl.refreshToken);
router.post('/logout',           ctrl.logout);
router.get('/me',                authenticate, ctrl.me);
router.put('/profile',           authenticate, ctrl.updateProfile);
router.put('/change-password',   authenticate, ctrl.changePassword);

module.exports = router;
