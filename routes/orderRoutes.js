const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Produce = require('../models/Produce');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');
const { sendEmail } = require('../utils/sendEmail'); // Module 3 (Daud)

const router = express.Router();
const deliveryStatuses = ['Pending', 'Processing', 'Dispatched', 'Delivered'];

function calculateDistanceKm([lng1, lat1], [lng2, lat2]) {
  const toRadians = (degrees) => degrees * Math.PI / 180;
  const latitudeDifference = toRadians(lat2 - lat1);
  const longitudeDifference = toRadians(lng2 - lng1);
  const haversine = Math.min(1, Math.sin(latitudeDifference / 2) ** 2
    + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2))
    * Math.sin(longitudeDifference / 2) ** 2);
  const distance = 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
  return Math.round(distance * 10) / 10;
}

function validCoordinates(coordinates) {
  return Array.isArray(coordinates)
    && coordinates.length === 2
    && coordinates.every((c) => typeof c === 'number' && Number.isFinite(c))
    && coordinates[0] >= -180 && coordinates[0] <= 180
    && coordinates[1] >= -90 && coordinates[1] <= 90;
}

// Module 3: email a user by id, never block/fail the request
function notifyUser(userId, subject, text) {
  if (!mongoose.isValidObjectId(userId)) return;
  User.findById(userId).select('email')
    .then((user) => (user?.email ? sendEmail({ to: user.email, subject, text }) : null))
    .catch(() => {});
}

router.use(protect);

// ==========================================
// MODULE 1 (Daud): BULK ORDER PLACEMENT
// POST /api/orders  Body: { listingId (or produceId), quantityKg }
// Places a Pending order and locks the requested stock.
// ==========================================
router.post('/', async (req, res, next) => {
  if (req.user.role !== 'buyer') {
    return res.status(403).json({ message: 'Only buyers can place orders.' });
  }
  const listingId = req.body?.listingId || req.body?.produceId;
  const quantityKg = Number(req.body?.quantityKg);
  if (!mongoose.isValidObjectId(listingId)) {
    return res.status(400).json({ message: 'A valid listingId is required.' });
  }
  if (!Number.isFinite(quantityKg) || quantityKg <= 0) {
    return res.status(400).json({ message: 'quantityKg must be a positive number.' });
  }
  try {
    const buyerCoordinates = req.body.buyerCoordinates ?? req.user.location?.coordinates ?? [90.4125, 23.8103];
    if (!validCoordinates(buyerCoordinates)) {
      return res.status(400).json({ message: 'Buyer coordinates must be [longitude, latitude].' });
    }
    const listing = await Produce.findOneAndUpdate(
      { _id: listingId, quantityKg: { $gte: quantityKg } },
      { $inc: { quantityKg: -quantityKg } },
      { returnDocument: 'after' }
    );
    if (!listing) {
      const exists = await Produce.exists({ _id: listingId });
      return exists
        ? res.status(409).json({ message: 'Not enough stock is available for this order.' })
        : res.status(404).json({ message: 'Listing not found.' });
    }
    try {
      const farmCoordinates = listing.location?.coordinates || [];
      const order = await Order.create({
        listingId: listing._id,
        produceId: listing._id,
        cropType: listing.cropType,
        quantityKg,
        pricePerKg: listing.pricePerKg,
        totalPrice: Number((quantityKg * listing.pricePerKg).toFixed(2)),
        farmerId: listing.farmerId,
        farmerName: listing.farmerName,
        farmDistrict: listing.district,
        farmCoordinates,
        buyerId: req.user._id.toString(),
        buyerName: req.user.name,
        buyerShopName: req.user.retailShopName,
        buyerAddress: req.user.retailAddress,
        buyerCoordinates,
        distanceKm: farmCoordinates.length === 2
          ? calculateDistanceKm(farmCoordinates, buyerCoordinates) : 0,
        status: 'Pending',
        deliveryStatus: 'Pending'
      });
      notifyUser(listing.farmerId, 'New bulk order received',
        `Hello ${listing.farmerName},\n\n${req.user.name} placed a bulk order of ${quantityKg} kg ${listing.cropType} (total ৳${order.totalPrice}). Please approve or reject it from your farmer dashboard.`);
      return res.status(201).json(order);
    } catch (error) {
      await Produce.updateOne({ _id: listing._id }, { $inc: { quantityKg } });
      return next(error);
    }
  } catch (error) {
    return next(error);
  }
});

