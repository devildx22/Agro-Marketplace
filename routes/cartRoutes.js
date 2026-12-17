const express = require('express');
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Produce = require('../models/Produce');
const { protect, buyerOnly } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect, buyerOnly);

const round2 = (n) => Math.round(n * 100) / 100;

async function buildCartResponse(buyerId) {
  const cart = await Cart.findOne({ buyer: buyerId }).populate('items.produce');
  const items = [];
  let totalAmount = 0;

  for (const item of cart?.items || []) {
    const p = item.produce;
    if (!p) continue;
    const lineTotal = round2(p.pricePerKg * item.quantityKg);
    totalAmount += lineTotal;
    items.push({
      produceId: p._id,
      cropType: p.cropType,
      farmerId: p.farmerId,
      farmerName: p.farmerName,
      district: p.district,
      pricePerKg: p.pricePerKg,
      availableKg: p.quantityKg,
      quantityKg: item.quantityKg,
      lineTotal
    });
  }

  return {
    items,
    itemCount: items.length,
    farmerCount: new Set(items.map((i) => i.farmerId)).size,
    totalAmount: round2(totalAmount)
  };
}

function validQuantity(q) {
  return typeof q === 'number' && Number.isFinite(q) && q > 0;
}

router.get('/', async (req, res) => {
  res.status(200).json(await buildCartResponse(req.user._id));
});

router.post('/items', async (req, res) => {
  const { produceId, quantityKg } = req.body || {};
  if (!mongoose.isValidObjectId(produceId)) {
    return res.status(400).json({ message: 'Invalid produce ID.' });
  }
  if (!validQuantity(quantityKg)) {
    return res.status(400).json({ message: 'quantityKg must be a number greater than 0.' });
  }

  const produce = await Produce.findById(produceId);
  if (!produce) return res.status(404).json({ message: 'Listing not found.' });

  let cart = await Cart.findOne({ buyer: req.user._id });
  if (!cart) cart = new Cart({ buyer: req.user._id, items: [] });

  const existing = cart.items.find((i) => i.produce.toString() === produceId);
  const newQty = (existing?.quantityKg || 0) + quantityKg;

  if (newQty > produce.quantityKg) {
    return res.status(400).json({ message: `Only ${produce.quantityKg} kg available.` });
  }

  if (existing) existing.quantityKg = newQty;
  else cart.items.push({ produce: produce._id, quantityKg });

  await cart.save();
  res.status(200).json(await buildCartResponse(req.user._id));
});

router.put('/items/:produceId', async (req, res) => {
  const { quantityKg } = req.body || {};
  const { produceId } = req.params;
  if (!mongoose.isValidObjectId(produceId)) {
    return res.status(400).json({ message: 'Invalid produce ID.' });
  }
  if (!validQuantity(quantityKg)) {
    return res.status(400).json({ message: 'quantityKg must be a number greater than 0.' });
  }

  const cart = await Cart.findOne({ buyer: req.user._id });
  const item = cart?.items.find((i) => i.produce.toString() === produceId);
  if (!item) return res.status(404).json({ message: 'Item not in cart.' });

  const produce = await Produce.findById(produceId);
  if (!produce) return res.status(404).json({ message: 'Listing no longer exists.' });
  if (quantityKg > produce.quantityKg) {
    return res.status(400).json({ message: `Only ${produce.quantityKg} kg available.` });
  }

  item.quantityKg = quantityKg;
  await cart.save();
  res.status(200).json(await buildCartResponse(req.user._id));
});

router.delete('/items/:produceId', async (req, res) => {
  const { produceId } = req.params;
  if (!mongoose.isValidObjectId(produceId)) {
    return res.status(400).json({ message: 'Invalid produce ID.' });
  }

  const cart = await Cart.findOne({ buyer: req.user._id });
  if (cart) {
    cart.items = cart.items.filter((i) => i.produce.toString() !== produceId);
    await cart.save();
  }
  res.status(200).json(await buildCartResponse(req.user._id));
});

router.delete('/', async (req, res) => {
  await Cart.findOneAndUpdate({ buyer: req.user._id }, { items: [] });
  res.status(200).json(await buildCartResponse(req.user._id));
});

module.exports = router;
