/* THE WORLD — moteur cartographique. Aucun service n'est appelé sans activation dans les réglages. */
import type { TransportMode } from './types';

export const TILE = 256;
export const MIN_Z = 2, MAX_Z = 19;
const R = 6371008.8;
const rad = (d: number) => (d * Math.PI) / 180, deg = (r: number) => (r * 180) / Math.PI;

/** Pixels du monde à un zoom (fractionnaire) donné. */
export function project(lat: number, lng: number, z: number): { x: number; y: number } {
  const s = TILE * Math.pow(2, z); const la = Math.max(-85.0511, Math.min(85.0511, lat));
  return { x: ((lng + 180) / 360) * s, y: ((1 - Math.log(Math.tan(rad(la)) + 1 / Math.cos(rad(la))) / Math.PI) / 2) * s };
}
export function unproject(x: number, y: number, z: number): { lat: number; lng: number } {
  const s = TILE * Math.pow(2, z); const n = Math.PI - (2 * Math.PI * y) / s;
  return { lat: deg(Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))), lng: (x / s) * 360 - 180 };
}
export const tileUrl = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

/** Distance à vol d'oiseau en mètres (haversine). */
export function distM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng); const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/** Cap initial de a vers b en degrés (0 = nord, sens horaire). */
export function bearing(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat)); const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}
const CARD = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];
export const cardinal = (b: number) => CARD[Math.round(b / 45) % 8];
export const fmtDist = (m: number) => (m < 950 ? `${Math.round(m / 10) * 10 || Math.round(m)} m` : m < 10000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(m / 1000)} km`);
export function lerp(a: { lat: number; lng: number }, b: { lat: number; lng: number }, t: number) { return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t }; }

export interface Bounds { minLat: number; maxLat: number; minLng: number; maxLng: number }
export function boundsOf(pts: { lat: number; lng: number }[]): Bounds | null {
  if (!pts.length) return null; let b = { minLat: 90, maxLat: -90, minLng: 180, maxLng: -180 };
  for (const p of pts) b = { minLat: Math.min(b.minLat, p.lat), maxLat: Math.max(b.maxLat, p.lat), minLng: Math.min(b.minLng, p.lng), maxLng: Math.max(b.maxLng, p.lng) };
  return b;
}
export function fitView(b: Bounds, w: number, h: number, pad = 70, maxZ = 17): { lat: number; lng: number; zoom: number } {
  const c = { lat: (b.minLat + b.maxLat) / 2, lng: (b.minLng + b.maxLng) / 2 };
  const W = Math.max(60, w - pad * 2), H = Math.max(60, h - pad * 2);
  let z = maxZ; for (; z > MIN_Z; z -= 0.25) { const a = project(b.maxLat, b.minLng, z), d = project(b.minLat, b.maxLng, z); if (Math.abs(d.x - a.x) <= W && Math.abs(d.y - a.y) <= H) break; }
  return { ...c, zoom: Math.max(MIN_Z, Math.min(maxZ, z)) };
}

/* ---------------- modes de transport ---------------- */
export const MODES: { id: TransportMode; fr: string; routable: 'car' | 'foot' | 'bike' | null }[] = [
  { id: 'car', fr: 'Voiture', routable: 'car' }, { id: 'walk', fr: 'Marche', routable: 'foot' }, { id: 'train', fr: 'Train', routable: null }, { id: 'plane', fr: 'Avion', routable: null },
  { id: 'taxi', fr: 'Taxi', routable: 'car' }, { id: 'shuttle', fr: 'Navette', routable: 'car' }, { id: 'carpool', fr: 'Covoiturage', routable: 'car' }, { id: 'other', fr: 'Autre', routable: null },
];
export const modeLabel = (m?: TransportMode) => MODES.find((x) => x.id === m)?.fr || 'Voiture';

/* ---------------- itinéraires réels (OpenStreetMap / FOSSGIS — OSRM) ---------------- */
export interface Route { km: number; min: number; pts: [number, number][]; service: string }
const rcache = new Map<string, Route | null>();
async function getJson(url: string, ms = 9000): Promise<unknown> {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.json(); } finally { clearTimeout(tm); }
}
export async function routeBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }, mode: TransportMode): Promise<Route | null> {
  const prof = MODES.find((m) => m.id === mode)?.routable; if (!prof) return null;
  const key = `${prof}:${a.lat.toFixed(5)},${a.lng.toFixed(5)}>${b.lat.toFixed(5)},${b.lng.toFixed(5)}`;
  if (rcache.has(key)) return rcache.get(key) ?? null;
  const base = prof === 'car' ? 'routed-car' : prof === 'foot' ? 'routed-foot' : 'routed-bike';
  const j = (await getJson(`https://routing.openstreetmap.de/${base}/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`)) as { code?: string; routes?: { duration: number; distance: number; geometry: { coordinates: [number, number][] } }[] };
  const r = j.code === 'Ok' && j.routes?.[0] ? j.routes[0] : null;
  const out = r ? { km: r.distance / 1000, min: Math.max(1, Math.round(r.duration / 60)), pts: r.geometry.coordinates.map(([lng, lat]) => [lat, lng] as [number, number]), service: 'OpenStreetMap · FOSSGIS (OSRM)' } : null;
  rcache.set(key, out); return out;
}
export const cachedRoute = (a: { lat: number; lng: number }, b: { lat: number; lng: number }, mode: TransportMode): Route | null | undefined => {
  const prof = MODES.find((m) => m.id === mode)?.routable; if (!prof) return null;
  return rcache.get(`${prof}:${a.lat.toFixed(5)},${a.lng.toFixed(5)}>${b.lat.toFixed(5)},${b.lng.toFixed(5)}`);
};
/** Point à la fraction p (0–1) le long d'une polyligne, en longueur réelle. */
export function along(pts: [number, number][], p: number): { lat: number; lng: number } {
  if (pts.length === 1) return { lat: pts[0][0], lng: pts[0][1] };
  const seg: number[] = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = distM({ lat: pts[i - 1][0], lng: pts[i - 1][1] }, { lat: pts[i][0], lng: pts[i][1] }); seg.push(d); tot += d; }
  let t = Math.max(0, Math.min(1, p)) * tot;
  for (let i = 0; i < seg.length; i++) { if (t <= seg[i] || i === seg.length - 1) { const f = seg[i] ? t / seg[i] : 0; return lerp({ lat: pts[i][0], lng: pts[i][1] }, { lat: pts[i + 1][0], lng: pts[i + 1][1] }, f); } t -= seg[i]; }
  return { lat: pts[pts.length - 1][0], lng: pts[pts.length - 1][1] };
}

/* ---------------- adresses (Nominatim / OpenStreetMap) ---------------- */
export interface Addr { name: string; lat: number; lng: number }
export async function geocodeAddress(q: string): Promise<Addr[]> {
  const j = (await getJson(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=6&addressdetails=0&accept-language=fr`)) as { display_name: string; lat: string; lon: string }[];
  return j.map((r) => ({ name: r.display_name, lat: +r.lat, lng: +r.lon }));
}
export const externalRoute = (a: { lat: number; lng: number } | null, b: { lat: number; lng: number }, mode: TransportMode) => {
  const tm = mode === 'walk' ? 'walking' : mode === 'train' || mode === 'shuttle' ? 'transit' : 'driving';
  return `https://www.google.com/maps/dir/?api=1${a ? `&origin=${a.lat},${a.lng}` : ''}&destination=${b.lat},${b.lng}&travelmode=${tm}`;
};
export const osmLink = (p: { lat: number; lng: number }) => `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=17/${p.lat}/${p.lng}`;