// GET /api/orders/my-orders - buyer: own orders, farmer: incoming orders
router.get('/my-orders', async (req, res, next) => {
  if (!['buyer', 'farmer'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Only buyers and farmers can view their orders.' });
  }
  try {
    const ownerField = req.user.role === 'buyer' ? 'buyerId' : 'farmerId';
    const orders = await Order.find({ [ownerField]: req.user._id.toString() }).sort({ createdAt: -1 });
    return res.status(200).json(orders);
  } catch (error) {
    return next(error);
  }
});

// ==========================================
// MODULE 2 (Daud): ORDER MANAGEMENT DASHBOARD
// GET /api/orders/farmer-orders
// PATCH /api/orders/:id/status { status: 'Approved' | 'Rejected' }
// Rejecting restores the locked stock exactly once.
// ==========================================
router.get('/farmer-orders', async (req, res) => {
  if (req.user.role !== 'farmer') {
    return res.status(403).json({ message: 'Only farmers can manage incoming orders.' });
  }
  try {
    const orders = await Order.find({ farmerId: String(req.user._id) }).sort({ createdAt: -1 });
    return res.status(200).json({ count: orders.length, data: orders });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load incoming orders.' });
  }
});

router.patch('/:id/status', async (req, res) => {
  if (req.user.role !== 'farmer') {
    return res.status(403).json({ message: 'Only farmers can manage incoming orders.' });
  }
  const { status } = req.body || {};
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid order.' });
  }
  if (!['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ message: "Status must be 'Approved' or 'Rejected'." });
  }
  try {
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, farmerId: String(req.user._id), $or: [{ status: 'Pending' }, { status: { $exists: false } }] },
      { $set: { status } },
      { returnDocument: 'after' }
    );
    if (!order) {
      const existing = await Order.findById(req.params.id);
      if (!existing) return res.status(404).json({ message: 'Order not found.' });
      if (existing.farmerId !== String(req.user._id)) {
        return res.status(403).json({ message: 'You can only manage your own orders.' });
      }
      return res.status(400).json({ message: `This order is already ${existing.status}.` });
    }
    if (status === 'Rejected') {
      await Produce.findByIdAndUpdate(order.listingId || order.produceId, {
        $inc: { quantityKg: order.quantityKg }
      });
    }
    notifyUser(order.buyerId, `Your order was ${status}`,
      `Hello ${order.buyerName},\n\nYour order of ${order.quantityKg} kg ${order.cropType} (total ৳${order.totalPrice}) from ${order.farmerName} is now ${status}.`
      + (status === 'Approved' ? '\nYour invoice is available in My Orders.' : ''));
    return res.status(200).json({
      message: status === 'Approved' ? 'Order approved.' : 'Order rejected and locked stock has been restored.',
      data: order
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update order status.' });
  }
});

// ==========================================
// MODULE 3 (Daud): DIGITAL INVOICE
// GET /api/orders/:id/invoice - printable HTML (Print -> Save as PDF)
// Only the order's buyer/farmer, only for Approved orders.
// ==========================================
router.get('/:id/invoice', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid order.' });
  }
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    const mine = order.buyerId === String(req.user._id) || order.farmerId === String(req.user._id);
    if (!mine) return res.status(403).json({ message: 'You can only view your own invoice.' });
    if (order.status !== 'Approved') {
      return res.status(400).json({ message: 'Invoice is available only for Approved orders.' });
    }
    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    res.set('Content-Type', 'text/html; charset=utf-8');
    return res.send(`<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${esc(order._id)}</title>
<style>body{font-family:Arial,sans-serif;margin:40px;color:#111}table{border-collapse:collapse;margin-top:16px}td,th{border:1px solid #999;padding:8px 14px;text-align:left}</style></head>
<body><h1>Agro Marketplace — Invoice</h1>
<p>Invoice / Order ID: ${esc(order._id)}<br>Date: ${esc(new Date(order.updatedAt || order.createdAt).toLocaleString())}<br>
Buyer: ${esc(order.buyerName)}<br>Farmer: ${esc(order.farmerName)}<br>Status: ${esc(order.status)}</p>
<table><tr><th>Crop</th><th>Quantity (kg)</th><th>Price / kg</th><th>Total</th></tr>
<tr><td>${esc(order.cropType)}</td><td>${esc(order.quantityKg)}</td><td>৳${esc(order.pricePerKg)}</td><td>৳${esc(order.totalPrice)}</td></tr></table>
<p>Use Print → Save as PDF to download this invoice.</p>
<script>window.print()</script></body></html>`);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to generate invoice.' });
  }
});

// Main branch: delivery status tracking (after farmer approval)
router.put('/:id/status', async (req, res, next) => {
  const { deliveryStatus } = req.body || {};
  if (!deliveryStatuses.includes(deliveryStatus)) {
    return res.status(400).json({ message: 'Invalid delivery status.' });
  }
  if (!['farmer', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Only the listing farmer or an Admin can update delivery status.' });
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid order ID.' });
  }
  try {
    const ownerFilter = req.user.role === 'farmer' ? { farmerId: req.user._id.toString() } : {};
    const existingOrder = await Order.findOne({ _id: req.params.id, ...ownerFilter });
    if (!existingOrder) return res.status(404).json({ message: 'Order not found.' });
    if (existingOrder.status !== 'Approved') {
      return res.status(400).json({ message: 'Order must be Approved by the farmer before delivery updates.' });
    }
    if (req.user.role === 'farmer') {
      const currentIndex = deliveryStatuses.indexOf(existingOrder.deliveryStatus);
      if (deliveryStatuses.indexOf(deliveryStatus) !== currentIndex + 1) {
        return res.status(400).json({ message: 'Delivery status must advance one step at a time.' });
      }
    }
    const updatedOrder = await Order.findOneAndUpdate(
      { _id: existingOrder._id, deliveryStatus: existingOrder.deliveryStatus, ...ownerFilter },
      { deliveryStatus },
      { returnDocument: 'after', runValidators: true }
    );
    if (!updatedOrder) {
      return res.status(409).json({ message: 'Order status changed. Refresh and try again.' });
    }
    return res.status(200).json(updatedOrder);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
module.exports.calculateDistanceKm = calculateDistanceKm;
