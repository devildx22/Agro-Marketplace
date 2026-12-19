const express = require('express');
const Order = require('../models/Order');
const Produce = require('../models/Produce');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const SEASON_MONTHS = {
  Winter: [12, 1, 2],
  Summer: [3, 4, 5],
  Monsoon: [6, 7, 8],
  Autumn: [9, 10, 11],
};
const seasonOfMonth = (month) => Object.keys(SEASON_MONTHS).find((s) => SEASON_MONTHS[s].includes(month));
const round1 = (n) => Math.round(n * 10) / 10;

// Score = 3 x orders in the current season + 1 x all orders + 2 x this buyer's own orders
function scoreCrop({ seasonalOrders, totalOrders, myOrders }) {
  return 3 * seasonalOrders + totalOrders + 2 * myOrders;
}

function reasonFor({ seasonalOrders, totalOrders, myOrders }, season) {
  if (seasonalOrders > 0 && totalOrders >= 3) return `In season (${season}) and popular`;
  if (myOrders > 0) return 'You bought this before';
  if (totalOrders > 0) return 'Frequently bought on the platform';
  return 'Freshly listed and available now';
}

router.use(protect);

// Suggested crops for the buyer's homepage
router.get('/', async (req, res) => {
  try {
    if (!['buyer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Recommendations are available to buyers only' });
    }

    const season = seasonOfMonth(new Date().getMonth() + 1);
    const buyerId = req.user._id.toString();

    // 1) What is available right now (only crops with stock)
    const available = await Produce.aggregate([
      { $match: { quantityKg: { $gt: 0 } } },
      {
        $group: {
          _id: { $toLower: { $trim: { input: '$cropType' } } },
          cropType: { $first: '$cropType' },
          availableKg: { $sum: '$quantityKg' },
          listings: { $sum: 1 },
          lowestPrice: { $min: '$pricePerKg' },
          avgPrice: { $avg: '$pricePerKg' },
          districts: { $addToSet: '$district' },
        },
      },
    ]);

    // 2) What has been bought before (history): all time, this season, and by this buyer
    const history = await Order.aggregate([
      {
        $group: {
          _id: { $toLower: { $trim: { input: '$cropType' } } },
          totalOrders: { $sum: 1 },
          seasonalOrders: {
            $sum: { $cond: [{ $in: [{ $month: '$createdAt' }, SEASON_MONTHS[season]] }, 1, 0] },
          },
          myOrders: { $sum: { $cond: [{ $eq: ['$buyerId', buyerId] }, 1, 0] } },
        },
      },
    ]);
    const historyByCrop = new Map(history.map((h) => [h._id, h]));

    // 3) Combine, score and sort
    const recommendations = available
      .map((a) => {
        const h = historyByCrop.get(a._id) || { totalOrders: 0, seasonalOrders: 0, myOrders: 0 };
        const stats = { seasonalOrders: h.seasonalOrders, totalOrders: h.totalOrders, myOrders: h.myOrders };
        return {
          cropType: a.cropType,
          reason: reasonFor(stats, season),
          score: scoreCrop(stats),
          availableKg: a.availableKg,
          listings: a.listings,
          lowestPrice: round1(a.lowestPrice),
          avgPrice: round1(a.avgPrice),
          districts: a.districts.filter(Boolean).slice(0, 3),
          ...stats,
        };
      })
      .sort((x, y) => y.score - x.score || y.availableKg - x.availableKg)
      .slice(0, 6);

    res.json({ season, count: recommendations.length, recommendations });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
module.exports.scoreCrop = scoreCrop;
module.exports.reasonFor = reasonFor;