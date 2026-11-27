const User = require('../models/User');
const Ride = require('../models/Ride');
const { asyncHandler, httpError } = require('../utils/helpers');

exports.listUsers = asyncHandler(async (req, res) => {
  res.json(await User.find(req.query.role ? { role: req.query.role } : {}).sort({ createdAt: -1 }));
});

exports.toggleActive = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found');
  if (user.role === 'admin') throw httpError(400, 'Admin accounts cannot be deactivated');
  user.isActive = !user.isActive;
  await user.save();
  res.json(user);
});

exports.listRides = asyncHandler(async (req, res) => {
  res.json(await Ride.find().select('-shareToken').sort({ createdAt: -1 }).limit(50).populate('driver', 'name'));
});
