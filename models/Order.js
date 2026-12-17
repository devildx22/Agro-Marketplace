const mongoose = require('mongoose');

// Unified Order model: main branch delivery fields + Member 2 (Daud)
// Module 1/2 bulk-order approval fields.
const orderSchema = new mongoose.Schema({
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Produce', required: true },
  produceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Produce' },
  cropType: { type: String, required: true },
  quantityKg: { type: Number, required: true, min: [0.01, 'Quantity must be greater than 0'] },
  pricePerKg: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  farmerId: { type: String, required: true },
  farmerName: { type: String, required: true },
  farmDistrict: { type: String, default: '' },
  farmCoordinates: { type: [Number], default: [] },
  buyerId: { type: String, required: true },
  buyerName: { type: String, required: true },
  buyerShopName: { type: String, default: '' },
  buyerAddress: { type: String, default: '' },
  buyerCoordinates: { type: [Number], default: [] },
  distanceKm: { type: Number, default: 0 },
  // Module 1/2 (Daud): farmer approval status
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected', 'Canceled'],
    default: 'Pending'
  },
  // Main branch: delivery tracking status
  deliveryStatus: {
    type: String,
    enum: ['Pending', 'Processing', 'Dispatched', 'Delivered'],
    default: 'Pending'
  }
}, { timestamps: true });

orderSchema.index({ buyerId: 1, createdAt: -1 });
orderSchema.index({ farmerId: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
