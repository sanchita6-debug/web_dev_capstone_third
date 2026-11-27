import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, dur } from '../api';
import { getRoute, haversine } from '../geo';
import MapView from '../components/MapView';
import { Route, Stars, Status } from '../components/RideCard';

// Shared by the authorised view (/track/:id) and the public share link (/t/:token).
export function TrackView({ fetcher, shareUrl }) {
  const [t, setT] = useState(null);
  const [line, setLine] = useState([]);
  const [error, setError] = useState('');
  const [sim, setSim] = useState(false);
  const [copied, setCopied] = useState(false);
  const simTimer = useRef();
  const gps = useRef();

  useEffect(() => {
    let alive = true;
    const pull = () => fetcher().then((d) => alive && setT(d)).catch((e) => alive && setError(e.message));
    pull();
    const timer = setInterval(pull, 4000);
    return () => { alive = false; clearInterval(timer); clearInterval(simTimer.current); gps.current != null && navigator.geolocation.clearWatch(gps.current); };
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    if (t?.sourceCoords && t?.destCoords && !line.length) getRoute(t.sourceCoords, t.destCoords).then((r) => setLine(r.coords));
  }, [t?.sourceCoords, t?.destCoords, line.length]);

  if (error) return <p className="error">{error}</p>;
  if (!t) return <p className="muted">Loading trip…</p>;

  const live = t.status === 'started';
  const pos = t.currentLocation?.lat ? t.currentLocation : null;
  const remaining = pos && t.destCoords ? haversine(pos, t.destCoords) * 1.3 : null;
  const eta = remaining != null ? (remaining / 40) * 60 : null;

  const send = (lat, lng) => api(`/rides/${t._id}/location`, { method: 'PATCH', body: { lat, lng } }).catch(() => {});
  const shareGps = () => {
    if (!navigator.geolocation) return alert('Geolocation is not supported on this device');
    gps.current = navigator.geolocation.watchPosition((p) => send(p.coords.latitude, p.coords.longitude), () => alert('Allow location access'), { enableHighAccuracy: true });
  };
  // Demo mode: drive the car along the real route so you can watch tracking without moving.
  const simulate = () => {
    if (sim || line.length < 2) return;
    setSim(true);
    let i = Math.max(0, line.findIndex((p) => pos && Math.abs(p[0] - pos.lat) < 1e-6 && Math.abs(p[1] - pos.lng) < 1e-6));
    const step = Math.max(1, Math.floor(line.length / 60));
    simTimer.current = setInterval(() => {
      i = Math.min(line.length - 1, i + step);
      send(line[i][0], line[i][1]);
      if (i >= line.length - 1) { clearInterval(simTimer.current); setSim(false); }
    }, 2000);
  };
  const copy = async () => { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); };

  const markers = [
    t.sourceCoords && { ...t.sourceCoords, color: '#00a35c', title: t.source },
    t.destCoords && { ...t.destCoords, color: '#000', title: t.destination },
  ].filter(Boolean);

  return (
    <div className="detail">
      <div>
        <MapView markers={markers} line={line} car={live || t.status === 'completed' ? pos : null} height={440} />
      </div>
      <aside>
        <div className="card">
          <div className="row between"><h2 className="tight">{live ? 'Ride in progress' : t.status === 'completed' ? 'Trip completed' : 'Not started yet'}</h2><Status value={t.status} /></div>
          <Route from={t.source} to={t.destination} />
          <p className="muted">{t.driver?.name} <Stars value={t.driver?.ratingAvg} />{t.vehicle && ` · ${t.vehicle}`}</p>
          {live && eta != null && <div className="eta"><b>{dur(eta)}</b> to destination · {remaining.toFixed(1)} km left</div>}
          {live && !pos && <p className="muted">Waiting for the driver's location…</p>}
          {pos && <p className="muted small">Updated {new Date(pos.updatedAt).toLocaleTimeString()}</p>}
        </div>

        {t.isDriver && live && (
          <div className="card">
            <h3 className="tight">Driver controls</h3>
            <div className="row wrap">
              <button className="btn sm" onClick={shareGps}>📡 Share my GPS</button>
              <button className="btn yellow sm" disabled={sim} onClick={simulate}>{sim ? 'Driving…' : '🎬 Simulate drive'}</button>
              <Link className="btn ghost sm" to="/my-rides">Complete ride</Link>
            </div>
            <p className="muted small">Verify passenger OTPs under Requests, then complete the ride when you arrive.</p>
          </div>
        )}

        {shareUrl && (
          <div className="card">
            <h3 className="tight">Share this trip</h3>
            <p className="muted small">Anyone with the link can watch the ride live. Handy for family and friends.</p>
            <div className="row"><input readOnly value={shareUrl} onFocus={(e) => e.target.select()} /><button className="btn sm" onClick={copy}>{copied ? 'Copied ✓' : 'Copy'}</button></div>
          </div>
        )}
      </aside>
    </div>
  );
}

export default function Track() {
  const { id } = useParams();
  const [token, setToken] = useState('');
  const fetcher = async () => { const d = await api(`/rides/${id}/track`); setToken(d.shareToken); return d; };
  return <TrackView fetcher={fetcher} shareUrl={token ? `${location.origin}/t/${token}` : ''} />;
}

export function PublicTrack() {
  const { token } = useParams();
  return (
    <>
      <p className="muted">You're watching a shared RideTogether trip.</p>
      <TrackView fetcher={() => api(`/track/${token}`)} shareUrl="" />
    </>
  );
}
