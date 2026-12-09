const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
  buyerId: { type: String, required: true },
  buyerName: { type: String, default: '' },
  farmerId: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  tags: { type: [String], default: [] },
  comment: { type: String, default: '', maxlength: 500 },
  verifiedPurchase: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Review', reviewSchema);