import type { RingId } from './types';

export const pt = (r: number, a: number) => ({ x: r * Math.sin((a * Math.PI) / 180), y: -r * Math.cos((a * Math.PI) / 180) });
export function arcD(r: number, a0: number, a1: number) {
  if (a1 - a0 >= 359.95) { const p = pt(r, 0), q = pt(r, 180); return `M${p.x} ${p.y}A${r} ${r} 0 1 1 ${q.x} ${q.y}A${r} ${r} 0 1 1 ${p.x} ${p.y}`; }
  const p = pt(r, a0), q = pt(r, a1);
  return `M${p.x.toFixed(2)} ${p.y.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${q.x.toFixed(2)} ${q.y.toFixed(2)}`;
}
/** Same arc, drawn from a1 back to a0 (counter-clockwise) so that text on the bottom half reads upright. */
export function arcRev(r: number, a0: number, a1: number) {
  const p = pt(r, a1), q = pt(r, a0);
  return `M${p.x.toFixed(2)} ${p.y.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 0 ${q.x.toFixed(2)} ${q.y.toFixed(2)}`;
}
export function wedge(r0: number, r1: number, a0: number, a1: number) {
  const p0 = pt(r0, a0), p1 = pt(r1, a0), q1 = pt(r1, a1), q0 = pt(r0, a1);
  const l = a1 - a0 > 180 ? 1 : 0;
  return `M${p0.x} ${p0.y}L${p1.x} ${p1.y}A${r1} ${r1} 0 ${l} 1 ${q1.x} ${q1.y}L${q0.x} ${q0.y}A${r0} ${r0} 0 ${l} 0 ${p0.x} ${p0.y}Z`;
}
export const TIME_IDS: RingId[] = ['seconds', 'minutes', 'hours'];
export interface RingBox { id: RingId; r: number; t: number; kind: 'time' | 'data' }
export const INNER = 180;
export function layoutRings(rings: { id: RingId; on: boolean }[], sel?: RingId | null): RingBox[] {
  const on = rings.filter((r) => r.on);
  const time = TIME_IDS.filter((id) => on.some((r) => r.id === id));
  const data = on.filter((r) => !TIME_IDS.includes(r.id)).map((r) => r.id);
  const out: RingBox[] = [];
  let r = 424;
  for (const id of time) { out.push({ id, r, t: 3, kind: 'time' }); r -= 13; }
  const top = r + 4 - 8;
  const k = data.length;
  if (!k) return out;
  const gap = k > 5 ? 4 : 5;
  const avail = top - INNER - gap * (k - 1);
  const w = (id: RingId) => (id === sel ? (k > 3 ? 4 : 1.6) : 1);
  const total = data.reduce((a, id) => a + w(id), 0);
  let cursor = top;
  data.forEach((id) => {
    const t = Math.min(id === sel ? 104 : 62, (avail * w(id)) / total);
    out.push({ id, r: cursor - t / 2, t, kind: 'data' });
    cursor -= t + gap;
  });
  return out;
}
export const angDiff = (a: number, b: number) => { let d = a - b; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
