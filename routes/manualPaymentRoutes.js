const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');
const CartOrder = require('../models/CartOrder');
const Payment = require('../models/Payment');
const { protect, buyerOnly, farmerOnly, adminOnly } = require('../middleware/authMiddleware');
const { PLANS } = require('../utils/subscription');
const { settle } = require('./paymentRoutes');

const router = express.Router();
router.use(protect);

const METHODS = ['bkash', 'nagad', 'bank'];
const newTranId = () => `MAN-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

function readProof(body) {
  const method = body?.method;
  const trxId = String(body?.trxId || '').trim().toUpperCase();
  const senderNumber = String(body?.senderNumber || '').trim();

  if (!METHODS.includes(method)) return { error: 'Choose bKash, Nagad or bank.' };
  if (!/^[A-Z0-9]{6,20}$/.test(trxId)) return { error: 'Enter the transaction ID exactly as shown in your receipt.' };

  const phoneOk = /^(\+?88)?01[3-9]\d{8}$/.test(senderNumber.replace(/\s/g, ''));
  const accountOk = /^[A-Za-z0-9\- ]{4,30}$/.test(senderNumber);
  if ((method === 'bank' ? !accountOk : !phoneOk)) {
    return { error: method === 'bank' ? 'Enter your account number or reference.' : 'Enter the mobile number you paid from.' };
  }
  return { method, trxId, senderNumber };
}

async function savePayment(res, data) {
  try {
    await Payment.create(data);
    return res.status(201).json({
      message: 'Submitted. An admin will verify your payment shortly.',
      tranId: data.tranId
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'This transaction ID was already submitted.' });
    }
    throw error;
  }
}

// GET /api/manual-payments/instructions
router.get('/instructions', (req, res) => {
  res.status(200).json({
    bkash: process.env.MANUAL_BKASH_NUMBER || null,
    nagad: process.env.MANUAL_NAGAD_NUMBER || null,
    bank: process.env.MANUAL_BANK_DETAILS || null
  });
});

// Buyer: submit proof for a cart order
router.post('/order/:orderId', buyerOnly, async (req, res) => {
  const proof = readProof(req.body);
  if (proof.error) return res.status(400).json({ message: proof.error });
  if (!mongoose.isValidObjectId(req.params.orderId)) {
    return res.status(400).json({ message: 'Invalid order ID.' });
  }

  const order = await CartOrder.findOne({ _id: req.params.orderId, buyer: req.user._id });
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (await Payment.exists({ order: order._id, status: { $in: ['paid', 'review'] } })) {
    return res.status(409).json({ message: 'This order is already paid or waiting for review.' });
  }

  return savePayment(res, {
    tranId: newTranId(),
    purpose: 'order',
    user: req.user._id,
    order: order._id,
    amount: order.totalAmount,
    gateway: 'manual',
    status: 'review',
    manualMethod: proof.method,
    senderNumber: proof.senderNumber,
    manualTrxId: proof.trxId
  });
});

// Farmer: submit proof for a subscription
router.post('/subscription', farmerOnly, async (req, res) => {
  const { plan } = req.body || {};
  if (!PLANS[plan]) return res.status(400).json({ message: 'Plan must be monthly or yearly.' });
  const proof = readProof(req.body);
  if (proof.error) return res.status(400).json({ message: proof.error });

  if (await Payment.exists({ user: req.user._id, purpose: 'subscription', status: 'review' })) {
    return res.status(409).json({ message: 'You already have a subscription payment waiting for review.' });
  }

  return savePayment(res, {
    tranId: newTranId(),
    purpose: 'subscription',
    user: req.user._id,
    plan,
    amount: PLANS[plan].price,
    gateway: 'manual',
    status: 'review',
    manualMethod: proof.method,
    senderNumber: proof.senderNumber,
    manualTrxId: proof.trxId
  });
});

// Admin: list payments waiting for review
router.get('/pending', adminOnly, async (req, res) => {
  const payments = await Payment.find({ gateway: 'manual', status: 'review' })
    .populate('user', 'name email phone role')
    .sort({ createdAt: 1 });
  res.status(200).json(payments);
});

// Admin: approve (same settlement as the gateway)
router.post('/:id/approve', adminOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid ID.' });
  const claimed = await Payment.findOneAndUpdate(
    { _id: req.params.id, status: 'review' },
    { status: 'paid', paidAt: new Date(), reviewedBy: req.user._id },
    { returnDocument: 'after' }
  );
  if (!claimed) return res.status(409).json({ message: 'This payment is no longer waiting for review.' });
  await settle(claimed);
  res.status(200).json({ message: 'Payment approved.' });
});

// Admin: reject
router.post('/:id/reject', adminOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid ID.' });
  const note = String(req.body?.note || '').slice(0, 200);
  const updated = await Payment.findOneAndUpdate(
    { _id: req.params.id, status: 'review' },
    { status: 'failed', reviewNote: note, reviewedBy: req.user._id },
    { returnDocument: 'after' }
  );
  if (!updated) return res.status(409).json({ message: 'This payment is no longer waiting for review.' });
  res.status(200).json({ message: 'Payment rejected.' });
});

module.exports = router;
