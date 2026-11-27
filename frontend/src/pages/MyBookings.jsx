import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate, rupees } from '../api';
import { useAuth } from '../context/AuthContext';
import { Route, Stars, Status } from '../components/RideCard';

function Rate({ booking, onDone }) {
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const send = async () => {
    try { await api('/reviews', { method: 'POST', body: { bookingId: booking._id, rating: stars, comment } }); onDone(); }
    catch (e) { setError(e.message); }
  };
  return (
    <div className="rate">
      <div className="star-pick">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" className={n <= stars ? 'on' : ''} onClick={() => setStars(n)} aria-label={`${n} stars`}>★</button>)}</div>
      <input placeholder="Say something about the ride (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
      {error && <p className="error">{error}</p>}
      <button className="btn sm" onClick={send}>Submit rating</button>
    </div>
  );
}

export default function MyBookings() {
  const { refresh } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const load = () => api('/bookings/mine').then(setItems).catch((e) => setError(e.message));
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, []);

  const cancel = async (id) => {
    if (!confirm('Cancel this booking?')) return;
    try { await api(`/bookings/${id}/cancel`, { method: 'PATCH' }); await refresh(); load(); } catch (e) { setError(e.message); }
  };

  return (
    <>
      <h1>My trips</h1>
      {error && <p className="error">{error}</p>}
      {items.length === 0 && <p className="card">No trips yet. <Link to="/">Find a ride</Link>.</p>}
      {items.map((b) => {
        const r = b.ride;
        return (
          <article className="card trip" key={b._id}>
            <div className="ride">
              <div className="ride-main">
                {r && <Route from={r.source} to={r.destination} />}
                <p className="muted">{r && fmtDate(r.departureTime)}</p>
                <p>{r?.driver?.name} <Stars value={r?.driver?.ratingAvg} />{b.status === 'accepted' && r?.driver?.phone && <span className="muted"> · {r.driver.phone}</span>}</p>
              </div>
              <div className="ride-side">
                <Status value={b.status} />
                <div>{b.seats} seat{b.seats > 1 ? 's' : ''} · <b>{rupees(b.totalFare)}</b></div>
                <div className="muted">{b.paymentMethod === 'wallet' ? '👛 Wallet' : '💵 Cash'}</div>
              </div>
            </div>
            {b.status === 'accepted' && (
              <div className="otp-box">
                <div><span className="muted">Share this OTP with the driver when you board</span>
                  <div className="otp">{(b.otp || '').split('').map((d, i) => <i key={i}>{d}</i>)}</div></div>
                <div className="row wrap">
                  {['started'].includes(r?.status) && <Link className="btn yellow sm" to={`/track/${r._id}`}>📍 Track live</Link>}
                  {r?.status !== 'started' && <button className="btn danger sm" onClick={() => cancel(b._id)}>Cancel</button>}
                </div>
              </div>
            )}
            {b.status === 'pending' && <div className="row"><span className="muted">Waiting for the driver…</span><button className="btn danger sm" onClick={() => cancel(b._id)}>Cancel request</button></div>}
            {b.status === 'completed' && (
              <div className="row wrap">
                <Link className="btn ghost sm" to={`/track/${r?._id}`}>View route</Link>
                {!b.rated && <Rate booking={b} onDone={load} />}
                {b.rated && <span className="muted">Thanks for rating ★</span>}
              </div>
            )}
          </article>
        );
      })}
    </>
  );
}
