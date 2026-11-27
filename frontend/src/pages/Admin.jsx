import { useEffect, useState } from 'react';
import { api, fmtDate, rupees } from '../api';
import { Status } from '../components/RideCard';

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [rides, setRides] = useState([]);
  const [popular, setPopular] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const load = () =>
    Promise.all([api('/admin/users'), api('/admin/rides'), api('/reports/popular-routes', { params: { limit: 10 } }), api('/reports/admin-stats')])
      .then(([u, r, p, s]) => { setUsers(u); setRides(r); setPopular(p); setStats(s); }).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const run = async (fn) => { try { await fn(); load(); } catch (e) { setError(e.message); } };
  const n = (arr, k) => arr?.find((x) => x._id === k)?.count || 0;

  return (
    <>
      <h1>Admin</h1>
      {error && <p className="error">{error}</p>}
      {stats && (
        <div className="stats">
          <div className="card stat dark"><b>{rupees(stats.revenue.commission)}</b>platform revenue</div>
          <div className="card stat"><b>{rupees(stats.revenue.gmv)}</b>fares processed</div>
          <div className="card stat"><b>{n(stats.users, 'driver')} / {n(stats.users, 'passenger')}</b>drivers / passengers</div>
          <div className="card stat"><b>{n(stats.rides, 'started')}</b>rides live now</div>
        </div>
      )}
      <h2>Popular routes</h2>
      <table className="card table">
        <thead><tr><th>Route</th><th>Seats</th><th>Bookings</th><th>Revenue</th></tr></thead>
        <tbody>{popular.map((r, i) => <tr key={i}><td>{r.source} → {r.destination}</td><td>{r.seats}</td><td>{r.bookings}</td><td>{rupees(r.revenue)}</td></tr>)}</tbody>
      </table>
      <h2>Recent rides</h2>
      <table className="card table">
        <thead><tr><th>Route</th><th>Driver</th><th>When</th><th>Status</th><th></th></tr></thead>
        <tbody>{rides.map((r) => (
          <tr key={r._id}><td>{r.source} → {r.destination}</td><td>{r.driver?.name}</td><td>{fmtDate(r.departureTime)}</td><td><Status value={r.status} /></td>
            <td>{['open', 'full'].includes(r.status) && <button className="btn danger sm" onClick={() => run(() => api(`/rides/${r._id}`, { method: 'DELETE' }))}>Cancel</button>}</td></tr>
        ))}</tbody>
      </table>
      <h2>Users</h2>
      <table className="card table">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th></th></tr></thead>
        <tbody>{users.map((u) => (
          <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td>
            <td>{u.role !== 'admin' && <button className={`btn sm ${u.isActive ? 'danger' : ''}`} onClick={() => run(() => api(`/admin/users/${u._id}/toggle`, { method: 'PATCH' }))}>{u.isActive ? 'Deactivate' : 'Reactivate'}</button>}</td></tr>
        ))}</tbody>
      </table>
    </>
  );
}
