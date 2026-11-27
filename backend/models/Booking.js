const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    ride: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true, index: true },
    passenger: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    seats: { type: Number, required: true, min: 1 },
    totalFare: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['cash', 'wallet'], default: 'cash' },
    held: { type: Boolean, default: false },          // wallet money held until ride completes
    otp: { type: String },                            // shown to passenger, verified by driver on boarding
    boarded: { type: Boolean, default: false },
    commission: { type: Number, default: 0 },
    driverEarning: { type: Number, default: 0 },
    completedAt: Date,
    rated: { type: Boolean, default: false },
    status: { type: String, enum: ['pending', 'accepted', 'rejected', 'cancelled', 'completed'], default: 'pending' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
