const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const Otp = require('../models/Otp');
const { JWT_SECRET } = require('../middleware/authMiddleware');
const { SMS_MODE, sendSms } = require('../utils/sms');

const router = express.Router();

const PURPOSES = ['register', 'reset-password', 'checkout'];
const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

// Accepts 01XXXXXXXXX or 8801XXXXXXXXX (with or without + and spaces)
function normalizePhone(input) {
  let digits = String(input || '').replace(/\D/g, '');
  if (digits.startsWith('01')) digits = `88${digits}`;
  return /^8801[3-9]\d{8}$/.test(digits) ? digits : null;
}

const hashCode = (phone, purpose, code) =>
  crypto.createHmac('sha256', JWT_SECRET).update(`${phone}:${purpose}:${code}`).digest('hex');

// Simple per-IP limit: 5 send requests per 10 minutes (protects SMS credit)
const hits = new Map();
function limitSends(req, res, next) {
  const now = Date.now();
  const recent = (hits.get(req.ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (recent.length >= 5) {
    return res.status(429).json({ message: 'Too many OTP requests. Try again later.' });
  }
  recent.push(now);
  hits.set(req.ip, recent);
  return next();
}

// POST /api/otp/send  { phone, purpose }
router.post('/send', limitSends, async (req, res) => {
  const { phone, purpose } = req.body || {};
  const number = normalizePhone(phone);
  if (!number) return res.status(400).json({ message: 'Enter a valid Bangladeshi mobile number.' });
  if (!PURPOSES.includes(purpose)) return res.status(400).json({ message: 'Invalid purpose.' });

  const existing = await Otp.findOne({ phone: number, purpose });
  if (existing) {
    const elapsed = Date.now() - existing.lastSentAt.getTime();
    if (elapsed < RESEND_COOLDOWN_MS) {
      const wait = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
      return res.status(429).json({ message: `Please wait ${wait}s before requesting a new code.` });
    }
  }

  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  await Otp.findOneAndUpdate(
    { phone: number, purpose },
    {
      codeHash: hashCode(number, purpose, code),
      attempts: 0,
      consumed: false,
      lastSentAt: new Date(),
      expiresAt: new Date(Date.now() + OTP_TTL_MS)
    },
    { upsert: true, setDefaultsOnInsert: true }
  );

  try {
    await sendSms(number, `Your Agro Marketplace verification code is ${code}. It expires in 5 minutes.`);
  } catch (error) {
    console.error('[OTP] SMS error:', error.message, error.cause?.code || '');
    await Otp.deleteOne({ phone: number, purpose });
    return res.status(502).json({ message: 'Could not send the SMS. Please try again.' });
  }

  return res.status(200).json({
    message: 'OTP sent.',
    expiresInSeconds: OTP_TTL_MS / 1000,
    ...(SMS_MODE === 'mock' && { devOtp: code }) // demo only: appears in mock mode, never with a real provider
  });
});

// POST /api/otp/verify  { phone, purpose, code }
router.post('/verify', async (req, res) => {
  const { phone, purpose, code } = req.body || {};
  const number = normalizePhone(phone);
  if (!number || !PURPOSES.includes(purpose) || !/^\d{6}$/.test(String(code || ''))) {
    return res.status(400).json({ message: 'Phone, purpose and a 6-digit code are required.' });
  }

  const otp = await Otp.findOne({ phone: number, purpose });
  if (!otp || otp.consumed || otp.expiresAt <= new Date()) {
    return res.status(400).json({ message: 'Code expired or not requested. Request a new one.' });
  }
  if (otp.attempts >= MAX_ATTEMPTS) {
    return res.status(429).json({ message: 'Too many wrong attempts. Request a new code.' });
  }

  const expected = Buffer.from(otp.codeHash, 'hex');
  const given = Buffer.from(hashCode(number, purpose, String(code)), 'hex');
  if (!crypto.timingSafeEqual(expected, given)) {
    await Otp.updateOne({ _id: otp._id }, { $inc: { attempts: 1 } });
    return res.status(400).json({ message: 'Incorrect code.' });
  }

  // Only one request can use the code
  const claimed = await Otp.findOneAndUpdate({ _id: otp._id, consumed: false }, { consumed: true });
  if (!claimed) return res.status(400).json({ message: 'This code was already used.' });

  const otpToken = jwt.sign({ phone: number, purpose, otp: true }, JWT_SECRET, { expiresIn: '10m' });
  return res.status(200).json({ verified: true, phone: number, otpToken });
});

// For other routes: confirms a phone was verified for a purpose
function verifyOtpToken(token, phone, purpose) {
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return payload.otp === true && payload.purpose === purpose && payload.phone === normalizePhone(phone);
  } catch {
    return false;
  }
}

module.exports = router;
module.exports.verifyOtpToken = verifyOtpToken;
