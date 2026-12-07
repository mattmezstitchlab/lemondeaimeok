import { MONTHS, fmt, fmtTime, isoWeek, monthStart, parts, seasonStart, weekStart, yearStart, zoned, dayStart, dayStartPlus } from './tz';

export const SCALES = [
  { id: 0, label: 'Seconde' }, { id: 1, label: 'Minute' }, { id: 2, label: 'Heure' }, { id: 3, label: 'Jour' }, { id: 4, label: 'Semaine' },
  { id: 5, label: 'Mois' }, { id: 6, label: 'Saison' }, { id: 7, label: 'Année' }, { id: 8, label: 'Décennie' }, { id: 9, label: 'Vie' },
];
export interface Tick { t: number; kind: 'major' | 'mid' | 'minor'; label?: string; ghost?: boolean }
export interface Seg { start: number; end: number; label: string }
export interface Span { start: number; end: number; ticks: Tick[]; segs: Seg[]; title: string; subtitle: string; labelMode: 'tick' | 'seg' }

const p2 = (n: number) => String(n).padStart(2, '0');
const short = (ts: number, tz: string, o: Intl.DateTimeFormatOptions) => fmt(ts, tz, o).replace('.', '');
const SEASONS = ['Hiver', 'Printemps', 'Été', 'Automne'];

