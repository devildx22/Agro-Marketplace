const express = require('express');
const Order = require('../models/Order');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SEASONS = ['Winter', 'Summer', 'Monsoon', 'Autumn'];
// Bangladesh-style seasons by month number (1-12)
const SEASON_MONTHS = {
  Winter: [12, 1, 2],
  Summer: [3, 4, 5],
  Monsoon: [6, 7, 8],
  Autumn: [9, 10, 11]
};

const round1 = (n) => Math.round(n * 10) / 10;
const previousSeason = (s) => SEASONS[(SEASONS.indexOf(s) + SEASONS.length - 1) % SEASONS.length];
const percentChange = (now, before) => (before ? round1(((now - before) / before) * 100) : null);
const direction = (pct) => (pct === null ? 'none' : pct > 0 ? 'up' : pct < 0 ? 'down' : 'same');

// Builds the filter for Delivered orders of a crop, optional district and season
function buildMatch({ crop, district, season }) {
  const match = { deliveryStatus: 'Delivered', cropType: crop };
  if (district && district !== 'All') match.farmDistrict = district;
  if (season && season !== 'All') {
    match.$expr = { $in: [{ $month: '$createdAt' }, SEASON_MONTHS[season]] };
  }
  return match;
}

async function averagePrice(filters) {
  const result = await Order.aggregate([
    { $match: buildMatch(filters) },
    { $group: { _id: null, avg: { $avg: '$pricePerKg' } } }
  ]);
  return result.length ? result[0].avg : null;
}

async function averageByDistrict(crop, season) {
  return Order.aggregate([
    { $match: buildMatch({ crop, season }) },
    { $group: { _id: '$farmDistrict', avg: { $avg: '$pricePerKg' } } }
  ]);
}

router.use(protect);
router.use((req, res, next) => {
  if (req.user.role !== 'farmer') {
    return res.status(403).json({ error: 'Price trends are available to farmers only' });
  }
  next();
});

// Filter options for the dropdowns
router.get('/filters', async (req, res) => {
  try {
    const crops = await Order.distinct('cropType', { deliveryStatus: 'Delivered' });
    const districts = await Order.distinct('farmDistrict', { deliveryStatus: 'Delivered' });
    res.json({
      crops: crops.sort(),
      districts: ['All', ...districts.filter(Boolean).sort()],
      seasons: ['All', ...SEASONS]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Compare districts (bar chart + table)
router.get('/districts', async (req, res) => {
  try {
    const { crop } = req.query;
    const season = req.query.season || 'All';
    if (!crop) return res.status(400).json({ error: 'crop query parameter is required' });
    if (season !== 'All' && !SEASONS.includes(season)) {
      return res.status(400).json({ error: 'season must be All, ' + SEASONS.join(', ') });
    }

    const current = await averageByDistrict(crop, season);
    if (!current.length) return res.status(404).json({ error: 'No delivered order data for these filters' });

    const prevName = season === 'All' ? null : previousSeason(season);
    const previous = prevName ? await averageByDistrict(crop, prevName) : [];
    const prevMap = new Map(previous.map((p) => [p._id, p.avg]));

    const districts = current
      .map((d) => {
        const pct = percentChange(d.avg, prevMap.get(d._id));
        return { district: d._id, season, avgPrice: round1(d.avg), changePercent: pct, direction: direction(pct) };
      })
      .sort((a, b) => b.avgPrice - a.avgPrice);

    res.json({ crop, season, unit: 'BDT per kg', comparedWith: prevName, districts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Summary cards + monthly line chart
router.get('/', async (req, res) => {
  try {
    const { crop } = req.query;
    const district = req.query.district || 'All';
    const season = req.query.season || 'All';
    if (!crop) return res.status(400).json({ error: 'crop query parameter is required' });
    if (season !== 'All' && !SEASONS.includes(season)) {
      return res.status(400).json({ error: 'season must be All, ' + SEASONS.join(', ') });
    }

    const avg = await averagePrice({ crop, district, season });
    if (avg === null) return res.status(404).json({ error: 'No delivered order data for these filters' });

    const top = await Order.aggregate([
      { $match: buildMatch({ crop, season }) },
      { $group: { _id: '$farmDistrict', avg: { $avg: '$pricePerKg' } } },
      { $sort: { avg: -1 } },
      { $limit: 1 }
    ]);

    let priceChange = null;
    if (season !== 'All') {
      const prevName = previousSeason(season);
      const prevAvg = await averagePrice({ crop, district, season: prevName });
      const pct = percentChange(avg, prevAvg);
      priceChange = { percent: pct, direction: direction(pct), comparedWith: prevName };
    }

    const monthly = await Order.aggregate([
      { $match: buildMatch({ crop, district }) },
      { $group: { _id: { $month: '$createdAt' }, avg: { $avg: '$pricePerKg' } } }
    ]);
    const monthMap = new Map(monthly.map((m) => [m._id, m.avg]));
    const monthlyPrices = MONTHS.map((name, i) => ({
      month: name,
      avgPrice: monthMap.has(i + 1) ? round1(monthMap.get(i + 1)) : null
    }));

    res.json({
      filters: { crop, district, season },
      unit: 'BDT per kg',
      averagePrice: round1(avg),
      topDistrict: top.length ? { name: top[0]._id, avgPrice: round1(top[0].avg) } : null,
      priceChange,
      monthlyPrices
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;