const express = require('express');
const router = express.Router();
const { register, login, getMe, forgotPassword, resetPassword, getUsers } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const upload = require('../middleware/multer');

router.post('/register', upload.single('avatar'), register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.post('/forgot-password', forgotPassword);
router.put('/reset-password/:token', resetPassword);
router.get('/users', protect, authorize('admin'), getUsers);

module.exports = router;
