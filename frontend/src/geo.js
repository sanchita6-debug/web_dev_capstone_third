// Free map services: OpenStreetMap Nominatim (search) + OSRM (routing). No API keys.
export const haversine = (a, b) => {
  const R = 6371, t = (x) => (x * Math.PI) / 180;
  const h = Math.sin(t(b.lat - a.lat) / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(t(b.lng - a.lng) / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(h));
};

export async function getRoute(a, b) {
  try {
    const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`);
    const rt = (await r.json()).routes[0];
    return { distanceKm: rt.distance / 1000, durationMin: rt.duration / 60, coords: rt.geometry.coordinates.map(([lng, lat]) => [lat, lng]) };
  } catch {
    const km = haversine(a, b) * 1.3; // offline fallback: straight line
    return { distanceKm: km, durationMin: (km / 40) * 60, coords: [[a.lat, a.lng], [b.lat, b.lng]] };
  }
}

// Fair per-seat price: ~₹2.2 per km, rounded to ₹5, never below ₹30.
export const suggestFare = (km) => Math.max(30, Math.round((km * 2.2) / 5) * 5);

const short = (r) => r.display_name.split(',').slice(0, 2).join(',').trim();
export async function searchPlaces(q) {
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=in&q=${encodeURIComponent(q)}`);
  return (await r.json()).map((x) => ({ name: short(x), lat: Number(x.lat), lng: Number(x.lon) }));
}

export async function reverse(lat, lng) {
  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
  const d = await r.json();
  return { name: d.display_name ? short(d) : 'My location', lat, lng };
}
