const crypto = require('crypto');
const Ride = require('../models/Ride');
const wallet = require('./wallet');
const { notify } = require('./notify');
const { httpError } = require('../utils/helpers');

const route = (r) => `${r.source} → ${r.destination}`;

// Accept a booking: reserve seats atomically, hold wallet money, issue a boarding OTP.
exports.acceptBooking = async (booking) => {
  const ride = await Ride.findOneAndUpdate(
    { _id: booking.ride, status: 'open', availableSeats: { $gte: booking.seats } },
    { $inc: { availableSeats: -booking.seats } },
    { new: true }
  );
  if (!ride) throw httpError(409, 'Not enough seats left on this ride');

  if (booking.paymentMethod === 'wallet') {
    const ok = await wallet.debit(booking.passenger, booking.totalFare, 'hold', `Held for ${route(ride)}`, booking._id);
    if (!ok) {
      await Ride.updateOne({ _id: ride._id }, { $inc: { availableSeats: booking.seats } });
      throw httpError(402, 'Wallet balance is too low for this booking');
    }
    booking.held = true;
  }
  if (ride.availableSeats === 0) await Ride.updateOne({ _id: ride._id }, { status: 'full' });

  booking.status = 'accepted';
  booking.otp = String(crypto.randomInt(1000, 10000));
  await booking.save();
  notify(booking.passenger, 'Ride confirmed 🎉', `${route(ride)} is confirmed. Share OTP ${booking.otp} with the driver when you board.`, '/my-bookings');
  return booking;
};

// Move a booking to cancelled/rejected: return seats if it held any and refund held wallet money.
exports.releaseBooking = async (booking, status) => {
  if (booking.status === 'accepted') {
    const ride = await Ride.findByIdAndUpdate(booking.ride, { $inc: { availableSeats: booking.seats } }, { new: true });
    if (ride && ride.status === 'full') await Ride.updateOne({ _id: ride._id }, { status: 'open' });
  }
  if (booking.held) {
    await wallet.credit(booking.passenger, booking.totalFare, 'refund', 'Refund for cancelled booking', booking._id);
    booking.held = false;
  }
  booking.status = status;
  booking.otp = undefined;
  await booking.save();
  return booking;
};
