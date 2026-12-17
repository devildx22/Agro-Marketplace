const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Review = require('../models/Review');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
const ALLOWED_TAGS = ['Fresh', 'Good packaging', 'On-time'];

function checkFields({ rating, tags, comment }, requireRating) {
  if (requireRating && rating === undefined) return 'rating is required';
  if (rating !== undefined && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
    return 'rating must be a whole number from 1 to 5';
  }
  if (tags !== undefined && (!Array.isArray(tags) || tags.some((t) => !ALLOWED_TAGS.includes(t)))) {
    return 'tags must be from: ' + ALLOWED_TAGS.join(', ');
  }
  if (comment !== undefined && (typeof comment !== 'string' || comment.length > 500)) {
    return 'comment must be text up to 500 characters';
  }
  return null;
}

router.use(protect);

// My Orders screen: buyer's orders with review button state
router.get('/my-orders', async (req, res) => {
  try {
    if (req.user.role !== 'buyer') return res.status(403).json({ message: 'Only buyers can use this.' });
    const { status } = req.query;
    const all = await Order.find({ buyerId: req.user._id.toString() }).sort({ createdAt: -1 });

    const counts = {
      all: all.length,
      completed: all.filter((o) => o.deliveryStatus === 'Delivered').length,
      pending: all.filter((o) => o.deliveryStatus !== 'Delivered').length
    };

    let orders = all;
    if (status && status.toLowerCase() === 'completed') orders = all.filter((o) => o.deliveryStatus === 'Delivered');
    else if (status && status.toLowerCase() === 'pending') orders = all.filter((o) => o.deliveryStatus !== 'Delivered');

    const reviews = await Review.find({ orderId: { $in: orders.map((o) => o._id) } });
    const byOrder = new Map(reviews.map((r) => [String(r.orderId), r]));

    const cards = orders.map((o) => {
      const review = byOrder.get(String(o._id));
      let reviewAction = 'DISABLED';
      let note = 'Available after delivery';
      if (o.deliveryStatus === 'Delivered') {
        reviewAction = review ? 'REVIEWED' : 'RATE';
        note = '';
      }
      return {
        id: o._id,
        orderCode: 'ORD-' + String(o._id).slice(-6).toUpperCase(),
        cropType: o.cropType,
        quantityKg: o.quantityKg,
        farmerName: o.farmerName,
        district: o.farmDistrict,
        totalPrice: o.totalPrice,
        deliveryStatus: o.deliveryStatus,
        reviewAction,
        note,
        reviewId: review ? review._id : null,
        yourRating: review ? review.rating : null
      };
    });
    res.json({ counts, orders: cards });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Submit a review
router.post('/', async (req, res) => {
  try {
    if (req.user.role !== 'buyer') return res.status(403).json({ error: 'Only buyers can write reviews' });
    const { orderId, rating, tags, comment } = req.body || {};
    if (!mongoose.isValidObjectId(orderId)) return res.status(400).json({ error: 'orderId is not a valid id' });
    const problem = checkFields({ rating, tags, comment }, true);
    if (problem) return res.status(400).json({ error: problem });

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.buyerId !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only review your own orders' });
    }
    if (order.deliveryStatus !== 'Delivered') {
      return res.status(400).json({ error: 'Available after delivery' });
    }
    if (await Review.findOne({ orderId })) {
      return res.status(409).json({ error: 'This order has already been reviewed' });
    }

    const review = await Review.create({
      orderId,
      buyerId: order.buyerId,
      buyerName: req.user.name,
      farmerId: order.farmerId,
      rating,
      tags: tags || [],
      comment: comment || '',
      verifiedPurchase: true
    });
    res.status(201).json(review);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get the review of one order
router.get('/order/:orderId', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.orderId)) return res.status(400).json({ error: 'orderId is not a valid id' });
    const review = await Review.findOne({ orderId: req.params.orderId });
    if (!review) return res.status(404).json({ error: 'No review for this order yet' });
    res.json(review);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// All reviews + average for a farmer
router.get('/farmer/:farmerId', async (req, res) => {
  try {
    const reviews = await Review.find({ farmerId: req.params.farmerId }).sort({ createdAt: -1 });
    const total = reviews.length;
    const average = total ? reviews.reduce((s, r) => s + r.rating, 0) / total : 0;
    const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach((r) => breakdown[r.rating]++);
    res.json({ farmerId: req.params.farmerId, totalReviews: total, averageRating: Math.round(average * 10) / 10, breakdown, reviews });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Edit own review
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'review id is not valid' });
    const { rating, tags, comment } = req.body || {};
    const problem = checkFields({ rating, tags, comment }, false);
    if (problem) return res.status(400).json({ error: problem });

    const updates = {};
    if (rating !== undefined) updates.rating = rating;
    if (tags !== undefined) updates.tags = tags;
    if (comment !== undefined) updates.comment = comment;

    const review = await Review.findOneAndUpdate(
      { _id: req.params.id, buyerId: req.user._id.toString() },
      updates,
      { returnDocument: 'after' }
    );
    if (!review) return res.status(404).json({ error: 'Review not found' });
    res.json(review);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete own review
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'review id is not valid' });
    const review = await Review.findOneAndDelete({ _id: req.params.id, buyerId: req.user._id.toString() });
    if (!review) return res.status(404).json({ error: 'Review not found' });
    res.json({ message: 'Review deleted', id: review._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;