import { memo } from 'react';
import { arcD, pt } from '../lib/geo';
import { fmtTime } from '../lib/tz';
import type { View } from '../lib/preview';

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/* ---------------------------------------------------------------- mini cadran synchronisé */
export const MiniDial = memo(function MiniDial({ size, view, S, E, t, tz, h12, onJump, showProv }: { size: number; view: View; S: number; E: number; t: number; tz: string; h12: boolean; onJump: (t: number) => void; showProv: boolean }) {
  const L = E - S; const ang = (x: number) => clamp(((x - S) / L) * 360, 0, 360);
  const hours: number[] = []; for (let x = Math.ceil(S / 36e5) * 36e5; x <= E; x += 36e5) hours.push(x);
  const lab = L > 14 * 36e5 ? 2 : 1;
  const prov = view.visible.filter((m) => m.ring === 'providers'); const trav = view.visible.filter((m) => m.ring === 'travel'); const prog = view.scenes.filter((m) => (m.ring || 'moments') === 'moments');
  const a = ang(t); const h = pt(448, a);
  return (
    <svg viewBox="-520 -520 1040 1040" width={size} height={size} role="group" aria-label="Cadran synchronisé" style={{ overflow: 'visible' }}>
      <circle r={470} fill="rgba(5,5,26,.42)" stroke="rgba(255,255,255,.28)" strokeWidth={3} />
      {hours.map((x, i) => { const p1 = pt(462, ang(x)), p2 = pt(430, ang(x)), q = pt(500, ang(x)); return <g key={x}><line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#fff" strokeWidth={4} opacity={0.8} />{i % lab === 0 && <text x={q.x} y={q.y} textAnchor="middle" dominantBaseline="central" fontSize={40} fill="#fff" opacity={0.9}>{String(new Date(x).toLocaleTimeString('fr-FR', { timeZone: tz, hour: '2-digit', hour12: false }).slice(0, 2))}</text>}</g>; })}
      {showProv && prov.map((m) => <path key={m.id} d={arcD(300, ang(m.start), Math.max(ang(m.end), ang(m.start) + 1.2))} fill="none" stroke={m.color || '#a5b4fc'} strokeWidth={16} strokeLinecap="round" opacity={m.end <= t ? 0.35 : 0.85} />)}
      {trav.map((m) => <path key={m.id} d={arcD(350, ang(m.start), Math.max(ang(m.end), ang(m.start) + 1.5))} fill="none" stroke={m.color || '#5eead4'} strokeWidth={18} strokeDasharray="12 8" strokeLinecap="round" opacity={m.end <= t ? 0.35 : 0.9} />)}
      {prog.map((m) => { const cur = m.start <= t && t < m.end; return <g key={m.id} role="button" tabIndex={0} aria-label={`${m.title}, ${fmtTime(m.start, tz, h12)}`} onClick={() => onJump(m.start)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onJump(m.start)} style={{ cursor: 'pointer' }}>
        {cur && <path d={arcD(400, ang(m.start), Math.max(ang(m.end), ang(m.start) + 1.5))} fill="none" stroke="#fff" strokeWidth={50} strokeLinecap="round" />}
        <path d={arcD(400, ang(m.start), Math.max(ang(m.end), ang(m.start) + 1.5))} fill="none" stroke={m.color || '#a5b4fc'} strokeWidth={40} strokeLinecap="round" opacity={m.end <= t && !cur ? 0.45 : 1} /><path d={arcD(400, Math.max(0, ang(m.start) - 1), ang(m.end) + 1)} fill="none" stroke="transparent" strokeWidth={60} /></g>; })}
      <line x1={0} y1={0} x2={h.x} y2={h.y} stroke="#fff" strokeWidth={5} opacity={0.9} /><circle cx={h.x} cy={h.y} r={13} fill="#fff" /><circle r={9} fill="#fff" />
    </svg>
  );
});