export function getSpan(scale: number, focus: number, tz: string, ws: 0 | 1, h12 = false, birthYear = 1990): Span {
  const p = parts(focus, tz);
  const ticks: Tick[] = [], segs: Seg[] = [];
  let start = 0, end = 0, title = '', subtitle = '', labelMode: 'tick' | 'seg' = 'tick';
  if (scale === 0) {
    start = Math.floor(focus / 1000) * 1000; end = start + 1000;
    for (let i = 0; i < 100; i++) ticks.push({ t: start + i * 10, kind: i % 10 === 0 ? 'major' : i % 5 === 0 ? 'mid' : 'minor', label: i % 25 === 0 ? p2(i) : undefined });
    for (let i = 0; i < 10; i++) segs.push({ start: start + i * 100, end: start + i * 100 + 100, label: '' });
    title = `${p2(p.h)}:${p2(p.mi)}:${p2(p.s)}`; subtitle = 'une seconde';
  } else if (scale === 1) {
    start = zoned(p.y, p.m, p.d, p.h, p.mi, 0, tz); end = start + 60000;
    for (let i = 0; i < 60; i++) ticks.push({ t: start + i * 1000, kind: i % 5 === 0 ? 'major' : 'minor', label: i % 5 === 0 ? p2(i) : undefined });
    for (let i = 0; i < 12; i++) segs.push({ start: start + i * 5000, end: start + i * 5000 + 5000, label: '' });
    title = `${p2(p.h)}:${p2(p.mi)}`; subtitle = 'une minute';
  } else if (scale === 2) {
    start = zoned(p.y, p.m, p.d, p.h, 0, 0, tz); end = start + 3600000;
    for (let i = 0; i < 60; i++) ticks.push({ t: start + i * 60000, kind: i % 15 === 0 ? 'major' : i % 5 === 0 ? 'mid' : 'minor', label: i % 5 === 0 ? p2(i) : undefined });
    for (let i = 0; i < 12; i++) segs.push({ start: start + i * 300000, end: start + i * 300000 + 300000, label: '' });
    title = `${p2(p.h)} h`; subtitle = short(start, tz, { weekday: 'long', day: 'numeric', month: 'long' });
  } else if (scale === 3) {
    start = dayStart(focus, tz); end = dayStartPlus(focus, 1, tz);
    for (let t = start; t < end; t += 900000) {
      const q = parts(t, tz);
      const hr = q.mi === 0;
      ticks.push({ t, kind: hr ? 'major' : q.mi === 30 ? 'mid' : 'minor', label: hr ? p2(q.h) : undefined });
      if (hr) segs.push({ start: t, end: Math.min(end, t + 3600000), label: p2(q.h) });
    }
    title = fmt(start, tz, { weekday: 'long', day: 'numeric', month: 'long' });
    subtitle = String(p.y);
    const len = (end - start) / 3600000;
    if (Math.abs(len - 24) > 0.01) subtitle += ` · jour de ${len} h (changement d'heure)`;
  } else if (scale === 4) {
    start = weekStart(focus, tz, ws); end = zoned(parts(start, tz).y, parts(start, tz).m, parts(start, tz).d + 7, 0, 0, 0, tz);
    labelMode = 'seg';
    const q = parts(start, tz);
    for (let i = 0; i < 7; i++) {
      const d0 = zoned(q.y, q.m, q.d + i, 0, 0, 0, tz), d1 = zoned(q.y, q.m, q.d + i + 1, 0, 0, 0, tz);
      ticks.push({ t: d0, kind: 'major' });
      for (const h of [6, 12, 18]) ticks.push({ t: zoned(q.y, q.m, q.d + i, h, 0, 0, tz), kind: h === 12 ? 'mid' : 'minor' });
      segs.push({ start: d0, end: d1, label: short(d0, tz, { weekday: 'short' }).toUpperCase() + ' ' + parts(d0, tz).d });
    }
    title = `Semaine ${isoWeek(start, tz)}`;
    subtitle = `${short(start, tz, { day: 'numeric', month: 'short' })} – ${short(end - 1000, tz, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  } else if (scale === 5) {
    start = monthStart(focus, tz); end = monthStart(focus, tz, 1); labelMode = 'seg';
    const q = parts(start, tz);
    for (let t = start, i = 0; t < end && i < 40; i++) {
      const d1 = zoned(q.y, q.m, q.d + i + 1, 0, 0, 0, tz);
      const dd = parts(t, tz);
      ticks.push({ t, kind: dd.dow === ws ? 'mid' : 'major' });
      segs.push({ start: t, end: Math.min(end, d1), label: String(dd.d) });
      t = d1;
    }
    title = fmt(start, tz, { month: 'long' }); subtitle = String(q.y);
  } else if (scale === 6) {
    start = seasonStart(focus, tz); end = seasonStart(focus, tz, 1); labelMode = 'tick';
    const q = parts(start, tz);
    for (let i = 0; i < 3; i++) { const t = zoned(q.y, q.m + i, 1, 0, 0, 0, tz); ticks.push({ t, kind: 'major' }); }
    let ws0 = weekStart(start, tz, ws);
    for (let i = 0; i < 15; i++) {
      const a = Math.max(start, ws0), b = Math.min(end, zoned(parts(ws0, tz).y, parts(ws0, tz).m, parts(ws0, tz).d + 7, 0, 0, 0, tz));
      if (a >= end) break;
      if (a > start) ticks.push({ t: a, kind: 'minor' });
      segs.push({ start: a, end: b, label: '' });
      ws0 = b;
    }
    for (let i = 0; i < 3; i++) { const a = zoned(q.y, q.m + i, 1, 0, 0, 0, tz), b = zoned(q.y, q.m + i + 1, 1, 0, 0, 0, tz); ticks.push({ t: a + (b - a) / 2, kind: 'minor', ghost: true, label: short(a, tz, { month: 'long' }).toUpperCase() }); }
    const si = Math.floor((parts(start, tz).m % 12) / 3);
    title = SEASONS[si]; subtitle = `${q.y}${si === 0 ? '–' + String(q.y + 1).slice(2) : ''}`;
  } else if (scale === 7) {
    start = yearStart(focus, tz); end = yearStart(focus, tz, 1); labelMode = 'seg';
    const q = parts(start, tz);
    for (let i = 0; i < 12; i++) {
      const a = zoned(q.y, i + 1, 1, 0, 0, 0, tz), b = zoned(q.y, i + 2, 1, 0, 0, 0, tz);
      ticks.push({ t: a, kind: 'major' }); segs.push({ start: a, end: b, label: short(a, tz, { month: 'short' }).toUpperCase() });
    }
    for (let t = weekStart(start, tz, ws); t < end; t = zoned(parts(t, tz).y, parts(t, tz).m, parts(t, tz).d + 7, 0, 0, 0, tz)) if (t > start && parts(t, tz).d > 1) ticks.push({ t, kind: 'minor' });
    title = String(q.y); subtitle = 'une année';
  } else if (scale === 8) {
    const y0 = Math.floor(p.y / 10) * 10; start = zoned(y0, 1, 1, 0, 0, 0, tz); end = zoned(y0 + 10, 1, 1, 0, 0, 0, tz); labelMode = 'seg';
    for (let i = 0; i < 10; i++) {
      const a = zoned(y0 + i, 1, 1, 0, 0, 0, tz), b = zoned(y0 + i + 1, 1, 1, 0, 0, 0, tz);
      ticks.push({ t: a, kind: 'major' }); segs.push({ start: a, end: b, label: String(y0 + i) });
      for (let mth = 2; mth <= 12; mth++) ticks.push({ t: zoned(y0 + i, mth, 1, 0, 0, 0, tz), kind: 'minor' });
    }
    title = `${y0}—${y0 + 9}`; subtitle = 'une décennie';
  } else {
    start = zoned(birthYear, 1, 1, 0, 0, 0, tz); end = yearStart(focus, tz, 1);
    title = 'Une vie'; subtitle = `${birthYear} — ${p.y}`;
  }
  return { start, end, ticks, segs, title, subtitle, labelMode };
}

export function stepFocus(scale: number, focus: number, dir: number, tz: string): number {
  const p = parts(focus, tz);
  switch (scale) {
    case 0: return focus + dir * 1000;
    case 1: return focus + dir * 60000;
    case 2: return focus + dir * 3600000;
    case 3: return zoned(p.y, p.m, p.d + dir, p.h, p.mi, p.s, tz);
    case 4: return zoned(p.y, p.m, p.d + 7 * dir, p.h, p.mi, p.s, tz);
    case 5: return zoned(p.y, p.m + dir, Math.min(p.d, 28), 12, 0, 0, tz);
    case 6: return zoned(p.y, p.m + 3 * dir, Math.min(p.d, 28), 12, 0, 0, tz);
    case 7: return zoned(p.y + dir, p.m, Math.min(p.d, 28), 12, 0, 0, tz);
    default: return zoned(p.y + 10 * dir, p.m, Math.min(p.d, 28), 12, 0, 0, tz);
  }
}

export function snapFor(scale: number): number {
  return scale === 2 ? 60000 * 5 : scale === 3 ? 900000 : scale === 4 ? 3600000 : 0;
}
export const clockLabel = (ts: number, tz: string, h12: boolean) => fmtTime(ts, tz, h12);
