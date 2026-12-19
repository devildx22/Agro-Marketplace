const express = require('express');
const { protect, farmerOnly } = require('../middleware/authMiddleware');
const { PLANS, getSubscriptionStatus } = require('../utils/subscription');

const router = express.Router();

router.get('/plans', (req, res) => {
  res.status(200).json(Object.entries(PLANS).map(([key, plan]) => ({ key, ...plan })));
});

router.get('/me', protect, farmerOnly, async (req, res) => {
  res.status(200).json(await getSubscriptionStatus(req.user._id));
});

module.exports = router;
