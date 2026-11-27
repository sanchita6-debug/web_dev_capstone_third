import { useEffect, useRef, useState } from 'react';
import { reverse, searchPlaces } from '../geo';

// value: {name, lat?, lng?}. Typing clears coordinates; picking a suggestion sets them.
export default function PlaceInput({ label, dot, value, onChange, placeholder, locate }) {
  const [opts, setOpts] = useState([]);
  const [open, setOpen] = useState(false);
  const timer = useRef();
  const text = value?.name || '';

  useEffect(() => () => clearTimeout(timer.current), []);

  const type = (v) => {
    onChange({ name: v });
    clearTimeout(timer.current);
    if (v.length < 3) return setOpts([]);
    timer.current = setTimeout(async () => {
      try { setOpts(await searchPlaces(v)); setOpen(true); } catch { setOpts([]); }
    }, 450);
  };

  const here = () =>
    navigator.geolocation?.getCurrentPosition(async (p) => onChange(await reverse(p.coords.latitude, p.coords.longitude)), () => alert('Allow location access to use this'));

  return (
    <div className="place">
      <span className="place-dot" style={{ background: dot }} />
      <input aria-label={label} placeholder={placeholder || label} value={text} onChange={(e) => type(e.target.value)}
        onFocus={() => opts.length && setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} />
      {locate && <button type="button" className="icon-btn" title="Use my location" onClick={here}>◎</button>}
      {value?.lat && <span className="tick" title="Location set">✓</span>}
      {open && opts.length > 0 && (
        <ul className="suggest">
          {opts.map((o, i) => (
            <li key={i}><button type="button" onMouseDown={() => { onChange(o); setOpen(false); }}>{o.name}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}
