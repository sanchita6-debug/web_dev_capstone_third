const router = require('express').Router();
const { protect, authorize } = require('../middleware/auth');
const auth = require('../controllers/authController');
const ride = require('../controllers/rideController');
const booking = require('../controllers/bookingController');
const report = require('../controllers/reportController');
const admin = require('../controllers/adminController');
const wallet = require('../controllers/walletController');
const review = require('../controllers/reviewController');
const notif = require('../controllers/notificationController');

// Auth
router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.get('/auth/me', protect, auth.me);

// Rides
router.get('/rides', ride.searchRides);
router.get('/rides/mine', protect, authorize('driver'), ride.myRides);
router.get('/rides/:id', ride.getRide);
router.post('/rides', protect, authorize('driver'), ride.createRide);
router.put('/rides/:id', protect, authorize('driver'), ride.updateRide);
router.delete('/rides/:id', protect, authorize('driver', 'admin'), ride.cancelRide);
router.post('/rides/:id/start', protect, authorize('driver'), ride.startRide);
router.post('/rides/:id/complete', protect, authorize('driver'), ride.completeRide);
router.patch('/rides/:id/location', protect, authorize('driver'), ride.updateLocation);
router.get('/rides/:id/track', protect, ride.track);
router.get('/track/:token', ride.publicTrack); // public shareable trip link

// Bookings
router.post('/bookings', protect, authorize('passenger'), booking.createBooking);
router.get('/bookings/mine', protect, authorize('passenger'), booking.myBookings);
router.get('/bookings/requests', protect, authorize('driver'), booking.driverRequests);
router.patch('/bookings/:id/respond', protect, authorize('driver'), booking.respond);
router.patch('/bookings/:id/cancel', protect, authorize('passenger'), booking.cancel);
router.post('/bookings/:id/verify-otp', protect, authorize('driver'), booking.verifyOtp);

// Wallet, reviews, notifications
router.get('/wallet', protect, wallet.getWallet);
router.post('/wallet/topup', protect, wallet.topup);
router.post('/reviews', protect, authorize('passenger'), review.createReview);
router.get('/reviews/driver/:id', review.driverReviews);
router.get('/notifications', protect, notif.list);
router.patch('/notifications/read', protect, notif.readAll);

// Reports
router.get('/reports/earnings', protect, authorize('driver'), report.driverEarnings);
router.get('/reports/popular-routes', protect, authorize('driver', 'admin'), report.popularRoutes);
router.get('/reports/admin-stats', protect, authorize('admin'), report.adminStats);

// Admin
router.get('/admin/users', protect, authorize('admin'), admin.listUsers);
router.patch('/admin/users/:id/toggle', protect, authorize('admin'), admin.toggleActive);
router.get('/admin/rides', protect, authorize('admin'), admin.listRides);

module.exports = router;
