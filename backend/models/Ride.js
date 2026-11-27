const mongoose = require('mongoose');
const crypto = require('crypto');

const point = { lat: Number, lng: Number, _id: false };

const rideSchema = new mongoose.Schema(
  {
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    source: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    sourceCoords: point,
    destCoords: point,
    distanceKm: Number,
    durationMin: Number,
    departureTime: { type: Date, required: true },
    fare: { type: Number, required: true, min: 0 }, // per seat
    totalSeats: { type: Number, required: true, min: 1, max: 8 },
    availableSeats: { type: Number, required: true, min: 0 },
    vehicle: { type: String, trim: true },
    notes: { type: String, trim: true, maxlength: 300 },
    instantBook: { type: Boolean, default: false }, // bookings auto-accepted (Uber/Rapido style)
    preferences: {
      womenOnly: { type: Boolean, default: false },
      ac: { type: Boolean, default: false },
      music: { type: Boolean, default: false },
      pets: { type: Boolean, default: false },
      luggage: { type: Boolean, default: false },
      _id: false,
    },
    status: { type: String, enum: ['open', 'full', 'started', 'completed', 'cancelled'], default: 'open' },
    startedAt: Date,
    completedAt: Date,
    currentLocation: { lat: Number, lng: Number, updatedAt: Date, _id: false },
    shareToken: { type: String, default: () => crypto.randomBytes(8).toString('hex'), index: true },
  },
  { timestamps: true }
);

rideSchema.index({ status: 1, departureTime: 1 });
rideSchema.index({ 'sourceCoords.lat': 1, 'sourceCoords.lng': 1 });

module.exports = mongoose.model('Ride', rideSchema);
