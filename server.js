require('dns').setServers(['8.8.8.8', '1.1.1.1']);
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Produce = require('./models/Produce');
const User = require('./models/User');
const bcrypt = require('bcryptjs');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const cartRoutes = require('./routes/cartRoutes');         // NEW
const orderRoutes = require('./routes/orderRoutes');       // NEW
const earningsRoutes = require('./routes/earningsRoutes'); // NEW

const app = express();
const PORT = 1353;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/cart', cartRoutes);         // NEW
app.use('/api/orders', orderRoutes);      // NEW
app.use('/api/earnings', earningsRoutes); // NEW

mongoose.connect('YOUR_MONGODB_CONNECTION_STRING_HERE')
  .then(async () => {
    console.log('Connected to MongoDB');
    const adminExists = await User.exists({ email: 'admin@agromarket.com' });
    if (!adminExists) {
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
  })
  .catch((err) => console.error('MongoDB connection error:', err));

// ==========================================
// FEATURE 01: PRODUCT LISTING MANAGEMENT
// ==========================================

// 1. Create a new crop listing
app.post('/api/listings', async (req, res) => {
  try {
    const newListing = new Produce(req.body);
    const savedListing = await newListing.save();
    res.status(201).json({ message: 'Crop listing created', data: savedListing });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. Get all active crop listings
app.get('/api/listings', async (req, res) => {
  try {
    const listings = await Produce.find().sort({ createdAt: -1 });
    res.status(200).json({ count: listings.length, data: listings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Update an existing crop listing
app.put('/api/listings/:id', async (req, res) => {
  try {
    const updated = await Produce.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: 'Listing not found' });
    res.status(200).json({ message: 'Crop listing updated', data: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 4. Delete a crop listing
app.delete('/api/listings/:id', async (req, res) => {
  try {
    const deleted = await Produce.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Listing not found' });
    res.status(200).json({ message: 'Crop listing deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==========================================
// FEATURE 02: GEO-SPATIAL PRODUCE SEARCH
// ==========================================

// 5. Search produce by crop type & max radius (km)
app.get('/api/listings/search/nearby', async (req, res) => {
  try {
    const { lng, lat, radiusKm = 50, cropType } = req.query;
    const radiusInRadians = parseFloat(radiusKm) / 6378.1;

    const query = {
      location: {
        $geoWithin: {
          $centerSphere: [[parseFloat(lng), parseFloat(lat)], radiusInRadians]
        }
      }
    };

    if (cropType) {
      query.cropType = { $regex: cropType, $options: 'i' };
    }

    const results = await Produce.find(query);
    res.status(200).json({ count: results.length, data: results });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 6. Filter active listings by district and max price
app.get('/api/listings/search/filter', async (req, res) => {
  try {
    const { district, maxPrice } = req.query;
    const query = {};
    if (district) query.district = { $regex: district, $options: 'i' };
    if (maxPrice) query.pricePerKg = { $lte: parseFloat(maxPrice) };

    const results = await Produce.find(query);
    res.status(200).json({ count: results.length, data: results });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// NEW: error handler (must be after all routes, before listen)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Server error.' });
});

app.listen(PORT, () => {
  console.log(`Agro Marketplace Server running on http://127.0.0.1:${PORT}`);
});
