const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  farmerId: { type: String, required: true, index: true }, // matches Produce.farmerId (String)
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  buyerName: { type: String, required: true },
  items: [{
    cropType: String,
    quantityKg: Number,
    pricePerKg: Number,
    lineTotal: Number
  }],
  grossAmount: { type: Number, required: true },
  commissionRate: { type: Number, required: true },
  commissionAmount: { type: Number, required: true },
  netAmount: { type: Number, required: true },
  payoutStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' }
}, { timestamps: true });

module.exports = mongoose.model('Transaction', transactionSchema);
