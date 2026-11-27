const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const wallet = require('../services/wallet');
const { notify } = require('../services/notify');
const { releaseBooking } = require('../services/bookingService');
const { asyncHandler, httpError, escapeRegex } = require('../utils/helpers');

const COMMISSION = Number(process.env.COMMISSION_PCT ?? 10);
const validPoint = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng);
const DRIVER_FIELDS = 'name ratingAvg ratingCount phone';

exports.createRide = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!validPoint(b.sourceCoords) || !validPoint(b.destCoords)) throw httpError(400, 'Pick pickup and drop locations from the suggestions');
  if (new Date(b.departureTime) <= new Date()) throw httpError(400, 'Departure time must be in the future');
  if (b.source?.trim().toLowerCase() === b.destination?.trim().toLowerCase()) throw httpError(400, 'Source and destination must differ');
  const prefs = { ...(b.preferences || {}) };
  if (prefs.womenOnly && req.user.gender !== 'female') throw httpError(403, 'Only women drivers can post women-only rides');

  const ride = await Ride.create({
    driver: req.user._id, source: b.source, destination: b.destination,
    sourceCoords: b.sourceCoords, destCoords: b.destCoords, distanceKm: b.distanceKm, durationMin: b.durationMin,
    departureTime: b.departureTime, fare: b.fare, totalSeats: b.totalSeats, availableSeats: b.totalSeats,
    vehicle: b.vehicle, notes: b.notes, instantBook: !!b.instantBook, preferences: prefs,
  });
  res.status(201).json(ride);
});

// Rectangle of ~radius km around a point (good enough for "near this pickup" matching).
const box = (lat, lng, km) => {
  const dLat = km / 111, dLng = km / (111 * Math.cos((lat * Math.PI) / 180));
  return { lat: { $gte: lat - dLat, $lte: lat + dLat }, lng: { $gte: lng - dLng, $lte: lng + dLng } };
};

exports.searchRides = asyncHandler(async (req, res) => {
  const q = req.query;
  const filter = { status: 'open', availableSeats: { $gte: Number(q.seats) || 1 } };
  const radius = Number(q.radius) || 15;
  const and = [];

  const place = (text, lat, lng, field) => {
    if (lat && lng) {
      const b = box(Number(lat), Number(lng), radius);
      and.push({ [`${field}Coords.lat`]: b.lat, [`${field}Coords.lng`]: b.lng });
    } else if (text) filter[field === 'source' ? 'source' : 'destination'] = new RegExp(escapeRegex(text.trim()), 'i');
  };
  place(q.source, q.srcLat, q.srcLng, 'source');
  place(q.destination, q.dstLat, q.dstLng, 'dest');
  if (and.length) filter.$and = and;

  const now = new Date();
  if (q.date) {
    const start = new Date(`${q.date}T00:00:00.000`), end = new Date(`${q.date}T23:59:59.999`);
    filter.departureTime = { $gte: start > now ? start : now, $lte: end };
  } else filter.departureTime = { $gte: now };

  if (q.minFare || q.maxFare) {
    filter.fare = {};
    if (q.minFare) filter.fare.$gte = Number(q.minFare);
    if (q.maxFare) filter.fare.$lte = Number(q.maxFare);
  }
  for (const k of ['womenOnly', 'ac', 'music', 'pets', 'luggage']) if (q[k] === 'true') filter[`preferences.${k}`] = true;
  if (q.instantBook === 'true') filter.instantBook = true;

  const sortMap = { time: { departureTime: 1 }, fareAsc: { fare: 1 }, fareDesc: { fare: -1 }, seats: { availableSeats: -1 } };
  const page = Math.max(1, Number(q.page) || 1), limit = Math.min(50, Math.max(1, Number(q.limit) || 8));

  const [rides, total] = await Promise.all([
    Ride.find(filter).select('-shareToken').sort(sortMap[q.sort] || sortMap.time).skip((page - 1) * limit).limit(limit).populate('driver', DRIVER_FIELDS.replace(' phone', '')),
    Ride.countDocuments(filter),
  ]);
  res.json({ rides, page, pages: Math.ceil(total / limit), total });
});

exports.getRide = asyncHandler(async (req, res) => {
  const ride = await Ride.findById(req.params.id).select('-shareToken').populate('driver', 'name ratingAvg ratingCount');
  if (!ride) throw httpError(404, 'Ride not found');
  res.json(ride);
});

exports.myRides = asyncHandler(async (req, res) => {
  res.json(await Ride.find({ driver: req.user._id }).sort({ departureTime: -1 }));
});

const ownedRide = async (req) => {
  const ride = await Ride.findById(req.params.id);
  if (!ride) throw httpError(404, 'Ride not found');
  if (String(ride.driver) !== String(req.user._id)) throw httpError(403, 'Not your ride');
  return ride;
};

exports.updateRide = asyncHandler(async (req, res) => {
  const ride = await ownedRide(req);
  if (!['open', 'full'].includes(ride.status)) throw httpError(400, `A ${ride.status} ride cannot be edited`);
  const { departureTime, fare, notes, vehicle, totalSeats } = req.body;
  if (departureTime) ride.departureTime = departureTime;
  if (fare !== undefined) ride.fare = fare;
  if (notes !== undefined) ride.notes = notes;
  if (vehicle !== undefined) ride.vehicle = vehicle;
  if (totalSeats !== undefined) {
    const booked = ride.totalSeats - ride.availableSeats;
    if (totalSeats < booked) throw httpError(400, `${booked} seats are already booked`);
    ride.availableSeats = totalSeats - booked;
    ride.totalSeats = totalSeats;
  }
  ride.status = ride.availableSeats === 0 ? 'full' : 'open';
  await ride.save();
  res.json(ride);
});

