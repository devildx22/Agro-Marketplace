const mongoose = require('mongoose');

// Member-1, Rifat (Module 1 & 2 - Produce Schema & 2dsphere GeoJSON Index)
const produceSchema = new mongoose.Schema({
  farmerId: { type: String, required: true },
  farmerName: { type: String, required: true },
  cropType: { type: String, required: true },
  quantityKg: { type: Number, required: true, min: 0 },
  pricePerKg: { type: Number, required: true, min: 0 },
  district: { type: String, required: true },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
      validate: {
        validator: (coordinates) => coordinates.length === 2
          && coordinates.every(Number.isFinite)
          && coordinates[0] >= -180
          && coordinates[0] <= 180
          && coordinates[1] >= -90
          && coordinates[1] <= 90,
        message: 'Location coordinates must be [longitude, latitude] within valid geographic ranges.'
      }
    }
  }
}, { timestamps: true });

produceSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Produce', produceSchema);