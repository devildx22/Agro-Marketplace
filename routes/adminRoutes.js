const express = require('express');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, adminOnly);

// Member-1, Rifat (Shared Admin - User Listing & Approval/Rejection API)
router.get('/users', async (req, res, next) => {
  const { status } = req.query;
  if (status && !['pending', 'approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status filter.' });
  }

  try {
    const query = { role: { $ne: 'admin' } };
    if (status) query.status = status;
    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    return res.status(200).json(users);
  } catch (error) {
    return next(error);
  }
});

router.put('/users/:id/status', async (req, res, next) => {
  const { status } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(status)) {
    return res.status(400).json({ message: 'Status must be approved, rejected, or pending.' });
  }

  try {
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: { $ne: 'admin' } },
      { status },
      { returnDocument: 'after', runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.status(200).json(user);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }
    return next(error);
  }
});

module.exports = router;
