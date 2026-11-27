import { Link } from 'react-router-dom';
import { dur, fmtDay, fmtTime, rupees } from '../api';

export const Stars = ({ value, count }) => (
  <span className="stars">★ {value ? Number(value).toFixed(1) : 'New'}{count ? <small> ({count})</small> : null}</span>
);

export const Status = ({ value }) => <span className={`pill ${value}`}>{value.replace('_', ' ')}</span>;

export function Badges({ ride }) {
  const p = ride.preferences || {};
  return (
    <div className="badges">
      {ride.instantBook && <span className="badge zap">⚡ Instant</span>}
      {p.womenOnly && <span className="badge pink">Women only</span>}
      {p.ac && <span className="badge">❄ AC</span>}
      {p.music && <span className="badge">♪ Music</span>}
      {p.pets && <span className="badge">🐾 Pets ok</span>}
      {p.luggage && <span className="badge">🧳 Luggage</span>}
    </div>
  );
}

// Uber-style vertical route: pickup dot → line → drop square.
export function Route({ from, to, fromTime, toTime }) {
  return (
    <div className="vroute">
      <div className="vr-rail"><i className="vr-dot" /><i className="vr-line" /><i className="vr-sq" /></div>
      <div className="vr-text">
        <div><strong>{from}</strong>{fromTime && <span className="muted"> · {fromTime}</span>}</div>
        <div><strong>{to}</strong>{toTime && <span className="muted"> · {toTime}</span>}</div>
      </div>
    </div>
  );
}

export default function RideCard({ ride, to, children }) {
  const body = (
    <>
      <div className="ride-time">
        <b>{fmtTime(ride.departureTime)}</b>
        <span className="muted">{fmtDay(ride.departureTime)}</span>
        {ride.durationMin ? <span className="muted">{dur(ride.durationMin)}</span> : null}
      </div>
      <div className="ride-main">
        <Route from={ride.source} to={ride.destination} />
        <div className="driver-line">
          {ride.driver?.name && <span>{ride.driver.name} <Stars value={ride.driver.ratingAvg} count={ride.driver.ratingCount} /></span>}
          {ride.vehicle && <span className="muted"> · {ride.vehicle}</span>}
        </div>
        <Badges ride={ride} />
      </div>
      <div className="ride-side">
        <div className="fare">{rupees(ride.fare)}<small>/seat</small></div>
        <div className="muted">{ride.availableSeats} seat{ride.availableSeats === 1 ? '' : 's'} left</div>
        {children}
      </div>
    </>
  );
  return to ? <Link to={to} className="card ride hover">{body}</Link> : <article className="card ride">{body}</article>;
}
