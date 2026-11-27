require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const email = process.env.ADMIN_EMAIL.toLowerCase();
  let u = await User.findOne({ email });
  if (!u) u = new User({ name: process.env.ADMIN_NAME || 'Admin', email });
  u.password = process.env.ADMIN_PASSWORD;
  u.role = 'admin';
  u.isActive = true;
  await u.save();
  console.log('Admin ready:', email);
  await mongoose.disconnect();
})();
