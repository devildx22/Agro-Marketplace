const express = require('express');
const Transaction = require('../models/Transaction');
const { protect, farmerOnly } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect, farmerOnly);

const round2 = (n) => Math.round(n * 100) / 100;

// GET /api/earnings/summary: gross, commission, net pending
router.get('/summary', async (req, res) => {
  const [s] = await Transaction.aggregate([
    { $match: { farmerId: req.user._id.toString() } },
    {
      $group: {
        _id: null,
        totalGross: { $sum: '$grossAmount' },
        totalCommission: { $sum: '$commissionAmount' },
        totalNet: { $sum: '$netAmount' },
        netPending: {
          $sum: { $cond: [{ $eq: ['$payoutStatus', 'pending'] }, '$netAmount', 0] }
        },
        netPaid: {
          $sum: { $cond: [{ $eq: ['$payoutStatus', 'paid'] }, '$netAmount', 0] }
        },
        transactionCount: { $sum: 1 }
      }
    }
  ]);

  res.status(200).json({
    totalGross: round2(s?.totalGross || 0),
    totalCommission: round2(s?.totalCommission || 0),
    totalNet: round2(s?.totalNet || 0),
    netPending: round2(s?.netPending || 0),
    netPaid: round2(s?.netPaid || 0),
    transactionCount: s?.transactionCount || 0
  });
});

// GET /api/earnings/transactions: ledger rows (newest first)
router.get('/transactions', async (req, res) => {
  const transactions = await Transaction
    .find({ farmerId: req.user._id.toString() })
    .sort({ createdAt: -1 });
  res.status(200).json(transactions);
});

module.exports = router;
