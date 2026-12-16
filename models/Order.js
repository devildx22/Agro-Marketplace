const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Produce', required: true },
  cropType: { type: String, required: true },
  quantityKg: { type: Number, required: true },
  pricePerKg: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  farmerId: { type: String, required: true },
  farmerName: { type: String, required: true },
  farmDistrict: { type: String, default: '' },
  farmCoordinates: { type: [Number], required: true },
  buyerId: { type: String, required: true },
  buyerName: { type: String, required: true },
  buyerShopName: { type: String, default: '' },
  buyerAddress: { type: String, default: '' },
  buyerCoordinates: { type: [Number], required: true },
  distanceKm: { type: Number, default: 0 },
  deliveryStatus: {
    type: String,
    enum: ['Pending', 'Processing', 'Dispatched', 'Delivered'],
    default: 'Pending'
  }
}, { timestamps: true });

orderSchema.index({ buyerId: 1, createdAt: -1 });
orderSchema.index({ farmerId: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
