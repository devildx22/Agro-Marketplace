const mongoose = require('mongoose');

// Member-1, Rifat (Shared Auth - User Schema & OTP Reset Fields)
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true, trim: true },
  password: { type: String, required: true },
  resetOtp: { type: String, default: null, select: false },
  resetOtpExpires: { type: Date, default: null, select: false },
  role: { type: String, enum: ['farmer', 'buyer', 'admin'], required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  farmName: { type: String, default: '' },
  farmAddress: { type: String, default: '' },
  retailShopName: { type: String, default: '' },
  retailAddress: { type: String, default: '' },
  district: { type: String, default: '' },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      default: [90.4125, 23.8103]
    }
  }
}, { timestamps: true });

userSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('User', userSchema);
