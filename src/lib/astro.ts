/* Astronomie locale : aucune API, aucun service externe. Algorithmes publics simplifiés (précision de l'ordre de la minute pour le soleil). */
const R = Math.PI / 180;
const sin = (x: number) => Math.sin(x * R), cos = (x: number) => Math.cos(x * R);
const norm = (x: number, m: number) => ((x % m) + m) % m;

export interface SunPos { elev: number; az: number }
export function sunPos(ts: number, lat: number, lng: number): SunPos {
  const d = ts / 864e5 + 2440587.5 - 2451545.0;
  const g = norm(357.529 + 0.98560028 * d, 360), q = norm(280.459 + 0.98564736 * d, 360);
  const L = q + 1.915 * sin(g) + 0.02 * sin(2 * g);
  const e = 23.439 - 0.00000036 * d;
  const ra = (Math.atan2(cos(e) * sin(L), cos(L)) / R) / 15;
  const dec = Math.asin(sin(e) * sin(L)) / R;
  const gmst = norm(18.697374558 + 24.06570982441908 * d, 24);
  const H = norm((gmst + lng / 15 - norm(ra, 24)) * 15, 360);
  const elev = Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H)) / R;
  const az = norm(Math.atan2(sin(H), cos(H) * sin(lat) - Math.tan(dec * R) * cos(lat)) / R + 180, 360);
  return { elev, az };
}

export interface DayTimes { sunrise: number | null; sunset: number | null; noon: number; dawn: number | null; dusk: number | null; goldenAmEnd: number | null; goldenPmStart: number | null; astroDawn: number | null; astroDusk: number | null; polar: 'day' | 'night' | null }
/** Heures du soleil pour un jour donné (début et durée réels du jour, DST inclus). */
export function dayTimes(start: number, len: number, lat: number, lng: number): DayTimes {
  const step = 5 * 60000; const n = Math.ceil(len / step);
  const ts: number[] = [], el: number[] = [];
  for (let i = 0; i <= n; i++) { const t = start + Math.min(len, i * step); ts.push(t); el.push(sunPos(t, lat, lng).elev); }
  let ni = 0; el.forEach((v, i) => { if (v > el[ni]) ni = i; });
  const cross = (deg: number, rising: boolean): number | null => {
    for (let i = 1; i < el.length; i++) {
      const a = el[i - 1] - deg, b = el[i] - deg;
      if ((rising && a < 0 && b >= 0) || (!rising && a >= 0 && b < 0)) return ts[i - 1] + ((0 - a) / (b - a)) * (ts[i] - ts[i - 1]);
    }
    return null;
  };
  const mx = Math.max(...el), mn = Math.min(...el);
  return {
    sunrise: cross(-0.833, true), sunset: cross(-0.833, false), noon: ts[ni],
    dawn: cross(-6, true), dusk: cross(-6, false), goldenAmEnd: cross(6, true), goldenPmStart: cross(6, false),
    astroDawn: cross(-18, true), astroDusk: cross(-18, false),
    polar: mn > -0.833 ? 'day' : mx < -0.833 ? 'night' : null,
  };
}

export type PhaseId = 'night' | 'dawn' | 'goldenAm' | 'morning' | 'noon' | 'afternoon' | 'goldenPm' | 'dusk';
export const PHASES: { id: PhaseId; fr: string; color: string }[] = [
  { id: 'night', fr: 'Nuit', color: '#1b1b4a' }, { id: 'dawn', fr: 'Aube', color: '#5b3a7a' }, { id: 'goldenAm', fr: 'Heure dorée du matin', color: '#f4a261' },
  { id: 'morning', fr: 'Matin', color: '#6fb1f0' }, { id: 'noon', fr: 'Midi', color: '#3b8ce8' }, { id: 'afternoon', fr: 'Après-midi', color: '#5aa3ec' },
  { id: 'goldenPm', fr: 'Heure dorée du soir', color: '#f08a5d' }, { id: 'dusk', fr: 'Crépuscule', color: '#6a3f8f' },
];
export function phaseAt(elev: number, ts: number, noon: number): PhaseId {
  const pm = ts > noon;
  if (elev < -18) return 'night';
  if (elev < -4) return pm ? 'dusk' : 'dawn';
  if (elev < 6) return pm ? 'goldenPm' : 'goldenAm';
  if (Math.abs(ts - noon) < 36e5) return 'noon';
  return pm ? 'afternoon' : 'morning';
}

