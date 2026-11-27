# RideTogether – Carpooling Platform (Uber/Rapido-style)

Drivers offer rides, passengers search by pickup/drop on a map, book seats, pay by cash or wallet,
track the car live, and rate the driver.

**Stack:** Node, Express, MongoDB (Mongoose), JWT + bcrypt · React 18, React Router, Context API, Fetch API, Leaflet maps (Vite).
Maps use free OpenStreetMap services (Nominatim search + OSRM routing): no API keys.

## Run it
```bash
# Backend
cd backend && cp .env.example .env     # set MONGO_URI + JWT_SECRET
npm install
npm run seed:admin                      # admin from .env
npm run seed:demo                       # optional: demo drivers, passengers, rides (password Demo@123)
npm run dev                             # :5000

# Frontend (new terminal)
cd frontend && npm install && npm run dev    # :5173
```
Demo logins: `rohit@demo.rt`, `priya@demo.rt` (drivers) · `aman@demo.rt`, `sneha@demo.rt` (passengers). Seeding wipes rides/bookings.

## Try the full flow (2 browser windows)
1. Window A: log in as **aman** → search → open a ride → **Book** (use Wallet for the full effect).
2. Window B: log in as **rohit** → **Requests** (accept if not instant) → note Aman's OTP from his **Trips** page → verify it.
3. Rohit: **My rides → Start ride** → **Simulate drive**. Aman: **Trips → Track live** and watch the car move. Copy the share link and open it logged out.
4. Rohit: **Complete**. Aman gets a rating prompt. Wallet and Earnings update.

## Features
- **Roles:** passenger, driver, admin
- **Map search:** pickup/drop autocomplete, "use my location", matches rides within 15 km of a point, route preview, filters (date, fare, seats, women-only, AC, music, pets, luggage), sorting, pagination
- **Smart posting:** route distance and ETA, suggested fair price per km, instant booking, preferences
- **Booking:** availability validation, driver accept/decline or ⚡ instant book, cancellation with seat restore
- **Safety:** OTP boarding, women-only rides, live tracking, public shareable trip link, no-show handling
- **Wallet:** top-up, hold on confirmation, refund on cancel, driver payout on completion, 10% platform fee
- **Ratings & reviews**, in-app **notifications** (bell), earnings dashboard, popular routes, admin console

## Lifecycle
Ride: `open → full ⇄ open → started → completed` (or `cancelled`). Booking: `pending → accepted → completed` (or `rejected` / `cancelled`).
Accepting reserves seats with an atomic conditional update (no overbooking); wallet debits are atomic (`wallet >= amount`).

## API (all under /api)
| Area | Endpoints |
|---|---|
| Auth | POST /auth/register, /auth/login · GET /auth/me |
| Rides | GET /rides (srcLat, srcLng, dstLat, dstLng, source, destination, date, minFare, maxFare, seats, womenOnly, instantBook, ac, music, pets, luggage, sort, page, limit) · GET /rides/:id · GET /rides/mine · POST /rides · PUT /rides/:id · DELETE /rides/:id |
| Trip | POST /rides/:id/start · POST /rides/:id/complete · PATCH /rides/:id/location · GET /rides/:id/track · GET /track/:token (public) |
| Bookings | POST /bookings · GET /bookings/mine · GET /bookings/requests · PATCH /bookings/:id/respond · PATCH /bookings/:id/cancel · POST /bookings/:id/verify-otp |
| Wallet | GET /wallet · POST /wallet/topup |
| Reviews | POST /reviews · GET /reviews/driver/:id |
| Notifications | GET /notifications · PATCH /notifications/read |
| Reports | GET /reports/earnings · /reports/popular-routes · /reports/admin-stats |
| Admin | GET /admin/users · PATCH /admin/users/:id/toggle · GET /admin/rides |

## Production notes
The wallet top-up is simulated; replace `walletController.topup` with Razorpay/Stripe. Live location uses 4-second polling; swap in
Socket.IO for push updates. Nominatim/OSRM public servers are for light use; self-host or use a paid provider at scale.
