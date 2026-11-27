import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, dur, fmtDate, rupees } from '../api';
import { getRoute } from '../geo';
import { useAuth } from '../context/AuthContext';
import MapView from '../components/MapView';
import { Badges, Route, Stars } from '../components/RideCard';

export default function RideDetail() {
  const { id } = useParams();
  const { user, refresh } = useAuth();
  const nav = useNavigate();
  const [ride, setRide] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [line, setLine] = useState([]);
  const [seats, setSeats] = useState(1);
  const [pay, setPay] = useState('cash');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/rides/${id}`).then((r) => {
      setRide(r);
      api(`/reviews/driver/${r.driver._id}`).then(setReviews).catch(() => {});
      if (r.sourceCoords && r.destCoords) getRoute(r.sourceCoords, r.destCoords).then((x) => setLine(x.coords));
    }).catch((e) => setError(e.message));
  }, [id]);

  if (error && !ride) return <p className="error">{error}</p>;
  if (!ride) return <p className="muted">Loading ride…</p>;

  const total = seats * ride.fare;
  const book = async () => {
    setBusy(true); setError('');
    try {
      await api('/bookings', { method: 'POST', body: { rideId: ride._id, seats, paymentMethod: pay } });
      await refresh();
      nav('/my-bookings');
    } catch (e) { setError(e.message); setBusy(false); }
  };

  const markers = [
    ride.sourceCoords && { ...ride.sourceCoords, color: '#00a35c', title: ride.source },
    ride.destCoords && { ...ride.destCoords, color: '#000', title: ride.destination },
  ].filter(Boolean);

  return (
    <div className="detail">
      <div>
        <MapView markers={markers} line={line} height={300} />
        <div className="card">
          <h2 className="tight">{fmtDate(ride.departureTime)}</h2>
          <Route from={ride.source} to={ride.destination} />
          <p className="muted">{ride.distanceKm ? `${Math.round(ride.distanceKm)} km · ` : ''}{ride.durationMin ? `about ${dur(ride.durationMin)}` : ''}</p>
          <Badges ride={ride} />
          {ride.notes && <p className="note">“{ride.notes}”</p>}
        </div>
        <div className="card">
          <h3 className="tight">Your driver</h3>
          <div className="driver">
            <div className="avatar">{ride.driver.name[0]}</div>
            <div><strong>{ride.driver.name}</strong><br /><Stars value={ride.driver.ratingAvg} count={ride.driver.ratingCount} />{ride.vehicle && <span className="muted"> · {ride.vehicle}</span>}</div>
          </div>
          {reviews.map((r) => (
            <blockquote key={r._id}><Stars value={r.rating} /> <span className="muted">{r.reviewer?.name}</span><br />{r.comment}</blockquote>
          ))}
        </div>
      </div>

      <aside className="card booker">
        <div className="fare big">{rupees(ride.fare)}<small>/seat</small></div>
        <p className="muted">{ride.availableSeats} of {ride.totalSeats} seats left</p>

        {!user && <Link className="btn yellow wide" to="/login">Log in to book</Link>}
        {user && user.role !== 'passenger' && <p className="muted">Switch to a passenger account to book rides.</p>}
        {user?.role === 'passenger' && (
          <>
            <label>Seats
              <div className="stepper">
                <button type="button" onClick={() => setSeats(Math.max(1, seats - 1))}>−</button>
                <b>{seats}</b>
                <button type="button" onClick={() => setSeats(Math.min(ride.availableSeats, seats + 1))}>+</button>
              </div>
            </label>
            <div className="seg">
              <label className={pay === 'cash' ? 'on' : ''}><input type="radio" checked={pay === 'cash'} onChange={() => setPay('cash')} />💵 Cash</label>
              <label className={pay === 'wallet' ? 'on' : ''}><input type="radio" checked={pay === 'wallet'} onChange={() => setPay('wallet')} />👛 Wallet {rupees(user.wallet)}</label>
            </div>
            <div className="total"><span>Total</span><b>{rupees(total)}</b></div>
            {error && <p className="error">{error}</p>}
            {pay === 'wallet' && user.wallet < total && <p className="error">Not enough balance. <Link to="/wallet">Add money</Link></p>}
            <button className="btn yellow wide" disabled={busy || ride.availableSeats < 1} onClick={book}>
              {ride.instantBook ? '⚡ Book instantly' : 'Request seats'}
            </button>
            <p className="muted small">{ride.instantBook ? 'Confirmed right away. You get an OTP to show the driver.' : 'The driver will accept or decline your request.'}</p>
          </>
        )}
      </aside>
    </div>
  );
}
