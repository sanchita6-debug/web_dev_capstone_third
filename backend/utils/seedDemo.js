// Fills the DB with demo users, rides and a completed trip so every screen has data.
// Login with any demo account below, password: Demo@123
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

const P = {
  Sohna: { lat: 28.2477, lng: 77.0689 }, Gurugram: { lat: 28.4595, lng: 77.0266 }, Delhi: { lat: 28.6315, lng: 77.2167 },
  Noida: { lat: 28.5355, lng: 77.391 }, Faridabad: { lat: 28.4089, lng: 77.3178 }, Manesar: { lat: 28.354, lng: 76.936 },
  Jaipur: { lat: 26.9124, lng: 75.7873 }, Chandigarh: { lat: 30.7333, lng: 76.7794 },
};
const km = (a, b) => {
  const R = 6371, t = (x) => (x * Math.PI) / 180;
  const h = Math.sin(t(b.lat - a.lat) / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(t(b.lng - a.lng) / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(h)) * 1.3;
};
const at = (days, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, m, 0, 0); return d; };

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User, Ride, Booking, Review].map((M) => M.deleteMany({ ...(M === User ? { email: /@demo\.rt$/ } : {}) })));

  const mk = (name, role, gender, extra = {}) => User.create({ name, email: `${name.split(' ')[0].toLowerCase()}@demo.rt`, password: 'Demo@123', role, gender, phone: '98' + Math.floor(10000000 + Math.random() * 89999999), ...extra });
  const [rohit, priya, vikram, aman, sneha] = await Promise.all([
    mk('Rohit Sharma', 'driver', 'male', { ratingAvg: 4.8, ratingCount: 56 }),
    mk('Priya Singh', 'driver', 'female', { ratingAvg: 4.9, ratingCount: 112 }),
    mk('Vikram Yadav', 'driver', 'male', { ratingAvg: 4.5, ratingCount: 23 }),
    mk('Aman Verma', 'passenger', 'male', { wallet: 500 }),
    mk('Sneha Kapoor', 'passenger', 'female', { wallet: 1000 }),
  ]);

  const ride = (driver, from, to, when, fare, seats, opts = {}) => {
    const d = km(P[from], P[to]);
    return Ride.create({
      driver: driver._id, source: from, destination: to, sourceCoords: P[from], destCoords: P[to],
      distanceKm: Math.round(d), durationMin: Math.round((d / 45) * 60), departureTime: when, fare, totalSeats: seats, availableSeats: seats,
      vehicle: opts.vehicle, instantBook: !!opts.instant, preferences: opts.prefs || {}, notes: opts.notes,
    });
  };

  await ride(rohit, 'Sohna', 'Gurugram', at(1, 8, 30), 90, 3, { vehicle: 'White Swift Dzire', instant: true, prefs: { ac: true, music: true } });
  await ride(rohit, 'Sohna', 'Delhi', at(1, 7, 45), 180, 3, { vehicle: 'White Swift Dzire', prefs: { ac: true, luggage: true }, notes: 'Leaving sharp. Pickup near Sohna bus stand.' });
  await ride(priya, 'Gurugram', 'Noida', at(1, 9), 140, 3, { vehicle: 'Honda City', instant: true, prefs: { ac: true, womenOnly: true }, notes: 'Women-only ride 💗' });
  await ride(priya, 'Delhi', 'Gurugram', at(2, 18, 15), 110, 2, { vehicle: 'Honda City', prefs: { ac: true, music: true } });
  await ride(vikram, 'Faridabad', 'Delhi', at(1, 8), 70, 4, { vehicle: 'Maruti Ertiga', instant: true, prefs: { pets: true, luggage: true } });
  await ride(vikram, 'Manesar', 'Gurugram', at(2, 9, 30), 60, 3, { vehicle: 'Maruti Ertiga' });
  await ride(rohit, 'Delhi', 'Jaipur', at(3, 6), 550, 3, { vehicle: 'White Swift Dzire', prefs: { ac: true, music: true, luggage: true }, notes: 'Highway trip, one chai stop.' });
  await ride(priya, 'Delhi', 'Chandigarh', at(4, 6, 30), 600, 2, { vehicle: 'Honda City', prefs: { ac: true } });

  // a completed trip for earnings/popular-route demos
  const done = await ride(rohit, 'Sohna', 'Gurugram', at(-1, 8), 90, 3, { vehicle: 'White Swift Dzire' });
  done.status = 'completed'; done.completedAt = at(-1, 9); done.availableSeats = 0; await done.save();
  for (const [p, seats] of [[aman, 1], [sneha, 2]]) {
    const total = seats * 90, commission = Math.round(total * 0.1);
    const b = await Booking.create({ ride: done._id, passenger: p._id, driver: rohit._id, seats, totalFare: total, status: 'completed', boarded: true, commission, driverEarning: total - commission, completedAt: at(-1, 9), rated: true });
    await Review.create({ booking: b._id, ride: done._id, reviewer: p._id, driver: rohit._id, rating: seats === 1 ? 5 : 4, comment: seats === 1 ? 'Punctual and a smooth drive.' : 'Great company, AC was perfect.' });
  }

  console.log('Demo data ready. Accounts (password Demo@123): rohit@demo.rt, priya@demo.rt (driver) · aman@demo.rt, sneha@demo.rt (passenger)');
  await mongoose.disconnect();
})();
