import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, dur, rupees } from '../api';
import { getRoute, suggestFare } from '../geo';
import { useAuth } from '../context/AuthContext';
import MapView from '../components/MapView';
import PlaceInput from '../components/PlaceInput';

const prefList = [['ac', '❄ AC'], ['music', '♪ Music'], ['pets', '🐾 Pets ok'], ['luggage', '🧳 Luggage']];

export default function PostRide() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [from, setFrom] = useState(null);
  const [to, setTo] = useState(null);
  const [route, setRoute] = useState(null);
  const [form, setForm] = useState({ departureTime: '', fare: '', totalSeats: 3, vehicle: '', notes: '', instantBook: false });
  const [prefs, setPrefs] = useState({ ac: true });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    if (!(from?.lat && to?.lat)) return setRoute(null);
    getRoute(from, to).then((r) => { setRoute(r); setForm((f) => (f.fare ? f : { ...f, fare: suggestFare(r.distanceKm) })); });
  }, [from?.lat, to?.lat]);

  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!(from?.lat && to?.lat)) return setError('Choose pickup and drop from the suggestion list so passengers can find you on the map.');
    try {
      await api('/rides', { method: 'POST', body: {
        source: from.name.split(',')[0], destination: to.name.split(',')[0],
        sourceCoords: { lat: from.lat, lng: from.lng }, destCoords: { lat: to.lat, lng: to.lng },
        distanceKm: route && Math.round(route.distanceKm), durationMin: route && Math.round(route.durationMin),
        departureTime: new Date(form.departureTime).toISOString(), fare: Number(form.fare), totalSeats: Number(form.totalSeats),
        vehicle: form.vehicle, notes: form.notes, instantBook: form.instantBook, preferences: prefs,
      } });
      nav('/my-rides');
    } catch (err) { setError(err.message); }
  };

  const markers = [from?.lat && { ...from, color: '#00a35c' }, to?.lat && { ...to, color: '#000' }].filter(Boolean);
  const suggested = route ? suggestFare(route.distanceKm) : null;

  return (
    <div className="detail">
      <form className="card form" onSubmit={submit}>
        <h1>Offer a ride</h1>
        {error && <p className="error">{error}</p>}
        <PlaceInput label="Starting from" dot="#00a35c" value={from} onChange={setFrom} locate />
        <PlaceInput label="Going to" dot="#000" value={to} onChange={setTo} />
        <label>Departure<input type="datetime-local" required value={form.departureTime} onChange={set('departureTime')} /></label>
        <div className="two">
          <label>Fare per seat (₹)<input type="number" min="0" required value={form.fare} onChange={set('fare')} /></label>
          <label>Seats offered<input type="number" min="1" max="8" required value={form.totalSeats} onChange={set('totalSeats')} /></label>
        </div>
        {suggested && <button type="button" className="chip-btn" onClick={() => setForm({ ...form, fare: suggested })}>💡 Fair price for {Math.round(route.distanceKm)} km: {rupees(suggested)}. Use it</button>}
        <label>Vehicle<input placeholder="e.g. White Swift Dzire" value={form.vehicle} onChange={set('vehicle')} /></label>
        <div className="chips">
          {prefList.map(([k, l]) => <button type="button" key={k} className={`chip-btn ${prefs[k] ? 'on' : ''}`} onClick={() => setPrefs({ ...prefs, [k]: !prefs[k] })}>{l}</button>)}
          {user.gender === 'female' && <button type="button" className={`chip-btn ${prefs.womenOnly ? 'on' : ''}`} onClick={() => setPrefs({ ...prefs, womenOnly: !prefs.womenOnly })}>💗 Women only</button>}
        </div>
        <label className="check"><input type="checkbox" checked={form.instantBook} onChange={(e) => setForm({ ...form, instantBook: e.target.checked })} />
          <span><b>⚡ Instant booking</b><br /><small className="muted">Passengers are confirmed automatically while seats last.</small></span></label>
        <label>Notes for passengers<textarea rows="2" maxLength="300" value={form.notes} onChange={set('notes')} placeholder="Pickup landmark, luggage space…" /></label>
        <button className="btn yellow wide">Publish ride</button>
      </form>
      <aside>
        <MapView markers={markers} line={route?.coords || []} height={360} />
        {route && <div className="card"><b>{Math.round(route.distanceKm)} km</b> · about {dur(route.durationMin)}</div>}
      </aside>
    </div>
  );
}
