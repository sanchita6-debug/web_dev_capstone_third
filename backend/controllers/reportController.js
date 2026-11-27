const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Ride = require('../models/Ride');
const User = require('../models/User');
const { asyncHandler } = require('../utils/helpers');

// Driver earnings from completed trips (net of commission) + money still to come from confirmed bookings.
exports.driverEarnings = asyncHandler(async (req, res) => {
  const driver = new mongoose.Types.ObjectId(req.user._id);
  const done = { driver, status: 'completed' };

  const [summary, upcoming, monthly, byRoute] = await Promise.all([
    Booking.aggregate([
      { $match: done },
      { $group: { _id: null, earnings: { $sum: '$driverEarning' }, gross: { $sum: '$totalFare' }, commission: { $sum: '$commission' }, bookings: { $sum: 1 }, seatsSold: { $sum: '$seats' } } },
      { $project: { _id: 0 } },
    ]),
    Booking.aggregate([{ $match: { driver, status: 'accepted' } }, { $group: { _id: null, amount: { $sum: '$totalFare' }, seats: { $sum: '$seats' } } }]),
    Booking.aggregate([
      { $match: done },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$completedAt' } }, earnings: { $sum: '$driverEarning' }, seats: { $sum: '$seats' } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, month: '$_id', earnings: 1, seats: 1 } },
    ]),
    Booking.aggregate([
      { $match: done },
      { $lookup: { from: 'rides', localField: 'ride', foreignField: '_id', as: 'ride' } },
      { $unwind: '$ride' },
      { $group: { _id: { source: '$ride.source', destination: '$ride.destination' }, earnings: { $sum: '$driverEarning' }, seats: { $sum: '$seats' } } },
      { $sort: { earnings: -1 } },
      { $project: { _id: 0, source: '$_id.source', destination: '$_id.destination', earnings: 1, seats: 1 } },
    ]),
  ]);

  res.json({
    summary: summary[0] || { earnings: 0, gross: 0, commission: 0, bookings: 0, seatsSold: 0 },
    upcoming: upcoming[0] ? { amount: upcoming[0].amount, seats: upcoming[0].seats } : { amount: 0, seats: 0 },
    rating: { avg: req.user.ratingAvg, count: req.user.ratingCount },
    monthly, byRoute,
  });
});

exports.popularRoutes = asyncHandler(async (req, res) => {
  const limit = Math.min(20, Number(req.query.limit) || 5);
  const match = { status: { $in: ['accepted', 'completed'] } };
  if (req.user.role === 'driver') match.driver = new mongoose.Types.ObjectId(req.user._id);

  res.json(await Booking.aggregate([
    { $match: match },
    { $lookup: { from: 'rides', localField: 'ride', foreignField: '_id', as: 'ride' } },
    { $unwind: '$ride' },
    {
      $group: {
        _id: { source: { $toLower: '$ride.source' }, destination: { $toLower: '$ride.destination' } },
        label: { $first: { source: '$ride.source', destination: '$ride.destination' } },
        bookings: { $sum: 1 }, seats: { $sum: '$seats' }, revenue: { $sum: '$totalFare' },
      },
    },
    { $sort: { seats: -1, bookings: -1 } },
    { $limit: limit },
    { $project: { _id: 0, source: '$label.source', destination: '$label.destination', bookings: 1, seats: 1, revenue: 1 } },
  ]));
});

exports.adminStats = asyncHandler(async (req, res) => {
  const [users, rides, bookings, revenue] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Ride.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Booking.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: null, gmv: { $sum: '$totalFare' }, commission: { $sum: '$commission' } } }]),
  ]);
  res.json({ users, rides, bookings, revenue: revenue[0] || { gmv: 0, commission: 0 } });
});
