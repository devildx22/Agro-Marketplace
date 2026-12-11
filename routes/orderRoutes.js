const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Produce = require('../models/Produce');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

function buyerOnly(req, res, next) {
  if (req.user?.role !== 'buyer') {
    return res.status(403).json({ message: 'Only buyers can place bulk orders.' });
  }
  return next();
}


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
    if (stockLocked) {
      await Produce.findByIdAndUpdate(produceId, { $inc: { quantityKg } }).catch(() => {});
    }
    return res.status(500).json({ message: 'Failed to place order. Please try again.' });
  }
});

router.get('/my-orders', protect, buyerOnly, async (req, res) => {
  try {
    const orders = await Order.find({ buyerId: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({ count: orders.length, data: orders });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load your orders.' });
  }
});

module.exports = router;
