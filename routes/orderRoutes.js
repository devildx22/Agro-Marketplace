const express = require('express');
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Produce = require('../models/Produce');
const Order = require('../models/Order');
const Transaction = require('../models/Transaction');
const { protect, buyerOnly } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect, buyerOnly);

// TODO: replace with the real commission setting in a later feature
const PLATFORM_COMMISSION_RATE = 0.05;

const round2 = (n) => Math.round(n * 100) / 100;

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// POST /api/orders/checkout: cart -> order + one ledger entry per farmer
router.post('/checkout', async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    let createdOrder;

    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ buyer: req.user._id }).session(session);
      if (!cart || cart.items.length === 0) {
        throw httpError(400, 'Your cart is empty.');
      }

      const orderItems = [];
      for (const item of cart.items) {
        // Atomically reduce stock only if enough is available
        const produce = await Produce.findOneAndUpdate(
          { _id: item.produce, quantityKg: { $gte: item.quantityKg } },
          { $inc: { quantityKg: -item.quantityKg } },
          { session, returnDocument: 'after' }
        );
        if (!produce) {
          throw httpError(409, 'An item in your cart is no longer available in the requested quantity. Please review your cart.');
        }
        orderItems.push({
          produce: produce._id,
          farmerId: produce.farmerId,
          farmerName: produce.farmerName,
          cropType: produce.cropType,
          pricePerKg: produce.pricePerKg,
          quantityKg: item.quantityKg,
          lineTotal: round2(produce.pricePerKg * item.quantityKg)
        });
      }

      const totalAmount = round2(orderItems.reduce((sum, i) => sum + i.lineTotal, 0));

      const [order] = await Order.create(
        [{ buyer: req.user._id, items: orderItems, totalAmount }],
        { session }
      );

      // Group items by farmer -> one ledger row each
      const byFarmer = {};
      for (const i of orderItems) {
        (byFarmer[i.farmerId] ||= []).push(i);
      }

      const transactions = Object.entries(byFarmer).map(([farmerId, items]) => {
        const grossAmount = round2(items.reduce((s, i) => s + i.lineTotal, 0));
        const commissionAmount = round2(grossAmount * PLATFORM_COMMISSION_RATE);
        return {
          farmerId,
          order: order._id,
          buyerName: req.user.name,
          items: items.map(({ cropType, quantityKg, pricePerKg, lineTotal }) => ({
            cropType, quantityKg, pricePerKg, lineTotal
          })),
          grossAmount,
          commissionRate: PLATFORM_COMMISSION_RATE,
          commissionAmount,
          netAmount: round2(grossAmount - commissionAmount)
        };
      });

      await Transaction.create(transactions, { session, ordered: true });

      cart.items = [];
      await cart.save({ session });

      createdOrder = order;
    });

    res.status(201).json({ message: 'Order placed successfully.', order: createdOrder });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ message: err.message });
    next(err);
  } finally {
    session.endSession();
  }
});

// GET /api/orders: buyer's order history
router.get('/', async (req, res) => {
  const orders = await Order.find({ buyer: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json(orders);
});

module.exports = router;
