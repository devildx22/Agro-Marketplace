const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = 'agromarket_cse471_secret_key_2026';

// Member-1, Rifat (Security - JWT protect & adminOnly Middleware)
async function protect(req, res, next) {
  const authorization = req.headers.authorization;
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }

  try {
    const user = await User.findById(payload.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'User account not found.' });
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

// Member-1, Rifat (Security - JWT protect & adminOnly Middleware)
function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required.' });
  }

  return next();
}

function buyerOnly(req, res, next) {
  if (req.user?.role !== 'buyer') {
    return res.status(403).json({ message: 'Buyer access required.' });
  }

  return next();
}

function farmerOnly(req, res, next) {
  if (req.user?.role !== 'farmer') {
    return res.status(403).json({ message: 'Farmer access required.' });
  }

  return next();
}

module.exports = { JWT_SECRET, protect, adminOnly, buyerOnly, farmerOnly };
