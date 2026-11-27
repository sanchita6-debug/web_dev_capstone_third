const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const { acceptBooking, releaseBooking } = require('../services/bookingService');
const { notify } = require('../services/notify');
const { asyncHandler, httpError } = require('../utils/helpers');

const routeOf = (r) => `${r.source} → ${r.destination}`;

exports.createBooking = asyncHandler(async (req, res) => {
  const { rideId, paymentMethod = 'cash' } = req.body;
  const seats = Number(req.body.seats) || 1;
  const ride = await Ride.findById(rideId);
  if (!ride || !['open', 'full'].includes(ride.status)) throw httpError(404, 'Ride not available');
  if (ride.departureTime <= new Date(Date.now() - 30 * 60 * 1000)) throw httpError(400, 'This ride has already departed');
  if (String(ride.driver) === String(req.user._id)) throw httpError(400, 'You cannot book your own ride');
  if (ride.preferences?.womenOnly && req.user.gender !== 'female') throw httpError(403, 'This is a women-only ride');
  if (!['cash', 'wallet'].includes(paymentMethod)) throw httpError(400, 'Invalid payment method');
  if (seats < 1 || seats > ride.availableSeats) throw httpError(400, `Only ${ride.availableSeats} seat(s) available`);
  if (await Booking.exists({ ride: ride._id, passenger: req.user._id, status: { $in: ['pending', 'accepted'] } }))
    throw httpError(409, 'You already have an active booking on this ride');

  const totalFare = seats * ride.fare;
  if (paymentMethod === 'wallet' && req.user.wallet < totalFare) throw httpError(402, `Wallet has ₹${req.user.wallet}; this ride needs ₹${totalFare}. Add money first.`);

  const booking = new Booking({ ride: ride._id, passenger: req.user._id, driver: ride.driver, seats, totalFare, paymentMethod });
  if (ride.instantBook) {
    await acceptBooking(booking); // seats reserved, wallet held, OTP issued
    notify(ride.driver, 'New passenger booked', `${req.user.name} booked ${seats} seat(s) on ${routeOf(ride)}.`, '/requests');
  } else {
    await booking.save();
    notify(ride.driver, 'New ride request', `${req.user.name} wants ${seats} seat(s) on ${routeOf(ride)}.`, '/requests');
  }
  res.status(201).json(booking);
});

exports.myBookings = asyncHandler(async (req, res) => {
  res.json(
    await Booking.find({ passenger: req.user._id }).sort({ createdAt: -1 })
      .populate({ path: 'ride', select: '-shareToken', populate: { path: 'driver', select: 'name phone ratingAvg ratingCount' } })
  );
});

exports.driverRequests = asyncHandler(async (req, res) => {
  const filter = { driver: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  res.json(await Booking.find(filter).select('-otp').sort({ createdAt: -1 }).populate('ride', '-shareToken').populate('passenger', 'name phone ratingAvg'));
});

exports.respond = asyncHandler(async (req, res) => {
  const { action } = req.body;
  if (!['accept', 'reject'].includes(action)) throw httpError(400, "Action must be 'accept' or 'reject'");
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw httpError(404, 'Booking not found');
  if (String(booking.driver) !== String(req.user._id)) throw httpError(403, 'Not your ride');
  if (booking.status !== 'pending') throw httpError(400, `Booking is already ${booking.status}`);

  if (action === 'reject') {
    await releaseBooking(booking, 'rejected');
    notify(booking.passenger, 'Request declined', 'The driver could not take your request. Try another ride.', '/');
  } else await acceptBooking(booking);
  booking.otp = undefined;
  res.json(booking);
});

exports.cancel = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw httpError(404, 'Booking not found');
  if (String(booking.passenger) !== String(req.user._id)) throw httpError(403, 'Not your booking');
  if (!['pending', 'accepted'].includes(booking.status)) throw httpError(400, `Booking is already ${booking.status}`);
  const ride = await Ride.findById(booking.ride);
  if (ride?.status === 'started') throw httpError(400, 'The ride is already in progress');
  await releaseBooking(booking, 'cancelled');
  notify(booking.driver, 'Booking cancelled', `${req.user.name} cancelled ${booking.seats} seat(s) on ${ride ? routeOf(ride) : 'your ride'}.`, '/requests');
  res.json(booking);
});

// Driver confirms the passenger by their 4-digit OTP when they board.
exports.verifyOtp = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw httpError(404, 'Booking not found');
  if (String(booking.driver) !== String(req.user._id)) throw httpError(403, 'Not your ride');
  if (booking.status !== 'accepted') throw httpError(400, 'Only confirmed bookings can board');
  if (booking.boarded) return res.json({ boarded: true });
  if (String(req.body.otp) !== booking.otp) throw httpError(400, 'Wrong OTP. Ask the passenger to check their booking.');
  booking.boarded = true;
  await booking.save();
  notify(booking.passenger, 'You are on board', 'Enjoy the ride!', `/track/${booking.ride}`);
  res.json({ boarded: true });
});
