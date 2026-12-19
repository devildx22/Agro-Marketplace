const express = require('express');
const fs = require('fs');
const path = require('path');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const round1 = (n) => Math.round(n * 10) / 10;

// The key lives in the .env file in the project root (never in the code, never on GitHub)
function getApiKey() {
  if (process.env.OPENWEATHER_API_KEY) return process.env.OPENWEATHER_API_KEY.trim();
  try {
    const text = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
    const match = text.match(/^\s*OPENWEATHER_API_KEY\s*=\s*(.+?)\s*$/m);
    return match ? match[1].replace(/^["']|["']$/g, '') : '';
  } catch {
    return '';
  }
}

// Simple rules that turn the weather into a farming tip
function adviceFor(day) {
  if (day.condition === 'Thunderstorm') return 'Thunderstorm risk: do not harvest or dispatch, keep stock covered and indoors.';
  if (day.rainChance >= 70 || day.rainMm >= 8) return 'Heavy rain likely: harvest early, cover produce and delay dispatch.';
  if (day.windKmh >= 35) return 'Strong winds: secure loads before dispatch.';
  if (day.tempMax >= 36) return 'Very hot: harvest early morning and keep produce in the shade.';
  if (day.rainChance >= 40) return 'Some rain possible: keep covers ready for harvested crops.';
  return 'Good day for harvesting and dispatching orders.';
}

// Turns OpenWeatherMap's 3-hourly list into one summary per day (first 5 days)
function summarizeForecast(data) {
  const offset = data.city?.timezone || 0;
  const byDate = new Map();
  for (const item of data.list || []) {
    const date = new Date((item.dt + offset) * 1000).toISOString().slice(0, 10);
    if (!byDate.has(date)) byDate.set(date, []);
    byDate.get(date).push(item);
  }

  return [...byDate.entries()].slice(0, 5).map(([date, items]) => {
    const mains = items.map((i) => i.weather?.[0]?.main).filter(Boolean);
    const counts = {};
    mains.forEach((m) => { counts[m] = (counts[m] || 0) + 1; });
    let condition = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || 'Clear';
    if (mains.includes('Thunderstorm')) condition = 'Thunderstorm';
    else if (mains.includes('Rain') && Math.max(...items.map((i) => i.pop || 0)) >= 0.4) condition = 'Rain';
    const sample = items.find((i) => i.weather?.[0]?.main === condition) || items[0];

    const day = {
      date,
      label: WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()],
      tempMin: Math.round(Math.min(...items.map((i) => i.main.temp_min))),
      tempMax: Math.round(Math.max(...items.map((i) => i.main.temp_max))),
      condition,
      description: sample.weather?.[0]?.description || condition,
      rainChance: Math.round(Math.max(...items.map((i) => i.pop || 0)) * 100),
      rainMm: round1(items.reduce((sum, i) => sum + (i.rain?.['3h'] || 0), 0)),
      humidity: Math.round(items.reduce((sum, i) => sum + i.main.humidity, 0) / items.length),
      windKmh: Math.round(Math.max(...items.map((i) => i.wind?.speed || 0)) * 3.6),
    };
    day.advice = adviceFor(day);
    return day;
  });
}

// Used when the API key is missing or not active yet, so the screen still works
function sampleForecast() {
  const pattern = [
    ['Clear', 'clear sky', 22, 33, 5, 0],
    ['Clouds', 'scattered clouds', 23, 32, 20, 0],
    ['Rain', 'moderate rain', 24, 30, 80, 12],
    ['Rain', 'light rain', 23, 29, 55, 4],
    ['Clear', 'sunny', 22, 34, 10, 0],
  ];
  return pattern.map(([condition, description, tempMin, tempMax, rainChance, rainMm], i) => {
    const d = new Date(Date.now() + i * 86400000);
    const day = {
      date: d.toISOString().slice(0, 10),
      label: WEEKDAYS[d.getUTCDay()],
      tempMin, tempMax, condition, description, rainChance, rainMm,
      humidity: 70 + i * 2, windKmh: 12 + i * 3,
    };
    day.advice = adviceFor(day);
    return day;
  });
}

router.use(protect);

// 5-day forecast for the farmer's farm (or for ?lat=&lng=)
router.get('/forecast', async (req, res) => {
  try {
    if (!['farmer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Weather forecast is available to farmers only' });
    }

    const [userLng, userLat] = req.user.location?.coordinates || [90.4125, 23.8103];
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : userLat;
    const lng = req.query.lng !== undefined ? Number(req.query.lng) : userLng;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return res.status(400).json({ error: 'lat and lng must be valid coordinates' });
    }

    const key = getApiKey();
    if (!key) {
      return res.json({ source: 'sample', notice: 'No OpenWeatherMap API key found. Showing a sample forecast.', location: req.user.district || 'Your farm', days: sampleForecast() });
    }

    const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lng}&units=metric&appid=${encodeURIComponent(key)}`;
    let response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    } catch {
      return res.json({ source: 'sample', notice: 'Weather service could not be reached. Showing a sample forecast.', location: req.user.district || 'Your farm', days: sampleForecast() });
    }
    if (!response.ok) {
      const why = response.status === 401 ? 'The API key is not active yet or is invalid.' : `Weather service error (${response.status}).`;
      return res.json({ source: 'sample', notice: `${why} Showing a sample forecast.`, location: req.user.district || 'Your farm', days: sampleForecast() });
    }

    const data = await response.json();
    res.json({ source: 'live', location: data.city?.name || req.user.district || 'Your farm', days: summarizeForecast(data) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
module.exports.summarizeForecast = summarizeForecast;
module.exports.adviceFor = adviceFor;