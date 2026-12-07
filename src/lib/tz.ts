import { intlLocale } from './i18n';
const cache = new Map<string, Intl.DateTimeFormat>();
function dtf(tz: string) {
  let f = cache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    cache.set(tz, f);
  }
  return f;
}
export interface Parts { y: number; m: number; d: number; h: number; mi: number; s: number; dow: number }
export function parts(ts: number, tz: string): Parts {
  const o: Record<string, number> = {};
  for (const p of dtf(tz).formatToParts(new Date(ts))) if (p.type !== 'literal') o[p.type] = parseInt(p.value, 10);
  const h = o.hour === 24 ? 0 : o.hour;
  return { y: o.year, m: o.month, d: o.day, h, mi: o.minute, s: o.second, dow: new Date(Date.UTC(o.year, o.month - 1, o.day)).getUTCDay() };
}
function offset(ts: number, tz: string) {
  const p = parts(ts, tz);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(ts / 1000) * 1000;
}
/** Wall-clock time in a zone -> timestamp. Month/day overflow is normalised. */
export function zoned(y: number, m: number, d: number, h = 0, mi = 0, s = 0, tz: string): number {
  const guess = Date.UTC(y, m - 1, d, h, mi, s);
  let ts = guess - offset(guess, tz);
  ts = guess - offset(ts, tz);
  return ts;
}
export const dayStart = (ts: number, tz: string) => { const p = parts(ts, tz); return zoned(p.y, p.m, p.d, 0, 0, 0, tz); };
export const addDays = (ts: number, n: number, tz: string) => { const p = parts(ts, tz); return zoned(p.y, p.m, p.d + n, p.h, p.mi, p.s, tz); };
export const dayStartPlus = (ts: number, n: number, tz: string) => { const p = parts(ts, tz); return zoned(p.y, p.m, p.d + n, 0, 0, 0, tz); };
export const weekStart = (ts: number, tz: string, ws: number) => { const p = parts(ts, tz); return zoned(p.y, p.m, p.d - ((p.dow - ws + 7) % 7), 0, 0, 0, tz); };
export const monthStart = (ts: number, tz: string, n = 0) => { const p = parts(ts, tz); return zoned(p.y, p.m + n, 1, 0, 0, 0, tz); };
export const yearStart = (ts: number, tz: string, n = 0) => { const p = parts(ts, tz); return zoned(p.y + n, 1, 1, 0, 0, 0, tz); };
export function seasonStart(ts: number, tz: string, n = 0) {
  const p = parts(ts, tz);
  const idx = Math.floor((p.m % 12) / 3);
  const sm = idx === 0 ? 12 : idx * 3;
  const y = idx === 0 && p.m <= 2 ? p.y - 1 : p.y;
  return zoned(y, sm + 3 * n, 1, 0, 0, 0, tz);
}
export const dayLength = (ts: number, tz: string) => dayStartPlus(ts, 1, tz) - dayStart(ts, tz);

const fcache = new Map<string, Intl.DateTimeFormat>();
export function fmt(ts: number, tz: string, o: Intl.DateTimeFormatOptions) {
  const loc = intlLocale(); const k = loc + tz + JSON.stringify(o);
  let f = fcache.get(k);
  if (!f) { f = new Intl.DateTimeFormat(loc, { timeZone: tz, ...o }); fcache.set(k, f); }
  return f.format(ts);
}
export const fmtTime = (ts: number, tz: string, h12 = false) => fmt(ts, tz, { hour: '2-digit', minute: '2-digit', hour12: h12 });
export const fmtDay = (ts: number, tz: string) => fmt(ts, tz, { weekday: 'long', day: 'numeric', month: 'long' });
export const fmtShort = (ts: number, tz: string) => fmt(ts, tz, { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtLong = (ts: number, tz: string) => fmt(ts, tz, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtDateTime = (ts: number, tz: string, h12 = false) => `${fmtShort(ts, tz)} · ${fmtTime(ts, tz, h12)}`;

const p2 = (n: number) => String(n).padStart(2, '0');
export function toInput(ts: number, tz: string) { const p = parts(ts, tz); return `${p.y}-${p2(p.m)}-${p2(p.d)}T${p2(p.h)}:${p2(p.mi)}`; }
export function fromInput(v: string, tz: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v);
  if (!m) return null;
  return zoned(+m[1], +m[2], +m[3], +m[4], +m[5], 0, tz);
}
export function dur(ms: number) {
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${p2(r)}` : `${h} h`;
}
export function isoWeek(ts: number, tz: string) {
  const p = parts(ts, tz);
  const d = new Date(Date.UTC(p.y, p.m - 1, p.d));
  const n = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - n);
  const y0 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - y0.getTime()) / 864e5 + 1) / 7);
}
export const localTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } };
export function tzList(): string[] {
  try { // @ts-ignore
    const l = Intl.supportedValuesOf?.('timeZone'); if (l?.length) return l;
  } catch { /* ignore */ }
  return ['UTC', 'Europe/Paris', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Asia/Tokyo', 'Asia/Kolkata', 'Australia/Sydney'];
}
export const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
