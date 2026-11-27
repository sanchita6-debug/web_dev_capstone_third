import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { getRoute } from '../geo';
import MapView from '../components/MapView';
import PlaceInput from '../components/PlaceInput';
import RideCard from '../components/RideCard';

const chips = [['instantBook', '⚡ Instant'], ['womenOnly', '💗 Women only'], ['ac', '❄ AC'], ['music', '♪ Music'], ['pets', '🐾 Pets'], ['luggage', '🧳 Luggage']];

export default function Home() {
  const [from, setFrom] = useState(null);
  const [to, setTo] = useState(null);
  const [f, setF] = useState({ date: '', seats: 1, sort: 'time', maxFare: '' });
  const [flags, setFlags] = useState({});
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ rides: [], pages: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [line, setLine] = useState([]);

  const load = useCallback(async (p = 1) => {
    setLoading(true); setError('');
    try {
      setData(await api('/rides', { params: {
        ...f, ...flags, page: p, limit: 6,
        ...(from?.lat ? { srcLat: from.lat, srcLng: from.lng } : { source: from?.name }),
        ...(to?.lat ? { dstLat: to.lat, dstLng: to.lng } : { destination: to?.name }),
      } }));
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  }, [from, to, f, flags]);

  useEffect(() => { load(page); /* eslint-disable-next-line */ }, [page]);
  useEffect(() => { // preview route once both points are known
    if (from?.lat && to?.lat) getRoute(from, to).then((r) => setLine(r.coords)); else setLine([]);
  }, [from?.lat, to?.lat]);

  const search = (e) => { e.preventDefault(); page === 1 ? load(1) : setPage(1); };
  const markers = [from?.lat && { ...from, color: '#00a35c', title: 'Pickup' }, to?.lat && { ...to, color: '#000', title: 'Drop' }].filter(Boolean);

  return (
    <div className="home">
      <section className="hero">
        <h1>Going somewhere?<br />Share the ride.</h1>
        <p>Pick a pickup and a drop. Book a seat with a verified driver heading your way and split the fare.</p>
        <form className="search" onSubmit={search}>
          <div className="search-places">
            <PlaceInput label="Pickup location" dot="#00a35c" value={from} onChange={setFrom} locate />
            <PlaceInput label="Where to?" dot="#000" value={to} onChange={setTo} />
          </div>
          <div className="search-row">
            <input type="date" aria-label="Date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
            <input type="number" min="1" max="8" aria-label="Seats" title="Seats" value={f.seats} onChange={(e) => setF({ ...f, seats: e.target.value })} />
            <input type="number" min="0" aria-label="Max fare" placeholder="Max ₹" value={f.maxFare} onChange={(e) => setF({ ...f, maxFare: e.target.value })} />
            <select aria-label="Sort" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })}>
              <option value="time">Earliest</option><option value="fareAsc">Cheapest</option><option value="fareDesc">Premium</option><option value="seats">Most seats</option>
            </select>
          </div>
          <div className="chips">
            {chips.map(([k, label]) => (
              <button type="button" key={k} className={`chip-btn ${flags[k] ? 'on' : ''}`} onClick={() => setFlags({ ...flags, [k]: !flags[k] })}>{label}</button>
            ))}
          </div>
          <button className="btn yellow wide">Find rides</button>
        </form>
      </section>

      <section className="results">
        <div className="results-list">
          {error && <p className="error">{error}</p>}
          <p className="muted">{loading ? 'Looking for rides…' : `${data.total} ride${data.total === 1 ? '' : 's'} available`}</p>
          {data.rides.map((r) => <RideCard key={r._id} ride={r} to={`/ride/${r._id}`} />)}
          {!loading && !data.rides.length && <div className="card empty">No rides on this route yet.<br /><span className="muted">Try another date, remove a filter, or check nearby pickup points.</span></div>}
          {data.pages > 1 && (
            <div className="pager">
              <button className="btn ghost sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {page} of {data.pages}</span>
              <button className="btn ghost sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </div>
        <aside className="results-map"><MapView markers={markers} line={line} height={420} /></aside>
      </section>
    </div>
  );
}
