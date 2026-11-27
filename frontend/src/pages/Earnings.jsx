import { useEffect, useState } from 'react';
import { api, rupees } from '../api';
import { Stars } from '../components/RideCard';

export default function Earnings() {
  const [e, setE] = useState(null);
  const [popular, setPopular] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api('/reports/earnings'), api('/reports/popular-routes')])
      .then(([a, b]) => { setE(a); setPopular(b); }).catch((x) => setError(x.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!e) return <p className="muted">Loading…</p>;
  const max = Math.max(1, ...e.monthly.map((m) => m.earnings));

  return (
    <>
      <h1>Earnings</h1>
      <div className="stats">
        <div className="card stat dark"><b>{rupees(e.summary.earnings)}</b>net earned</div>
        <div className="card stat"><b>{rupees(e.upcoming.amount)}</b>coming up · {e.upcoming.seats} seats</div>
        <div className="card stat"><b>{e.summary.seatsSold}</b>passengers carried</div>
        <div className="card stat"><b><Stars value={e.rating.avg} /></b>{e.rating.count} ratings</div>
      </div>
      <p className="muted">Gross fares {rupees(e.summary.gross)} − platform fee {rupees(e.summary.commission)} = net earnings.</p>

      <h2>By month</h2>
      <div className="card">
        {e.monthly.length === 0 && <p className="muted">Complete a ride to see earnings here.</p>}
        {e.monthly.map((m) => (
          <div className="bar-row" key={m.month}><span>{m.month}</span><div className="bar"><i style={{ width: `${(m.earnings / max) * 100}%` }} /></div><b>{rupees(m.earnings)}</b></div>
        ))}
      </div>

      <h2>Popular routes</h2>
      <table className="card table">
        <thead><tr><th>Route</th><th>Seats</th><th>Bookings</th><th>Revenue</th></tr></thead>
        <tbody>
          {popular.map((r, i) => <tr key={i}><td>{r.source} → {r.destination}</td><td>{r.seats}</td><td>{r.bookings}</td><td>{rupees(r.revenue)}</td></tr>)}
          {popular.length === 0 && <tr><td colSpan="4" className="muted">No bookings yet.</td></tr>}
        </tbody>
      </table>
    </>
  );
}
