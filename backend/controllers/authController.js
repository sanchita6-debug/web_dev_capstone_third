const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { asyncHandler, httpError } = require('../utils/helpers');

const sign = (u) => jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const payload = (u) => ({
  id: u._id, name: u.name, email: u.email, role: u.role, phone: u.phone, gender: u.gender,
  wallet: u.wallet, ratingAvg: u.ratingAvg, ratingCount: u.ratingCount,
});

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role, gender } = req.body;
  if (!name || !email || !password) throw httpError(400, 'Name, email and password are required');
  const user = await User.create({
    name, email, password, phone,
    gender: ['male', 'female', 'other'].includes(gender) ? gender : 'other',
    role: role === 'driver' ? 'driver' : 'passenger', // admins are seeded, never self-registered
  });
  res.status(201).json({ token: sign(user), user: payload(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw httpError(400, 'Email and password are required');
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw httpError(401, 'Incorrect email or password');
  if (!user.isActive) throw httpError(403, 'This account has been deactivated');
  res.json({ token: sign(user), user: payload(user) });
});

exports.me = asyncHandler(async (req, res) => res.json({ user: payload(req.user) }));
