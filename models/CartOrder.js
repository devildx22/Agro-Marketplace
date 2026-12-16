const mongoose = require('mongoose');

const cartOrderSchema = new mongoose.Schema({
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    produce: { type: mongoose.Schema.Types.ObjectId, ref: 'Produce' },
    farmerId: { type: String, required: true },
    farmerName: { type: String, required: true },
    cropType: { type: String, required: true },
    pricePerKg: { type: Number, required: true },
    quantityKg: { type: Number, required: true },
    lineTotal: { type: Number, required: true }
  }],
  totalAmount: { type: Number, required: true },
  status: { type: String, enum: ['placed', 'completed', 'cancelled'], default: 'placed' }
}, { timestamps: true });

module.exports = mongoose.model('CartOrder', cartOrderSchema);
