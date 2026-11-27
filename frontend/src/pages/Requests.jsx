import { useEffect, useState } from 'react';
import { api, fmtDate, rupees } from '../api';
import { Route, Stars, Status } from '../components/RideCard';

export default function Requests() {
  const [items, setItems] = useState([]);
  const [otp, setOtp] = useState({});
  const [error, setError] = useState('');
  const load = () => api('/bookings/requests').then(setItems).catch((e) => setError(e.message));
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, []);

  const run = async (fn) => { setError(''); try { await fn(); } catch (e) { setError(e.message); } load(); };
  const respond = (id, action) => run(() => api(`/bookings/${id}/respond`, { method: 'PATCH', body: { action } }));
  const verify = (id) => run(() => api(`/bookings/${id}/verify-otp`, { method: 'POST', body: { otp: otp[id] } }));

  const order = { pending: 0, accepted: 1, completed: 2, rejected: 3, cancelled: 3 };
  const sorted = [...items].sort((a, b) => order[a.status] - order[b.status]);

  return (
    <>
      <h1>Passenger requests</h1>
      {error && <p className="error">{error}</p>}
      {items.length === 0 && <p className="card">Nothing yet. Requests show up here as passengers book.</p>}
      {sorted.map((b) => (
        <article className="card ride" key={b._id}>
          <div className="ride-main">
            {b.ride && <Route from={b.ride.source} to={b.ride.destination} />}
            <p className="muted">{b.ride && fmtDate(b.ride.departureTime)}</p>
            <p><strong>{b.passenger?.name}</strong> <Stars value={b.passenger?.ratingAvg} /> · {b.seats} seat{b.seats > 1 ? 's' : ''} · {rupees(b.totalFare)} · {b.paymentMethod}{b.passenger?.phone && <span className="muted"> · {b.passenger.phone}</span>}</p>
          </div>
          <div className="ride-side">
            <Status value={b.status} />
            {b.status === 'pending' && (
              <div className="row">
                <button className="btn sm" onClick={() => respond(b._id, 'accept')}>Accept</button>
                <button className="btn danger sm" onClick={() => respond(b._id, 'reject')}>Decline</button>
              </div>
            )}
            {b.status === 'accepted' && (b.boarded
              ? <span className="badge zap">✓ Boarded</span>
              : <div className="row">
                  <input className="otp-in" inputMode="numeric" maxLength={4} placeholder="OTP" value={otp[b._id] || ''} onChange={(e) => setOtp({ ...otp, [b._id]: e.target.value })} />
                  <button className="btn sm" onClick={() => verify(b._id)}>Verify</button>
                </div>)}
          </div>
        </article>
      ))}
    </>
  );
}
