/* Météo réelle via Open-Meteo (sans clé, sans compte). Géocodage Open-Meteo. Rien n'est envoyé à d'autres services. */
import { zoned } from './tz';
import type { SceneId } from './astro';

export interface Hour { t: number; temp: number; code: number; cloud: number; pop: number; wind: number }
export interface WxDay { source: 'forecast' | 'archive' | 'none'; hours: Hour[]; note: string }
export interface Place { name: string; sub: string; lat: number; lng: number; tz: string }

const cache = new Map<string, { at: number; v: WxDay }>();
const p2 = (n: number) => String(n).padStart(2, '0');
export const ymd = (y: number, m: number, d: number) => `${y}-${p2(m)}-${p2(d)}`;

export function sceneFromCode(code: number, cloud: number): { id: SceneId; k: number } {
  if (code >= 95) return { id: 'storm', k: 0.9 };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { id: 'snow', k: code === 75 || code === 86 ? 1 : 0.6 };
  if ([45, 48].includes(code)) return { id: 'fog', k: 0.8 };
  if ((code >= 51 && code <= 57) || (code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { id: 'rain', k: code >= 65 || code === 82 || code === 63 ? 0.85 : 0.45 };
  if (code === 3 || cloud > 85) return { id: 'cloudy', k: 0.8 };
  if (code === 2 || cloud > 40) return { id: 'partly', k: 0.6 };
  return { id: 'clear', k: 0.5 };
}
export const WMO_FR: Record<number, string> = { 0: 'Ciel dégagé', 1: 'Plutôt dégagé', 2: 'Éclaircies', 3: 'Couvert', 45: 'Brouillard', 48: 'Brouillard givrant', 51: 'Bruine légère', 53: 'Bruine', 55: 'Bruine dense', 61: 'Pluie faible', 63: 'Pluie', 65: 'Forte pluie', 71: 'Neige faible', 73: 'Neige', 75: 'Forte neige', 77: 'Grésil', 80: 'Averses', 81: 'Averses fortes', 82: 'Averses violentes', 85: 'Averses de neige', 86: 'Fortes averses de neige', 95: 'Orage', 96: 'Orage et grêle', 99: 'Orage violent' };
export const wmo = (c: number) => WMO_FR[c] ?? (c >= 95 ? WMO_FR[95] : c >= 80 ? WMO_FR[80] : c >= 71 ? WMO_FR[73] : c >= 61 ? WMO_FR[63] : c >= 51 ? WMO_FR[53] : WMO_FR[2]);

async function get(url: string): Promise<unknown> {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 9000);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.json(); } finally { clearTimeout(tm); }
}
interface OM { hourly?: { time: string[]; temperature_2m: (number | null)[]; weathercode: (number | null)[]; cloudcover: (number | null)[]; precipitation_probability?: (number | null)[]; precipitation?: (number | null)[]; windspeed_10m: (number | null)[] } }
function parse(j: OM, tz: string, archive: boolean): Hour[] {
  const h = j.hourly; if (!h) return [];
  return h.time.map((s, i) => { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(s) as RegExpExecArray; return {
    t: zoned(+m[1], +m[2], +m[3], +m[4], +m[5], 0, tz), temp: h.temperature_2m[i] ?? NaN, code: h.weathercode[i] ?? 0, cloud: h.cloudcover[i] ?? 0,
    pop: archive ? ((h.precipitation?.[i] ?? 0) > 0.1 ? 100 : 0) : h.precipitation_probability?.[i] ?? 0, wind: h.windspeed_10m[i] ?? 0,
  }; }).filter((x) => Number.isFinite(x.temp));
}
/** date : AAAA-MM-JJ. Prévision (aujourd'hui −5 j … +15 j), sinon archives. Hors plage : aucune donnée, pas d'invention. */
export async function weatherDay(lat: number, lng: number, date: string, tz: string, todayYmd: string): Promise<WxDay> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)},${date},${tz}`; const c = cache.get(key);
  if (c && Date.now() - c.at < 20 * 60000) return c.v;
  const days = Math.round((Date.parse(date + 'T12:00:00Z') - Date.parse(todayYmd + 'T12:00:00Z')) / 864e5);
  const fields = 'temperature_2m,weathercode,cloudcover,windspeed_10m';
  let v: WxDay;
  if (days > 15) v = { source: 'none', hours: [], note: 'Pas de prévision au-delà de 15 jours.' };
  else if (days >= -5) {
    const j = (await get(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=${fields},precipitation_probability&start_date=${date}&end_date=${date}&timezone=${encodeURIComponent(tz)}`)) as OM;
    v = { source: 'forecast', hours: parse(j, tz, false), note: 'Prévision Open-Meteo' };
  } else {
    const j = (await get(`https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lng}&hourly=${fields},precipitation&start_date=${date}&end_date=${date}&timezone=${encodeURIComponent(tz)}`)) as OM;
    v = { source: 'archive', hours: parse(j, tz, true), note: 'Observations passées Open-Meteo' };
  }
  if (!v.hours.length && v.source !== 'none') v = { source: 'none', hours: [], note: 'Aucune donnée disponible pour ce jour.' };
  cache.set(key, { at: Date.now(), v }); return v;
}
/** Même jour, un an plus tôt : repère climatique, jamais présenté comme une prévision. */
export async function lastYear(lat: number, lng: number, date: string, tz: string, todayYmd: string): Promise<WxDay> {
  const y = +date.slice(0, 4) - 1; const d2 = `${y}-${date.slice(5)}`;
  const r = await weatherDay(lat, lng, d2, tz, todayYmd);
  return { ...r, note: `Même jour en ${y} (archives, pas une prévision)` };
}
export async function geocode(q: string, lang: string): Promise<Place[]> {
  const j = (await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=${lang}&format=json`)) as { results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number; timezone?: string }[] };
  return (j.results || []).map((r) => ({ name: r.name, sub: [r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lng: r.longitude, tz: r.timezone || 'UTC' }));
}

const TZ_LOC: Record<string, [string, number, number]> = {
  'Europe/Paris': ['Paris', 48.8566, 2.3522], 'Europe/London': ['Londres', 51.5072, -0.1276], 'Europe/Berlin': ['Berlin', 52.52, 13.405], 'Europe/Madrid': ['Madrid', 40.4168, -3.7038], 'Europe/Rome': ['Rome', 41.9028, 12.4964],
  'Europe/Lisbon': ['Lisbonne', 38.7223, -9.1393], 'Europe/Brussels': ['Bruxelles', 50.8503, 4.3517], 'Europe/Zurich': ['Zurich', 47.3769, 8.5417], 'Europe/Amsterdam': ['Amsterdam', 52.3676, 4.9041], 'Europe/Athens': ['Athènes', 37.9838, 23.7275],
  'Europe/Istanbul': ['Istanbul', 41.0082, 28.9784], 'Europe/Moscow': ['Moscou', 55.7558, 37.6173], 'America/New_York': ['New York', 40.7128, -74.006], 'America/Chicago': ['Chicago', 41.8781, -87.6298], 'America/Los_Angeles': ['Los Angeles', 34.0522, -118.2437],
  'America/Toronto': ['Toronto', 43.6532, -79.3832], 'America/Montreal': ['Montréal', 45.5017, -73.5673], 'America/Sao_Paulo': ['São Paulo', -23.5558, -46.6396], 'America/Mexico_City': ['Mexico', 19.4326, -99.1332], 'Africa/Casablanca': ['Casablanca', 33.5731, -7.5898],
  'Africa/Algiers': ['Alger', 36.7538, 3.0588], 'Africa/Tunis': ['Tunis', 36.8065, 10.1815], 'Africa/Dakar': ['Dakar', 14.7167, -17.4677], 'Africa/Cairo': ['Le Caire', 30.0444, 31.2357], 'Africa/Johannesburg': ['Johannesburg', -26.2041, 28.0473],
  'Asia/Dubai': ['Dubaï', 25.2048, 55.2708], 'Asia/Kolkata': ['New Delhi', 28.6139, 77.209], 'Asia/Shanghai': ['Shanghai', 31.2304, 121.4737], 'Asia/Tokyo': ['Tokyo', 35.6762, 139.6503], 'Asia/Seoul': ['Séoul', 37.5665, 126.978], 'Asia/Singapore': ['Singapour', 1.3521, 103.8198],
  'Australia/Sydney': ['Sydney', -33.8688, 151.2093], 'Pacific/Auckland': ['Auckland', -36.8485, 174.7633], 'UTC': ['Greenwich', 51.4769, 0],
};
export interface Loc { name: string; lat: number; lng: number; approx?: boolean }
export function defaultLoc(tz: string): Loc {
  const r = TZ_LOC[tz]; if (r) return { name: r[0], lat: r[1], lng: r[2] };
  const off = (() => { try { const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(new Date()).find((x) => x.type === 'timeZoneName')?.value || 'GMT'; const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(p); return m ? (m[1] === '-' ? -1 : 1) * (+m[2] + (+m[3] || 0) / 60) : 0; } catch { return 0; } })();
  return { name: tz.split('/').pop()?.replace(/_/g, ' ') || tz, lat: 40, lng: off * 15, approx: true };
}
