import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import RideDetail from './pages/RideDetail';
import PostRide from './pages/PostRide';
import MyRides from './pages/MyRides';
import Requests from './pages/Requests';
import MyBookings from './pages/MyBookings';
import Track, { PublicTrack } from './pages/Track';
import Wallet from './pages/Wallet';
import Earnings from './pages/Earnings';
import Admin from './pages/Admin';

const guard = (roles, el) => <ProtectedRoute roles={roles}>{el}</ProtectedRoute>;

export default function App() {
  return (
    <>
      <Navbar />
      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/ride/:id" element={<RideDetail />} />
          <Route path="/t/:token" element={<PublicTrack />} />
          <Route path="/post-ride" element={guard(['driver'], <PostRide />)} />
          <Route path="/my-rides" element={guard(['driver'], <MyRides />)} />
          <Route path="/requests" element={guard(['driver'], <Requests />)} />
          <Route path="/earnings" element={guard(['driver'], <Earnings />)} />
          <Route path="/my-bookings" element={guard(['passenger'], <MyBookings />)} />
          <Route path="/track/:id" element={guard(null, <Track />)} />
          <Route path="/wallet" element={guard(['passenger', 'driver'], <Wallet />)} />
          <Route path="/admin" element={guard(['admin'], <Admin />)} />
          <Route path="*" element={<p className="card">Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}