exports.cancelRide = asyncHandler(async (req, res) => {
  const ride = await Ride.findById(req.params.id);
  if (!ride) throw httpError(404, 'Ride not found');
  if (req.user.role !== 'admin' && String(ride.driver) !== String(req.user._id)) throw httpError(403, 'Not your ride');
  if (['started', 'completed', 'cancelled'].includes(ride.status)) throw httpError(400, `A ${ride.status} ride cannot be cancelled`);
  const active = await Booking.find({ ride: ride._id, status: { $in: ['pending', 'accepted'] } });
  for (const b of active) {
    await releaseBooking(b, 'cancelled');
    notify(b.passenger, 'Ride cancelled', `${ride.source} → ${ride.destination} was cancelled by the driver. Any wallet payment is refunded.`, '/my-bookings');
  }
  ride.status = 'cancelled';
  await ride.save();
  res.json({ message: 'Ride cancelled', ride });
});

// Driver starts the trip: pending requests are declined, accepted passengers are told.
exports.startRide = asyncHandler(async (req, res) => {
  const ride = await ownedRide(req);
  if (!['open', 'full'].includes(ride.status)) throw httpError(400, `Cannot start a ${ride.status} ride`);
  const pending = await Booking.find({ ride: ride._id, status: 'pending' });
  for (const b of pending) {
    await releaseBooking(b, 'rejected');
    notify(b.passenger, 'Request declined', 'The ride started before your request was answered.', '/my-bookings');
  }
  const accepted = await Booking.find({ ride: ride._id, status: 'accepted' });
  accepted.forEach((b) => notify(b.passenger, 'Your ride has started 🚗', 'Track the driver live.', `/track/${ride._id}`));
  ride.status = 'started';
  ride.startedAt = new Date();
  ride.currentLocation = { ...ride.sourceCoords?.toObject?.() ?? ride.sourceCoords, updatedAt: new Date() };
  await ride.save();
  res.json(ride);
});

// Settle the trip: boarded passengers complete (driver paid minus commission); no-shows are cancelled/refunded.
exports.completeRide = asyncHandler(async (req, res) => {
  const ride = await ownedRide(req);
  if (ride.status !== 'started') throw httpError(400, 'Only a started ride can be completed');
  const accepted = await Booking.find({ ride: ride._id, status: 'accepted' });
  for (const b of accepted) {
    if (!b.boarded) {
      await releaseBooking(b, 'cancelled');
      notify(b.passenger, 'Marked as no-show', 'You did not board, so the booking was cancelled.', '/my-bookings');
      continue;
    }
    b.commission = Math.round((b.totalFare * COMMISSION) / 100);
    b.driverEarning = b.totalFare - b.commission;
    b.status = 'completed';
    b.completedAt = new Date();
    if (b.held) await wallet.credit(ride.driver, b.driverEarning, 'earning', `Fare for ${ride.source} → ${ride.destination}`, b._id);
    await b.save();
    notify(b.passenger, 'You have arrived ✅', 'How was your ride? Rate your driver.', '/my-bookings');
  }
  ride.status = 'completed';
  ride.completedAt = new Date();
  await ride.save();
  res.json(ride);
});

exports.updateLocation = asyncHandler(async (req, res) => {
  const ride = await ownedRide(req);
  if (ride.status !== 'started') throw httpError(400, 'Ride is not in progress');
  const { lat, lng } = req.body;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw httpError(400, 'lat and lng must be numbers');
  ride.currentLocation = { lat, lng, updatedAt: new Date() };
  await ride.save();
  res.json({ ok: true });
});

const trackPayload = (ride, withToken) => ({
  _id: ride._id, source: ride.source, destination: ride.destination, sourceCoords: ride.sourceCoords, destCoords: ride.destCoords,
  distanceKm: ride.distanceKm, durationMin: ride.durationMin, departureTime: ride.departureTime, status: ride.status,
  currentLocation: ride.currentLocation, vehicle: ride.vehicle, driver: { name: ride.driver?.name, ratingAvg: ride.driver?.ratingAvg },
  ...(withToken && { shareToken: ride.shareToken, isDriver: true }),
});

// Authorised live tracking: the driver, an admin, or a passenger with an active/completed booking.
exports.track = asyncHandler(async (req, res) => {
  const ride = await Ride.findById(req.params.id).populate('driver', 'name ratingAvg');
  if (!ride) throw httpError(404, 'Ride not found');
  const isDriver = String(ride.driver._id) === String(req.user._id);
  let allowed = isDriver || req.user.role === 'admin';
  if (!allowed) allowed = !!(await Booking.exists({ ride: ride._id, passenger: req.user._id, status: { $in: ['accepted', 'completed'] } }));
  if (!allowed) throw httpError(403, 'You can track rides you have booked');
  const data = trackPayload(ride, true);
  if (!isDriver) data.isDriver = false;
  res.json(data);
});

// Public, read-only trip sharing link (no phone numbers, no ids beyond the token).
exports.publicTrack = asyncHandler(async (req, res) => {
  const ride = await Ride.findOne({ shareToken: req.params.token }).populate('driver', 'name ratingAvg');
  if (!ride) throw httpError(404, 'Trip link not found');
  const d = trackPayload(ride, false);
  delete d._id;
  res.json(d);
});
