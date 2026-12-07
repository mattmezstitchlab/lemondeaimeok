import type { Moment } from './types';
import { parts, zoned } from './tz';

export interface Instance { key: string; id: string; m: Moment; start: number; end: number; recurring: boolean }
const DAY = 864e5;

export function expand(m: Moment, from: number, to: number, tz: string): { start: number; end: number }[] {
  const dur = m.end - m.start;
  const r = m.recurrence;
  if (!r) return m.end > from && m.start < to ? [{ start: m.start, end: m.end }] : [];
  const out: { start: number; end: number }[] = [];
  const p = parts(m.start, tz);
  const iv = Math.max(1, r.interval || 1);
  const until = r.until ?? Infinity;
  const maxCount = r.count ?? Infinity;
  const ex = new Set(m.exdates || []);
  const byday = (r.byday && r.byday.length ? [...r.byday] : [p.dow]).sort((a, b) => a - b);
  let k0 = 0;
  if (!isFinite(maxCount)) {
    const el = Math.max(0, from - dur - m.start);
    if (r.freq === 'daily') k0 = Math.max(0, Math.floor(el / (iv * DAY)) - 2);
    else if (r.freq === 'weekly') k0 = Math.max(0, Math.floor(el / (iv * 7 * DAY)) - 2);
    else if (r.freq === 'monthly') k0 = Math.max(0, Math.floor(el / (iv * 28 * DAY)) - 2);
    else k0 = Math.max(0, Math.floor(el / (iv * 365 * DAY)) - 2);
  }
  let count = 0, guard = 0;
  const cand = (k: number): number[] => {
    if (r.freq === 'daily') return [zoned(p.y, p.m, p.d + k * iv, p.h, p.mi, p.s, tz)];
    if (r.freq === 'weekly') return byday.map((wd) => zoned(p.y, p.m, p.d - p.dow + 7 * iv * k + wd, p.h, p.mi, p.s, tz));
    if (r.freq === 'monthly') {
      const idx = p.m - 1 + iv * k, y = p.y + Math.floor(idx / 12), mo = ((idx % 12) + 12) % 12;
      if (new Date(Date.UTC(y, mo, p.d)).getUTCMonth() !== mo) return [];
      return [zoned(y, mo + 1, p.d, p.h, p.mi, p.s, tz)];
    }
    const y = p.y + iv * k;
    if (new Date(Date.UTC(y, p.m - 1, p.d)).getUTCMonth() !== p.m - 1) return [];
    return [zoned(y, p.m, p.d, p.h, p.mi, p.s, tz)];
  };
  for (let k = k0; guard < 6000; k++, guard++) {
    const cs = cand(k);
    let stop = false;
    for (const s of cs) {
      if (s < m.start - 1000) continue;
      if (s > until || s >= to || count >= maxCount) { stop = true; break; }
      count++;
      if (s + dur > from && !ex.has(s)) out.push({ start: s, end: s + dur });
    }
    if (stop) break;
  }
  return out;
}

export function instancesIn(moments: Moment[], from: number, to: number, tz: string): Instance[] {
  const out: Instance[] = [];
  for (const m of moments) {
    for (const o of expand(m, from, to, tz)) out.push({ key: m.recurrence ? `${m.id}@${o.start}` : m.id, id: m.id, m, start: o.start, end: o.end, recurring: !!m.recurrence });
  }
  return out.sort((a, b) => a.start - b.start || a.end - b.end);
}

export function describeRecurrence(r: NonNullable<Moment['recurrence']>) {
  const days = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
  const n = r.interval > 1 ? `${r.interval} ` : '';
  if (r.freq === 'daily') return r.interval > 1 ? `Tous les ${n}jours` : 'Chaque jour';
  if (r.freq === 'weekly') return `${r.interval > 1 ? `Toutes les ${n}semaines` : 'Chaque semaine'}${r.byday?.length ? ' · ' + r.byday.map((d) => days[d]).join(', ') : ''}`;
  if (r.freq === 'monthly') return r.interval > 1 ? `Tous les ${n}mois` : 'Chaque mois';
  return r.interval > 1 ? `Tous les ${n}ans` : 'Chaque année';
}