/* ---------- lune ---------- */
export const MOON_NAMES = ['Nouvelle lune', 'Premier croissant', 'Premier quartier', 'Lune gibbeuse croissante', 'Pleine lune', 'Lune gibbeuse décroissante', 'Dernier quartier', 'Dernier croissant'];
export function moon(ts: number) {
  const jd = ts / 864e5 + 2440587.5; const age = norm((jd - 2451550.1) / 29.530588853, 1);
  return { age, illum: (1 - Math.cos(2 * Math.PI * age)) / 2, name: MOON_NAMES[Math.round(age * 8) % 8] };
}

/* ---------- couleurs du ciel ---------- */
export const hex2 = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const rgb2 = (c: number[]) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a: string, b: string, t: number) => { const x = hex2(a), y = hex2(b); return rgb2(x.map((v, i) => v + (y[i] - v) * t)); };
const KEYS: [number, string, string, string][] = [
  [-18, '#02030c', '#070a20', '#0d0f2e'], [-12, '#070b26', '#141844', '#241f55'], [-6, '#161e55', '#43307a', '#a15a86'], [-1, '#2e3d8c', '#8a5aa0', '#f08a6a'],
  [4, '#4a74cc', '#9fb2dd', '#f7b985'], [12, '#4a8fe6', '#8cc3f0', '#cfe5f6'], [30, '#2d7ddf', '#78b8ec', '#b3d9f4'], [60, '#1f6fd6', '#6aaee8', '#a5d0f0'],
];
export interface Sky { top: string; mid: string; bottom: string; night: number }
export function skyColors(elev: number): Sky {
  const e = Math.max(KEYS[0][0], Math.min(KEYS[KEYS.length - 1][0], elev));
  let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1]; const t = (e - a[0]) / (b[0] - a[0]);
  return { top: mix(a[1], b[1], t), mid: mix(a[2], b[2], t), bottom: mix(a[3], b[3], t), night: Math.max(0, Math.min(1, (-2 - elev) / 14)) };
}

export type SceneId = 'clear' | 'partly' | 'cloudy' | 'fog' | 'rain' | 'storm' | 'snow';
export interface Scene { id: SceneId; cloud: number; rain: number; snow: number; fog: number; storm: boolean }
export const SCENES: { id: SceneId; fr: string }[] = [{ id: 'clear', fr: 'Dégagé' }, { id: 'partly', fr: 'Éclaircies' }, { id: 'cloudy', fr: 'Couvert' }, { id: 'fog', fr: 'Brouillard' }, { id: 'rain', fr: 'Pluie' }, { id: 'storm', fr: 'Orage' }, { id: 'snow', fr: 'Neige' }];
export function sceneOf(id: SceneId, k = 1): Scene {
  const s = Math.max(0.15, Math.min(1, k));
  switch (id) {
    case 'clear': return { id, cloud: 0.04 * s, rain: 0, snow: 0, fog: 0, storm: false };
    case 'partly': return { id, cloud: 0.25 + 0.3 * s, rain: 0, snow: 0, fog: 0, storm: false };
    case 'cloudy': return { id, cloud: 0.55 + 0.4 * s, rain: 0, snow: 0, fog: 0, storm: false };
    case 'fog': return { id, cloud: 0.5, rain: 0, snow: 0, fog: 0.3 + 0.6 * s, storm: false };
    case 'rain': return { id, cloud: 0.8 + 0.2 * s, rain: s, snow: 0, fog: 0.1, storm: false };
    case 'storm': return { id, cloud: 0.95, rain: 0.6 + 0.4 * s, snow: 0, fog: 0.1, storm: true };
    case 'snow': return { id, cloud: 0.8 + 0.2 * s, rain: 0, snow: s, fog: 0.15, storm: false };
  }
}
/** Le temps assombrit et désature le ciel. */
export function weatherSky(sky: Sky, sc: Scene): Sky {
  const day = 1 - sky.night; const grey = (c: string, g: number) => { const [r, gg, b] = hex2(c); const l = (r + gg + b) / 3; return mix(c, rgb2([l * g, l * g * 1.02, l * g * 1.08]), Math.min(1, sc.cloud * 0.75 + sc.fog * 0.25)); };
  const dark = sc.storm ? 0.62 : sc.rain > 0 ? 0.8 : 1; const dk = (c: string) => mix(c, '#05060f', (1 - dark) * day);
  return { top: dk(grey(sky.top, 0.9)), mid: dk(grey(sky.mid, 1)), bottom: dk(grey(sky.bottom, 1.08)), night: sky.night };
}
