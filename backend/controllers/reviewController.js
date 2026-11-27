const Booking = require('../models/Booking');
const Review = require('../models/Review');
const User = require('../models/User');
const { notify } = require('../services/notify');
const { asyncHandler, httpError } = require('../utils/helpers');

exports.createReview = asyncHandler(async (req, res) => {
  const { bookingId, comment } = req.body;
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw httpError(400, 'Rating must be 1 to 5');
  const booking = await Booking.findById(bookingId);
  if (!booking || String(booking.passenger) !== String(req.user._id)) throw httpError(404, 'Booking not found');
  if (booking.status !== 'completed') throw httpError(400, 'You can rate a ride after it is completed');
  if (booking.rated) throw httpError(409, 'You already rated this ride');

  await Review.create({ booking: booking._id, ride: booking.ride, reviewer: req.user._id, driver: booking.driver, rating, comment });
  const d = await User.findById(booking.driver);
  d.ratingAvg = Math.round(((d.ratingAvg * d.ratingCount + rating) / (d.ratingCount + 1)) * 100) / 100;
  d.ratingCount += 1;
  await d.save();
  booking.rated = true;
  await booking.save();
  notify(d._id, `New ${rating}★ rating`, comment || 'A passenger rated your ride.', '/earnings');
  res.status(201).json({ ratingAvg: d.ratingAvg, ratingCount: d.ratingCount });
});

exports.driverReviews = asyncHandler(async (req, res) => {
  res.json(await Review.find({ driver: req.params.id }).sort({ createdAt: -1 }).limit(10).populate('reviewer', 'name'));
});
