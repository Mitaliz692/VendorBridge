const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const ActivityLog = require('../models/ActivityLog');
const { sendEmail } = require('../config/mailer');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

// @desc    Register user
// @route   POST /api/auth/register
const register = async (req, res) => {
  try {
    const { firstName, lastName, email, password, phone, role, country, additionalInfo,
            companyName, category, gstNumber, address } = req.body;

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: 'Email already registered' });

    const avatar = req.file ? `/uploads/${req.file.filename}` : '';
    const user = await User.create({ firstName, lastName, email, password, phone, role, country, additionalInfo, avatar });

    // Auto-create a Vendor profile when registering as a vendor role
    if (role === 'vendor') {
      await Vendor.create({
        companyName: companyName || `${firstName} ${lastName}`,
        category: category || 'Other',
        gstNumber: gstNumber || '',
        contactNumber: phone || '',
        email,
        address: address || country || '',
        status: 'pending',
        userId: user._id,
        createdBy: user._id,
      });

      await ActivityLog.create({
        type: 'vendor',
        message: `Vendor self-registered: ${companyName || firstName + ' ' + lastName} (${email})`,
        performedBy: user._id,
        performedByName: `${firstName} ${lastName}`,
      });
    }

    await ActivityLog.create({
      type: 'auth', message: `New user registered: ${firstName} ${lastName} (${role})`,
      performedBy: user._id, performedByName: `${firstName} ${lastName}`,
    });

    const token = generateToken(user._id);
    res.status(201).json({
      success: true,
      token,
      user: { _id: user._id, firstName, lastName, email, role, avatar },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Please provide email and password' });

    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (!user.isActive)
      return res.status(401).json({ success: false, message: 'Account is deactivated' });

    const token = generateToken(user._id);
    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
const getMe = async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  res.json({ success: true, user });
};

// @desc    Forgot password - sends reset email
// @route   POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) return res.status(404).json({ success: false, message: 'No user with that email' });

    const resetToken = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
    const html = `
      <div style="font-family:Inter,sans-serif;max-width:600px;margin:auto;padding:32px;background:#0f1117;color:#fff;border-radius:12px;">
        <h2 style="color:#22c55e;">VendorBridge — Password Reset</h2>
        <p>You requested a password reset. Click the button below to reset your password:</p>
        <a href="${resetUrl}" style="display:inline-block;background:#22c55e;color:#000;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;margin:16px 0;">Reset Password</a>
        <p style="color:#888;font-size:12px;">This link expires in 10 minutes. If you didn't request this, ignore this email.</p>
      </div>`;

    await sendEmail({ to: user.email, subject: 'VendorBridge — Password Reset Request', html });
    res.json({ success: true, message: 'Password reset email sent' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Reset password
// @route   PUT /api/auth/reset-password/:token
const resetPassword = async (req, res) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    });
    if (!user) return res.status(400).json({ success: false, message: 'Invalid or expired token' });

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    const token = generateToken(user._id);
    res.json({ success: true, token, message: 'Password reset successful' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all users (admin)
// @route   GET /api/auth/users
const getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort('-createdAt');
    res.json({ success: true, count: users.length, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { register, login, getMe, forgotPassword, resetPassword, getUsers };
