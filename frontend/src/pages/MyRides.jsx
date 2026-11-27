import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import RideCard, { Status } from '../components/RideCard';

export default function MyRides() {
  const nav = useNavigate();
  const { refresh } = useAuth();
  const [rides, setRides] = useState([]);
  const [error, setError] = useState('');
  const load = () => api('/rides/mine').then(setRides).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const act = async (id, path, method = 'POST', confirmMsg) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setError('');
    try {
      await api(`/rides/${id}${path}`, { method });
      if (path === '/start') return nav(`/track/${id}`);
      await refresh(); load();
    } catch (e) { setError(e.message); }
  };

  return (
    <>
      <h1>My rides</h1>
      {error && <p className="error">{error}</p>}
      {rides.length === 0 && <p className="card">No rides yet. <Link to="/post-ride">Offer your first ride</Link>.</p>}
      {rides.map((r) => (
        <RideCard key={r._id} ride={r}>
          <Status value={r.status} />
          <div className="row wrap">
            {['open', 'full'].includes(r.status) && <>
              <button className="btn sm" onClick={() => act(r._id, '/start')}>▶ Start ride</button>
              <button className="btn danger sm" onClick={() => act(r._id, '', 'DELETE', 'Cancel this ride? Passengers are notified and refunded.')}>Cancel</button>
            </>}
            {r.status === 'started' && <>
              <Link className="btn sm" to={`/track/${r._id}`}>Live map</Link>
              <button className="btn yellow sm" onClick={() => act(r._id, '/complete', 'POST', 'Mark the ride as completed? Boarded passengers are charged.')}>Complete</button>
            </>}
          </div>
        </RideCard>
      ))}
    </>
  );
}
