// Member-1, Rifat (DNS Fix, Express Setup & MongoDB Connection)
try {
  require('dns').setServers(['8.8.8.8', '1.1.1.1']);
} catch (error) {
  console.warn('DNS server override skipped:', error.message);
}
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Produce = require('./models/Produce');
const User = require('./models/User');
const bcrypt = require('bcryptjs');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const orderRoutes = require('./routes/orderRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const priceTrendRoutes = require('./routes/priceTrendRoutes');
const cartRoutes = require('./routes/cartRoutes');
const checkoutRoutes = require('./routes/checkoutRoutes');
const earningsRoutes = require('./routes/earningsRoutes');
const weatherRoutes = require('./routes/weatherRoutes');
const recommendationRoutes = require('./routes/recommendationRoutes');
const { protect } = require('./middleware/authMiddleware');

const app = express();
const PORT = process.env.PORT || 1353;

app.use(cors());
app.use(express.json());

// ===== Payments & Subscriptions (Member 3) =====
const paymentRoutes = require('./routes/paymentRoutes');
const subscriptionRoutes = require('./routes/subscriptionRoutes');
const { requireActiveSubscription } = require('./utils/subscription');
app.use('/api/payments', paymentRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/price-trends', protect, requireActiveSubscription);
// ===== end Payments & Subscriptions =====

// ===== OTP (Member 3) =====
const otpRoutes = require('./routes/otpRoutes');
app.use('/api/otp', otpRoutes);
// ===== end OTP =====

// ===== Manual Payments (Member 3) =====
const manualPaymentRoutes = require('./routes/manualPaymentRoutes');
app.use('/api/manual-payments', manualPaymentRoutes);
// ===== end Manual Payments =====

// Member-1, Rifat (Shared Route Mounts - Auth, Admin, Orders)
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/price-trends', priceTrendRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/earnings', earningsRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/recommendations', recommendationRoutes);

// Member-1, Rifat (Default Admin Seeder)
async function seedDefaultAdmin() {
  const adminExists = await User.exists({ email: 'admin@agromarket.com' });
  if (adminExists) return;

  await User.create({
    name: 'System Admin',
    email: 'admin@agromarket.com',
    phone: '01700000000',
    password: await bcrypt.hash('admin123', 10),
    role: 'admin',
    status: 'approved',
    district: 'Dhaka'
  });
  console.log('Default Admin account created');
}

mongoose.connect('mongodb+srv://rifatfarzadazad9_db_user:0nIpQtFYUagcsC9I@cluster0.6xxv5oi.mongodb.net/agro_marketplace')
  .then(async () => {
    console.log('Connected to MongoDB');
    await seedDefaultAdmin();
  })
  .catch((err) => console.error('MongoDB connection error:', err));

// ==========================================
// FEATURE 01: PRODUCT LISTING MANAGEMENT
// ==========================================

// 1. Create a new crop listing
// Member-1, Rifat (Module 1 - Listing CRUD: Create/Read/Update/Delete)
app.post('/api/listings', protect, async (req, res) => {
  if (req.user.role !== 'farmer' && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only farmers can create crop listings.' });
  }

  try {
    const body = req.body || {};
    const newListing = new Produce({
      cropType: body.cropType,
      quantityKg: body.quantityKg,
      pricePerKg: body.pricePerKg,
      district: body.district || req.user.district,
      location: body.location,
      farmerId: req.user.role === 'farmer' ? req.user._id.toString() : body.farmerId,
      farmerName: req.user.role === 'farmer' ? req.user.name : body.farmerName
    });
    const savedListing = await newListing.save();
    return res.status(201).json({ message: 'Crop listing created', data: savedListing });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// 2. Get all active crop listings
// Member-1, Rifat (Module 1 - Listing CRUD: Create/Read/Update/Delete)
app.get('/api/listings', async (req, res) => {
  try {
    const query = req.query.farmerId ? { farmerId: req.query.farmerId } : {};
    const listings = await Produce.find(query).sort({ createdAt: -1 });
    res.status(200).json({ count: listings.length, data: listings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Update an existing crop listing
// Member-1, Rifat (Module 1 - Listing CRUD: Create/Read/Update/Delete)
app.put('/api/listings/:id', protect, async (req, res) => {
  try {
    const listingFilter = req.user.role === 'admin'
      ? { _id: req.params.id }
      : { _id: req.params.id, farmerId: req.user._id.toString() };
    if (req.user.role !== 'farmer' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only farmers can update crop listings.' });
    }

    const update = {};
    for (const field of ['cropType', 'quantityKg', 'pricePerKg', 'district', 'location']) {
      if (req.body[field] !== undefined) update[field] = req.body[field];
    }
    const updated = await Produce.findOneAndUpdate(listingFilter, update, {
      returnDocument: 'after',
      runValidators: true
    });
    if (!updated) return res.status(404).json({ message: 'Listing not found' });
    return res.status(200).json({ message: 'Crop listing updated', data: updated });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// 4. Delete a crop listing
// Member-1, Rifat (Module 1 - Listing CRUD: Create/Read/Update/Delete)
app.delete('/api/listings/:id', protect, async (req, res) => {
  try {
    if (req.user.role !== 'farmer' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only farmers can delete crop listings.' });
    }
    const deleteFilter = req.user.role === 'admin'
      ? { _id: req.params.id }
      : { _id: req.params.id, farmerId: req.user._id.toString() };
    const deleted = await Produce.findOneAndDelete(deleteFilter);
    if (!deleted) return res.status(404).json({ message: 'Listing not found' });
    return res.status(200).json({ message: 'Crop listing deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==========================================
// FEATURE 02: GEO-SPATIAL PRODUCE SEARCH
// ==========================================

// 5. Search produce by crop type & max radius (km)
// Member-1, Rifat (Module 2 - Geo-Spatial Nearby & Filter Search)
app.get('/api/listings/search/nearby', async (req, res) => {
  try {
    const { lng, lat, radiusKm = 50, cropType } = req.query;
    const longitude = Number(lng);
    const latitude = Number(lat);
    const radius = Number(radiusKm);
    if (
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180
      || !Number.isFinite(latitude) || latitude < -90 || latitude > 90
      || !Number.isFinite(radius) || radius <= 0
    ) {
      return res.status(400).json({ message: 'Valid longitude, latitude, and positive radiusKm are required.' });
    }
    const radiusInRadians = radius / 6378.1;

    const query = {
      quantityKg: { $gt: 0 },
      location: {
        $geoWithin: {
          $centerSphere: [[longitude, latitude], radiusInRadians]
        }
      }
    };

    if (cropType) query.cropType = { $regex: escapeRegex(cropType), $options: 'i' };
    if (req.query.district) {
      query.district = { $regex: escapeRegex(req.query.district), $options: 'i' };
    }
    if (req.query.maxPrice !== undefined && req.query.maxPrice !== '') {
      const maxPrice = Number(req.query.maxPrice);
      if (!Number.isFinite(maxPrice) || maxPrice < 0) {
        return res.status(400).json({ message: 'maxPrice must be a non-negative number.' });
      }
      query.pricePerKg = { $lte: maxPrice };
    }

    const results = await Produce.find(query);
    res.status(200).json({ count: results.length, data: results });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 6. Filter active listings by district and max price
// Member-1, Rifat (Module 2 - Geo-Spatial Nearby & Filter Search)
app.get('/api/listings/search/filter', async (req, res) => {
  try {
    const { district, maxPrice } = req.query;
    const query = { quantityKg: { $gt: 0 } };
    if (district) query.district = { $regex: escapeRegex(district), $options: 'i' };
    if (maxPrice !== undefined && maxPrice !== '') {
      const price = Number(maxPrice);
      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({ message: 'maxPrice must be a non-negative number.' });
      }
      query.pricePerKg = { $lte: price };
    }

    const results = await Produce.find(query);
    res.status(200).json({ count: results.length, data: results });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Member-1, Rifat (Module 2 - Geo-Spatial Nearby & Filter Search)
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Server error.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Agro Marketplace Server running on port ${PORT}`);
});
