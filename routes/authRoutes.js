const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { JWT_SECRET, protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Member-1, Rifat (Password Reset - 2-Step Phone OTP Forgot/Reset)
function maskPhone(phone) {
  if (phone.length <= 5) return '*'.repeat(phone.length);
  return `${phone.slice(0, 3)}${'*'.repeat(phone.length - 5)}${phone.slice(-2)}`;
}

// Member-1, Rifat (Shared Auth - Register, Login & Profile)
router.post('/register', async (req, res, next) => {
  const {
    name,
    email,
    phone,
    password,
    role,
    farmName,
    farmAddress,
    retailShopName,
    retailAddress,
    district,
    coordinates
  } = req.body || {};

  if (!['farmer', 'buyer'].includes(role)) {
    return res.status(400).json({ message: 'Role must be farmer or buyer.' });
  }
  if ([name, email, phone, password].some((value) => typeof value !== 'string' || !value.trim())) {
    return res.status(400).json({ message: 'Name, email, phone, and password are required.' });
  }
  if (coordinates !== undefined && (
    !Array.isArray(coordinates)
    || coordinates.length !== 2
    || coordinates.some((coordinate) => typeof coordinate !== 'number' || !Number.isFinite(coordinate))
    || coordinates[0] < -180
    || coordinates[0] > 180
    || coordinates[1] < -90
    || coordinates[1] > 90
  )) {
    return res.status(400).json({ message: 'Coordinates must be [longitude, latitude] within valid geographic ranges.' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      name,
      email: typeof email === 'string' ? email.trim().toLowerCase() : email,
      phone,
      password: hashedPassword,
      role,
      status: 'pending',
      farmName,
      farmAddress,
      retailShopName,
      retailAddress,
      district,
      ...(Array.isArray(coordinates) && { location: { type: 'Point', coordinates } })
    });

    await user.save();
    return res.status(201).json({
      message: 'Registration submitted. Please wait for Admin approval.'
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    return next(error);
  }
});

// Member-1, Rifat (Password Reset - 2-Step Phone OTP Forgot/Reset)
router.post('/forgot-password', async (req, res, next) => {
  const { email, phone } = req.body || {};
  if (typeof email !== 'string' || !email.trim() || typeof phone !== 'string' || !phone.trim()) {
    return res.status(400).json({ message: 'Email and phone number are required.' });
  }

  try {
    const normalizedEmail = email.toLowerCase().trim();
    const normalizedPhone = phone.trim();
    const user = await User.findOne({ email: normalizedEmail, phone: normalizedPhone });
    if (!user) {
      return res.status(404).json({ message: 'No account found matching that email and phone number.' });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    user.resetOtp = otp;
    user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    return res.status(200).json({
      message: 'Verification code sent to your registered phone number.',
      maskedPhone: maskPhone(user.phone),
      demoOtp: otp
    });
  } catch (error) {
    return next(error);
  }
});

// Member-1, Rifat (Password Reset - 2-Step Phone OTP Forgot/Reset)
router.post('/reset-password', async (req, res, next) => {
  const { email, phone, otp, newPassword } = req.body || {};
  if (
    typeof email !== 'string' || !email.trim()
    || typeof phone !== 'string' || !phone.trim()
    || typeof otp !== 'string' || !otp.trim()
    || typeof newPassword !== 'string' || newPassword.length < 6
  ) {
    return res.status(400).json({ message: 'Email, phone, a 6-digit code, and a password of at least 6 characters are required.' });
  }

  try {
    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      phone: phone.trim()
    }).select('+resetOtp +resetOtpExpires');
    if (!user) {
      return res.status(404).json({ message: 'No account found matching that email and phone number.' });
    }
    if (!user.resetOtp || user.resetOtp !== otp.trim() || !user.resetOtpExpires || user.resetOtpExpires <= new Date()) {
      return res.status(400).json({ message: 'Invalid or expired verification code.' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetOtp = null;
    user.resetOtpExpires = null;
    await user.save();

    return res.status(200).json({
      message: 'Password reset successful! You can now sign in with your new password.'
    });
  } catch (error) {
    return next(error);
  }
});

// Member-1, Rifat (Shared Auth - Register, Login & Profile)
router.post('/login', async (req, res, next) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.status === 'rejected') {
      return res.status(403).json({ message: 'Your registration was rejected by Admin.' });
    }
    if (user.role !== 'admin' && user.status === 'pending') {
      return res.status(403).json({ message: 'Your account is pending Admin approval.' });
    }

    const token = jwt.sign(
      { id: user._id.toString(), role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    const safeUser = user.toObject();
    delete safeUser.password;

    return res.status(200).json({ token, user: safeUser });
  } catch (error) {
    return next(error);
  }
});

// Member-1, Rifat (Shared Auth - Register, Login & Profile)
router.get('/me', protect, (req, res) => {
  res.status(200).json(req.user);
});

module.exports = router;
