const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');
const CartOrder = require('../models/CartOrder');
const Payment = require('../models/Payment');
const Transaction = require('../models/Transaction');
const { protect, buyerOnly, farmerOnly } = require('../middleware/authMiddleware');
const { MODE, FRONTEND_URL, createGatewaySession, validateTransaction } = require('../utils/sslcommerz');
const { PLANS, activateSubscription } = require('../utils/subscription');

const { verifyOtpToken } = require('./otpRoutes');

// A payment can only start after the phone number was verified by OTP
function requireOtp(req, res, next) {
  const { phone, otpToken } = req.body || {};
  if (!verifyOtpToken(otpToken, phone, 'checkout')) {
    return res.status(403).json({
      message: 'Verify your phone number with an OTP before paying.',
      code: 'OTP_REQUIRED'
    });
  }
  return next();
}

const router = express.Router();
router.use(express.urlencoded({ extended: true })); // gateway callbacks are form posts

const round2 = (n) => Math.round(n * 100) / 100;
const newTranId = (prefix) => `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

function customerOf(user) {
  return {
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.retailAddress || user.farmAddress,
    city: user.district
  };
}

async function openSession(res, payment, user, productName) {
  try {
    const gatewayUrl = await createGatewaySession({
      tranId: payment.tranId,
      amount: payment.amount,
      productName,
      customer: customerOf(user)
    });
    return res.status(200).json({ gatewayUrl, tranId: payment.tranId, mode: MODE });
  } catch (error) {
    payment.status = 'failed';
    await payment.save();
    return res.status(502).json({ message: error.message });
  }
}

// ---------- Buyer: pay for a cart order ----------

router.get('/orders', protect, buyerOnly, async (req, res) => {
  const orders = await CartOrder.find({ buyer: req.user._id }).sort({ createdAt: -1 }).lean();
  const paid = await Payment.find({
    order: { $in: orders.map((o) => o._id) },
    status: 'paid'
  }).lean();
  const paidByOrder = new Map(paid.map((p) => [String(p.order), p]));

  res.status(200).json(orders.map((o) => {
    const payment = paidByOrder.get(String(o._id));
    return {
      _id: o._id,
      createdAt: o.createdAt,
      totalAmount: o.totalAmount,
      items: o.items.map(({ cropType, quantityKg, lineTotal, farmerName }) => ({
        cropType, quantityKg, lineTotal, farmerName
      })),
      paid: Boolean(payment),
      payment: payment
        ? { tranId: payment.tranId, platformFee: payment.platformFee, farmerPayout: payment.farmerPayout, paidAt: payment.paidAt }
        : null
    };
  }));
});

router.post('/order/:orderId/init', protect, buyerOnly, requireOtp, async (req, res) => {
  const { orderId } = req.params;
  if (!mongoose.isValidObjectId(orderId)) {
    return res.status(400).json({ message: 'Invalid order ID.' });
  }
  const order = await CartOrder.findOne({ _id: orderId, buyer: req.user._id });
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (await Payment.exists({ order: order._id, status: 'paid' })) {
    return res.status(409).json({ message: 'This order is already paid.' });
  }

  const payment = await Payment.create({
    tranId: newTranId('ORD'),
    purpose: 'order',
    user: req.user._id,
    order: order._id,
    amount: order.totalAmount,
    gateway: MODE
  });
  return openSession(res, payment, req.user, 'Agro Marketplace order');
});

// ---------- Farmer: buy a subscription ----------

router.post('/subscription/init', protect, farmerOnly, requireOtp, async (req, res) => {
  const { plan } = req.body || {};
  if (!PLANS[plan]) {
    return res.status(400).json({ message: 'Plan must be monthly or yearly.' });
  }

  const payment = await Payment.create({
    tranId: newTranId('SUB'),
    purpose: 'subscription',
    user: req.user._id,
    plan,
    amount: PLANS[plan].price,
    gateway: MODE
  });
  return openSession(res, payment, req.user, `Premium ${PLANS[plan].label} subscription`);
});

router.get('/history', protect, async (req, res) => {
  const payments = await Payment.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json(payments);
});

// ---------- Gateway callbacks (public: the browser is redirected here) ----------

function redirectToResult(res, status, payment) {
  const params = new URLSearchParams({
    status,
    tranId: payment?.tranId || '',
    purpose: payment?.purpose || ''
  });
  return res.redirect(303, `${FRONTEND_URL}/payment/result?${params}`);
}

// Splits the money: the platform fee is deducted automatically
async function settle(payment) {
  if (payment.purpose === 'subscription') {
    await activateSubscription(payment.user, payment.plan);
    payment.platformFee = payment.amount;
    payment.farmerPayout = 0;
  } else {
    const rows = await Transaction.find({ order: payment.order });
    payment.platformFee = round2(rows.reduce((sum, r) => sum + r.commissionAmount, 0));
    payment.farmerPayout = round2(rows.reduce((sum, r) => sum + r.netAmount, 0));
  }
  await payment.save();
}

router.post('/success', async (req, res) => {
  const { tran_id: tranId, val_id: valId } = req.body || {};
  const payment = typeof tranId === 'string' ? await Payment.findOne({ tranId }) : null;
  if (!payment) return redirectToResult(res, 'failed', null);
  if (payment.status === 'paid') return redirectToResult(res, 'success', payment);
  if (payment.status !== 'pending') return redirectToResult(res, 'failed', payment);

  const valid = typeof valId === 'string' && await validateTransaction(valId, payment);
  if (!valid) {
    await Payment.updateOne({ _id: payment._id, status: 'pending' }, { status: 'failed' });
    return redirectToResult(res, 'failed', payment);
  }

  // Only one request can move pending -> paid, so a refresh cannot double-activate
  const claimed = await Payment.findOneAndUpdate(
    { _id: payment._id, status: 'pending' },
    { status: 'paid', valId, paidAt: new Date() },
    { returnDocument: 'after' }
  );
  if (claimed) await settle(claimed);
  return redirectToResult(res, 'success', payment);
});

async function closePayment(req, res, status) {
  const tranId = req.body?.tran_id;
  if (typeof tranId !== 'string') return redirectToResult(res, status, null);
  await Payment.updateOne({ tranId, status: 'pending' }, { status });
  return redirectToResult(res, status, await Payment.findOne({ tranId }));
}
router.post('/fail', (req, res) => closePayment(req, res, 'failed'));
router.post('/cancel', (req, res) => closePayment(req, res, 'cancelled'));

// ---------- Simulated gateway page (only when no SSLCommerz keys are set) ----------

router.get('/mock-gateway/:tranId', async (req, res) => {
  if (MODE !== 'mock') return res.status(404).send('Not found.');
  const payment = await Payment.findOne({ tranId: req.params.tranId, status: 'pending' });
  if (!payment) return res.status(404).send('Payment session not found.');

  res.type('html').send(`<!doctype html><html><head><meta charset="utf-8"><title>Sandbox Payment</title>
