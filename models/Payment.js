const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  tranId: { type: String, required: true, unique: true },
  purpose: { type: String, enum: ['order', 'subscription'], required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'CartOrder' },
  plan: { type: String, enum: ['monthly', 'yearly'] },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'BDT' },
  gateway: { type: String, default: 'mock' },
  status: { type: String, enum: ['pending', 'review', 'paid', 'failed', 'cancelled'], default: 'pending' },
  valId: { type: String, default: '' },
  platformFee: { type: Number, default: 0 },
  farmerPayout: { type: Number, default: 0 },
  paidAt: { type: Date },
  // manual payment fields
  manualMethod: { type: String, enum: ['bkash', 'nagad', 'bank'] },
  senderNumber: { type: String },
  manualTrxId: { type: String },
  reviewNote: { type: String, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// A transaction ID can be submitted only once
paymentSchema.index(
  { manualTrxId: 1 },
  { unique: true, partialFilterExpression: { manualTrxId: { $type: 'string' } } }
);

module.exports = mongoose.model('Payment', paymentSchema);
