const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Produce = require('../models/Produce');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Only buyers can place bulk orders.
function buyerOnly(req, res, next) {
  if (req.user?.role !== 'buyer') {
    return res.status(403).json({ message: 'Only buyers can place bulk orders.' });
  }
  return next();
}

// Only farmers can manage incoming orders (Module 2).
function farmerOnly(req, res, next) {
  if (req.user?.role !== 'farmer') {
    return res.status(403).json({ message: 'Only farmers can manage incoming orders.' });
  }
  return next();
}

// ==========================================
// MODULE 1: BULK ORDER PLACEMENT (Member 2)
// POST /api/orders
// Body: { produceId, quantityKg }
// Places a Pending order and locks the requested stock.
// ==========================================
router.post('/', protect, buyerOnly, async (req, res) => {
  const { produceId } = req.body;
  const quantityKg = Number(req.body.quantityKg);

  if (!mongoose.isValidObjectId(produceId)) {
    return res.status(400).json({ message: 'Invalid produce listing.' });
  }
  if (!Number.isFinite(quantityKg) || quantityKg <= 0) {
    return res.status(400).json({ message: 'Quantity must be greater than 0 kg.' });
  }

  let stockLocked = false;

  try {
    // Atomically lock the stock: this only succeeds if enough
    // quantity is still available, so two buyers cannot order
    // the same stock at the same time.
    const produce = await Produce.findOneAndUpdate(
      { _id: produceId, quantityKg: { $gte: quantityKg } },
      { $inc: { quantityKg: -quantityKg } },
      { new: true }
    );

    if (!produce) {
      const exists = await Produce.exists({ _id: produceId });
      if (!exists) {
        return res.status(404).json({ message: 'Produce listing not found.' });
      }
      return res.status(400).json({ message: 'Not enough stock available for this quantity.' });
    }

    stockLocked = true;

    const order = await Order.create({
      buyerId: req.user._id,
      buyerName: req.user.name,
      farmerId: produce.farmerId,
      farmerName: produce.farmerName,
      produceId: produce._id,
      cropType: produce.cropType,
      quantityKg,
      pricePerKg: produce.pricePerKg,
      totalPrice: quantityKg * produce.pricePerKg,
      status: 'Pending'
    });

    return res.status(201).json({
      message: 'Bulk order placed successfully. Stock has been locked.',
      data: order,
      remainingQuantityKg: produce.quantityKg
    });
  } catch (error) {
    // If the order could not be saved, give the locked stock back.
    if (stockLocked) {
      await Produce.findByIdAndUpdate(produceId, { $inc: { quantityKg } }).catch(() => {});
    }
    return res.status(500).json({ message: 'Failed to place order. Please try again.' });
  }
});

// GET /api/orders/my-orders - the logged-in buyer's own orders
router.get('/my-orders', protect, buyerOnly, async (req, res) => {
  try {
    const orders = await Order.find({ buyerId: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({ count: orders.length, data: orders });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load your orders.' });
  }
});

// ==========================================
// MODULE 2: ORDER MANAGEMENT DASHBOARD (Member 2)
// GET /api/orders/farmer-orders
// The logged-in farmer's incoming orders, newest first.
// Note: Order.farmerId is a String, so compare with String(req.user._id).
// ==========================================
router.get('/farmer-orders', protect, farmerOnly, async (req, res) => {
  try {
    const orders = await Order.find({ farmerId: String(req.user._id) }).sort({ createdAt: -1 });
    return res.status(200).json({ count: orders.length, data: orders });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load incoming orders.' });
  }
});

// PATCH /api/orders/:id/status
// Body: { status: 'Approved' | 'Rejected' }
// Only the order's own farmer may decide, and only while it is Pending.
// Rejecting restores the stock that Module 1 locked, exactly once.
router.patch('/:id/status', protect, farmerOnly, async (req, res) => {
  const { status } = req.body;

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid order.' });
  }
  if (!['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ message: "Status must be 'Approved' or 'Rejected'." });
  }

  try {
    // Atomically move the order out of Pending. This only succeeds for
    // the farmer's own Pending order, so a decided order cannot be
    // changed again and stock can never be restored twice.
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, farmerId: String(req.user._id), status: 'Pending' },
      { $set: { status } },
      { new: true }
    );

    if (!order) {
      const existing = await Order.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ message: 'Order not found.' });
      }
      if (existing.farmerId !== String(req.user._id)) {
        return res.status(403).json({ message: 'You can only manage your own orders.' });
      }
      return res.status(400).json({ message: `This order is already ${existing.status}.` });
    }

    if (status === 'Rejected') {
      await Produce.findByIdAndUpdate(order.produceId, {
        $inc: { quantityKg: order.quantityKg }
      });
    }

    return res.status(200).json({
      message: status === 'Approved'
        ? 'Order approved.'
        : 'Order rejected and locked stock has been restored.',
      data: order
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update order status.' });
  }
});

module.exports = router;