<style>body{font-family:system-ui,sans-serif;background:#ecfdf5;display:grid;place-items:center;min-height:100vh;margin:0}
.c{background:#fff;padding:32px;border-radius:16px;box-shadow:0 2px 12px #0002;max-width:360px;width:100%}
h1{font-size:20px;margin:0 0 4px;color:#166534}p{color:#475569;margin:4px 0;font-size:14px}
.a{font-size:32px;font-weight:700;margin:16px 0}
button{width:100%;padding:12px;margin-top:8px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;font-weight:600;cursor:pointer}
button.p{background:#047857;color:#fff;border:0}</style></head><body>
<form class="c" method="post">
<h1>Sandbox Payment Gateway</h1><p>Simulated gateway. No real money is used.</p>
<p>Transaction: ${payment.tranId}</p><div class="a">BDT ${payment.amount.toFixed(2)}</div>
<input type="hidden" name="tran_id" value="${payment.tranId}">
<input type="hidden" name="val_id" value="MOCK-${payment.tranId}">
<button class="p" formaction="/api/payments/success">Pay now</button>
<button formaction="/api/payments/fail">Simulate failure</button>
<button formaction="/api/payments/cancel">Cancel</button>
</form></body></html>`);
});

module.exports = router;

module.exports.settle = settle;
