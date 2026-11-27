import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const pin = (color, label = '') =>
  L.divIcon({ className: '', html: `<div class="pin" style="background:${color}">${label}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] });
const carIcon = L.divIcon({ className: '', html: '<div class="car-pin">🚗</div>', iconSize: [40, 40], iconAnchor: [20, 20] });

/** markers: [{lat,lng,color,label,title}] · line: [[lat,lng],...] · car: {lat,lng} */
export default function MapView({ markers = [], line = [], car, height = 320 }) {
  const el = useRef(null), map = useRef(null), layer = useRef(null), carMarker = useRef(null);

   useEffect(() => {
    const m = L.map(el.current, { zoomControl: false, scrollWheelZoom: false }).setView([28.46, 77.03], 10);
    map.current = m;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors', maxZoom: 19,
    }).addTo(m);
    L.control.zoom({ position: 'bottomright' }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    const fix = setTimeout(() => m.invalidateSize(), 300); // fixes grey/cut-off maps after layout
    return () => { clearTimeout(fix); m.remove(); };
  }, []);

  useEffect(() => {
    layer.current.clearLayers();
    const pts = [];
    if (line.length > 1) {
      L.polyline(line, { color: '#000', weight: 6, opacity: 0.85 }).addTo(layer.current);
      L.polyline(line, { color: '#FFD400', weight: 2 }).addTo(layer.current);
      pts.push(...line);
    }
    markers.forEach((m) => {
      L.marker([m.lat, m.lng], { icon: pin(m.color || '#000', m.label) }).addTo(layer.current).bindTooltip(m.title || '');
      pts.push([m.lat, m.lng]);
    });
    if (pts.length) map.current.fitBounds(pts, { padding: [40, 40], maxZoom: 14 });
    // eslint-disable-next-line
  }, [JSON.stringify(markers), line.length]);

  useEffect(() => {
    if (!car?.lat) return;
    if (!carMarker.current) carMarker.current = L.marker([car.lat, car.lng], { icon: carIcon, zIndexOffset: 1000 }).addTo(map.current);
    else carMarker.current.setLatLng([car.lat, car.lng]);
  }, [car?.lat, car?.lng]);

  return <div ref={el} className="map" style={{ height }} />;
}
