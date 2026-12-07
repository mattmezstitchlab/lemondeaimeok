import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BedDouble, Bus, Castle, Church, DoorOpen, Flag, Landmark, MapPin, Minus, PartyPopper, ParkingSquare, Plane, Plus, Sparkles, TrainFront, TreePine, UtensilsCrossed, Home, Check, LocateFixed } from 'lucide-react';
import { MAX_Z, MIN_Z, TILE, project, tileUrl, unproject, boundsOf, fitView, distM } from '../lib/worldmap';
import type { VenueCat } from '../lib/types';
import type { PosState } from '../lib/world';
import { POS_COLOR } from '../lib/world';

export const CAT_ICON: Record<VenueCat, typeof MapPin> = { home: Home, townhall: Landmark, church: Church, secular: Sparkles, estate: Castle, hall: PartyPopper, garden: TreePine, parking: ParkingSquare, station: TrainFront, airport: Plane, lodging: BedDouble, restaurant: UtensilsCrossed, shuttle: Bus, meeting: Flag, service: DoorOpen, other: MapPin };
export interface View { lat: number; lng: number; zoom: number }
export interface MMarker { id: string; lat: number; lng: number; kind: 'venue' | 'person' | 'me'; label?: string; sub?: string; color: string; photo?: string; initial?: string; cat?: VenueCat; state?: PosState; selected?: boolean; z?: number; acc?: number | null; dim?: boolean }
export interface MRoute { id: string; pts: [number, number][]; kind: 'planned' | 'computed'; color: string; flow?: boolean; label?: string; strong?: boolean; dot?: { lat: number; lng: number; color: string } }

/* ---------------- caméra : déplacements animés ---------------- */
export function useCamera(initial: View) {
  const [view, setViewState] = useState<View>(initial); const raf = useRef(0); const cur = useRef(view); cur.current = view;
  const setView = useCallback((v: View) => { cancelAnimationFrame(raf.current); setViewState(v); }, []);
  const flyTo = useCallback((to: View, ms = 900) => {
    cancelAnimationFrame(raf.current); const from = cur.current; const z0 = from.zoom; const t0 = performance.now();
    const A = project(from.lat, from.lng, 0), B = project(to.lat, to.lng, 0);
    const step = (n: number) => {
      const p = Math.min(1, (n - t0) / ms); const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const c = unproject(A.x + (B.x - A.x) * e, A.y + (B.y - A.y) * e, 0); setViewState({ lat: c.lat, lng: c.lng, zoom: z0 + (to.zoom - z0) * e });
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    if (ms <= 0) setViewState(to); else raf.current = requestAnimationFrame(step);
  }, []);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return { view, setView, flyTo };
}
export const fitPoints = (pts: { lat: number; lng: number }[], w: number, h: number, pad = 80, maxZ = 16.5): View | null => { const b = boundsOf(pts); if (!b) return null; if (pts.length === 1 || (b.maxLat - b.minLat < 1e-4 && b.maxLng - b.minLng < 1e-4)) return { lat: pts[0].lat, lng: pts[0].lng, zoom: Math.min(maxZ, 15.5) }; return fitView(b, w, h, pad, maxZ); };

interface Props {
  view: View; onView?: (v: View, user: boolean) => void; markers: MMarker[]; routes?: MRoute[]; night: number; gold?: number; tiles: boolean; online?: boolean;
  onMarker?: (m: MMarker) => void; onMapClick?: (lat: number, lng: number) => void; minimal?: boolean; picking?: boolean; onSize?: (w: number, h: number) => void; className?: string; style?: React.CSSProperties; locate?: () => void; label?: string; controlsBottom?: number;
}
const NIGHT_FILTER = 'invert(1) hue-rotate(198deg) brightness(.78) saturate(.5) contrast(.92)';

function Pin({ m, x, y, zoom, onClick }: { m: MMarker; x: number; y: number; zoom: number; onClick?: () => void }) {
  if (m.kind === 'me') return (
    <div className="absolute pointer-events-none" style={{ left: x, top: y, transform: 'translate(-50%,-50%)', zIndex: 60 }}>
      {m.acc != null && m.acc > 0 && <span className="absolute rounded-full" style={{ width: Math.min(160, Math.max(24, (m.acc / (156543 * Math.cos((m.lat * Math.PI) / 180) / Math.pow(2, zoom)))) * 2), height: Math.min(160, Math.max(24, (m.acc / (156543 * Math.cos((m.lat * Math.PI) / 180) / Math.pow(2, zoom)))) * 2), left: '50%', top: '50%', transform: 'translate(-50%,-50%)', background: 'rgba(96,165,250,.18)', border: '1px solid rgba(96,165,250,.5)' }} />}
      <span className="block w-4 h-4 rounded-full relative" style={{ background: '#3b82f6', border: '3px solid #fff', boxShadow: '0 0 0 4px rgba(59,130,246,.35), 0 4px 14px rgba(0,0,0,.45)' }} />
    </div>
  );
  if (m.kind === 'venue') {
    const I = CAT_ICON[m.cat || 'other']; const showLabel = m.selected || zoom >= 13.2; const s = m.selected ? 46 : 38;
    return (
      <button onClick={(e) => { e.stopPropagation(); onClick?.(); }} onPointerDown={(e) => e.stopPropagation()} aria-label={m.label} title={m.label} className="absolute flex flex-col items-center" style={{ left: x, top: y, transform: 'translate(-50%,-100%)', zIndex: m.selected ? 50 : 20, opacity: m.dim ? 0.5 : 1, transition: 'opacity .3s' }}>
        <span className="rounded-full flex items-center justify-center shrink-0" style={{ width: s, height: s, background: m.color, color: '#111', boxShadow: m.selected ? '0 0 0 3px #fff, 0 8px 22px rgba(0,0,0,.55)' : '0 0 0 2.5px rgba(255,255,255,.92), 0 5px 14px rgba(0,0,0,.5)', transition: 'all .25s' }}><I size={m.selected ? 23 : 19} strokeWidth={2.2} /></span>
        <span className="block w-0 h-0" style={{ borderLeft: '6px solid transparent', borderRight: '6px solid transparent', borderTop: '8px solid #fff', marginTop: -1, filter: 'drop-shadow(0 2px 2px rgba(0,0,0,.4))' }} />
        {showLabel && m.label && <span className="mt-1 px-2 py-0.5 rounded-full text-[0.78rem] font-semibold leading-tight max-w-[10.5rem] truncate" style={{ background: 'rgba(5,5,26,.78)', color: '#fff', backdropFilter: 'blur(6px)', boxShadow: '0 2px 10px rgba(0,0,0,.4)' }}>{m.label}</span>}
      </button>
    );
  }
  const st = m.state || 'planned'; const col = POS_COLOR[st]; const size = m.selected ? 58 : 48;
  const ring: React.CSSProperties = st === 'planned' ? { border: `3px dashed ${col}` } : { border: `3.5px solid ${col}` };
  return (
    <button onClick={(e) => { e.stopPropagation(); onClick?.(); }} onPointerDown={(e) => e.stopPropagation()} aria-label={`${m.label} · ${m.sub || ''}`} title={`${m.label} — ${m.sub || ''}`} className="absolute flex flex-col items-center" style={{ left: x, top: y, transform: 'translate(-50%,-50%)', zIndex: (m.z ?? 0) + (m.selected ? 70 : st === 'real' ? 40 : 30) }}>
      <span className="relative block rounded-full" style={{ width: size, height: size, transition: 'all .25s' }}>
        {st === 'real' && <span className="absolute inset-0 rounded-full world-ping" style={{ background: 'rgba(74,222,128,.45)' }} />}
        {m.photo ? <img src={m.photo} alt="" className="relative w-full h-full rounded-full object-cover" style={{ ...ring, opacity: st === 'old' ? 0.78 : st === 'planned' ? 0.9 : 1, filter: st === 'old' ? 'grayscale(.45)' : undefined, boxShadow: '0 5px 16px rgba(0,0,0,.5)' }} />
          : <span className="relative w-full h-full rounded-full flex items-center justify-center font-semibold" style={{ ...ring, background: m.color, color: '#111', fontSize: size * 0.4, boxShadow: '0 5px 16px rgba(0,0,0,.5)', opacity: st === 'old' ? 0.8 : 1 }}>{m.initial || '?'}</span>}
        {st === 'confirmed' && <span className="absolute -right-0.5 -bottom-0.5 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: col, color: '#fff', boxShadow: '0 0 0 2px #05051a' }}><Check size={12} strokeWidth={3.2} /></span>}
        {st === 'real' && <span className="absolute -right-0.5 -bottom-0.5 w-4 h-4 rounded-full" style={{ background: col, boxShadow: '0 0 0 2.5px #05051a' }} />}
        {st === 'old' && <span className="absolute -right-0.5 -bottom-0.5 w-4 h-4 rounded-full" style={{ background: col, boxShadow: '0 0 0 2.5px #05051a' }} />}
      </span>
      {m.selected && m.label && <span className="mt-1 px-2 py-0.5 rounded-full text-[0.78rem] font-semibold whitespace-nowrap" style={{ background: 'rgba(5,5,26,.85)', color: '#fff' }}>{m.label}</span>}
    </button>
  );
}

export const WorldMap = memo(function WorldMap({ view, onView, markers, routes = [], night, gold = 0, tiles, online = true, onMarker, onMapClick, minimal, picking, onSize, className, style, locate, label, controlsBottom }: Props) {
  const ref = useRef<HTMLDivElement>(null); const [size, setSize] = useState({ w: 600, h: 400 }); const ptrs = useRef(new Map<number, { x: number; y: number }>()); const gest = useRef<{ moved: boolean; d0?: number; z0?: number; x0: number; y0: number } | null>(null);
  const [errs, setErrs] = useState(0); const [loaded, setLoaded] = useState(0); const viewRef = useRef(view); viewRef.current = view;
  useEffect(() => { const el = ref.current; if (!el) return; const ro = new ResizeObserver(() => { const r = { w: el.clientWidth, h: el.clientHeight }; setSize(r); onSize?.(r.w, r.h); }); ro.observe(el); const r = { w: el.clientWidth, h: el.clientHeight }; setSize(r); onSize?.(r.w, r.h); return () => ro.disconnect(); }, [onSize]);
  const useTiles = tiles && online && !(errs > 6 && loaded < 2);
  useEffect(() => { if (online) { setErrs(0); setLoaded(0); } }, [online, tiles]);
  const { w, h } = size; const z = view.zoom; const zi = Math.max(MIN_Z, Math.min(MAX_Z, Math.round(z))); const sc = Math.pow(2, z - zi); const c = project(view.lat, view.lng, z); const ci = project(view.lat, view.lng, zi);

  const tileList = useMemo(() => {
    if (!useTiles) return [] as { k: string; x: number; y: number; sx: number; sy: number }[]; const out: { k: string; x: number; y: number; sx: number; sy: number }[] = []; const n = Math.pow(2, zi);
    const x0 = Math.floor((ci.x - w / 2 / sc) / TILE), x1 = Math.floor((ci.x + w / 2 / sc) / TILE), y0 = Math.max(0, Math.floor((ci.y - h / 2 / sc) / TILE)), y1 = Math.min(n - 1, Math.floor((ci.y + h / 2 / sc) / TILE));
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { if (out.length > 90) break; out.push({ k: `${zi}/${tx}/${ty}`, x: ((tx % n) + n) % n, y: ty, sx: w / 2 + (tx * TILE - ci.x) * sc, sy: h / 2 + (ty * TILE - ci.y) * sc }); }
    return out;
  }, [useTiles, zi, Math.round(ci.x), Math.round(ci.y), w, h, sc]); // eslint-disable-line react-hooks/exhaustive-deps
  const layer = (nightLayer: boolean, op: number) => (
    <div className="absolute inset-0 pointer-events-none" style={{ opacity: op, filter: nightLayer ? NIGHT_FILTER : undefined }}>
      {tileList.map((t) => <img key={t.k} src={tileUrl(zi, t.x, t.y)} alt="" draggable={false} onLoad={() => !nightLayer && setLoaded((x) => x + 1)} onError={() => !nightLayer && setErrs((x) => x + 1)} className="absolute select-none" style={{ left: 0, top: 0, width: TILE + 0.6, height: TILE + 0.6, maxWidth: 'none', transform: `translate(${t.sx}px,${t.sy}px) scale(${sc})`, transformOrigin: '0 0' }} />)}
    </div>
  );

  /* fond schématique (hors ligne ou service indisponible) */
  const grid = useMemo(() => {
    if (useTiles) return null; const steps = [0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20];
    const pxPerDeg = (TILE * Math.pow(2, z)) / 360; const step = steps.find((s) => s * pxPerDeg >= 110) || 20; const tl = unproject(c.x - w / 2, c.y - h / 2, z), br = unproject(c.x + w / 2, c.y + h / 2, z);
    const xs: number[] = [], ys: number[] = []; for (let g = Math.ceil(tl.lng / step) * step; g <= br.lng && xs.length < 40; g += step) xs.push(w / 2 + project(0, g, z).x - c.x);
    for (let g = Math.ceil(br.lat / step) * step; g <= tl.lat && ys.length < 40; g += step) ys.push(h / 2 + project(g, 0, z).y - c.y);
    return { xs, ys };
  }, [useTiles, z, c.x, c.y, w, h]);

  /* gestes */
  const apply = (nc: { x: number; y: number }, nz: number, user = true) => { const p = unproject(nc.x, nc.y, nz); onView?.({ lat: Math.max(-84, Math.min(84, p.lat)), lng: ((p.lng + 540) % 360) - 180, zoom: Math.max(MIN_Z, Math.min(MAX_Z, nz)) }, user); };
  const zoomAt = (px: number, py: number, nz: number) => { const v = viewRef.current; nz = Math.max(MIN_Z, Math.min(MAX_Z, nz)); const cc = project(v.lat, v.lng, v.zoom); const wx = cc.x + (px - w / 2), wy = cc.y + (py - h / 2); const k = Math.pow(2, nz - v.zoom); apply({ x: wx * k - (px - w / 2), y: wy * k - (py - h / 2) }, nz); };
  const onDown = (e: React.PointerEvent) => { if (e.button > 0) return; ref.current?.setPointerCapture(e.pointerId); ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); const r = ref.current!.getBoundingClientRect(); gest.current = { moved: false, x0: e.clientX - r.left, y0: e.clientY - r.top, z0: viewRef.current.zoom, d0: ptrs.current.size === 2 ? (() => { const [a, b] = [...ptrs.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y); })() : undefined }; };
  const onMove = (e: React.PointerEvent) => {
    const p = ptrs.current.get(e.pointerId); if (!p || !gest.current) return; const r = ref.current!.getBoundingClientRect(); const v = viewRef.current;
    if (ptrs.current.size === 2) {
      ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); const [a, b] = [...ptrs.current.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); gest.current.moved = true;
      if (gest.current.d0) zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, (gest.current.z0 || v.zoom) + Math.log2(d / gest.current.d0)); return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!gest.current.moved && Math.hypot(e.clientX - r.left - gest.current.x0, e.clientY - r.top - gest.current.y0) < 5) return; gest.current.moved = true;
    const cc = project(v.lat, v.lng, v.zoom); apply({ x: cc.x - dx, y: cc.y - dy }, v.zoom);
  };
  const onUp = (e: React.PointerEvent) => {
    const g = gest.current; ptrs.current.delete(e.pointerId); if (ptrs.current.size === 1 && g) { g.d0 = undefined; g.z0 = viewRef.current.zoom; }
    if (!ptrs.current.size) { if (g && !g.moved && onMapClick) { const v = viewRef.current; const cc = project(v.lat, v.lng, v.zoom); const q = unproject(cc.x + (g.x0 - w / 2), cc.y + (g.y0 - h / 2), v.zoom); onMapClick(q.lat, q.lng); } gest.current = null; }
  };
  useEffect(() => {
    const el = ref.current; if (!el) return; const wheel = (e: WheelEvent) => { e.preventDefault(); const r = el.getBoundingClientRect(); const v = viewRef.current; zoomAt(e.clientX - r.left, e.clientY - r.top, v.zoom - Math.sign(e.deltaY) * Math.min(1, Math.abs(e.deltaY) / 120) * 0.6); };
    el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  /* marqueurs : projection + étalement des personnes au même endroit */
  const placed = useMemo(() => {
    const out: { m: MMarker; x: number; y: number }[] = []; const groups = new Map<string, MMarker[]>();
    for (const m of markers) { const k = `${m.kind}:${m.lat.toFixed(4)},${m.lng.toFixed(4)}`; (groups.get(k) || groups.set(k, []).get(k)!).push(m); }
    for (const list of groups.values()) list.forEach((m, i) => {
      const p = project(m.lat, m.lng, z); let x = w / 2 + p.x - c.x, y = h / 2 + p.y - c.y;
      if (m.kind === 'person' && list.length > 1) { const a = (i / list.length) * Math.PI * 2 - Math.PI / 2; const r = 26 + list.length * 4.2; x += Math.cos(a) * r; y += Math.sin(a) * r - 18; } else if (m.kind === 'person') y -= 30;
      if (x > -120 && x < w + 120 && y > -120 && y < h + 120) out.push({ m, x, y });
    });
    return out.sort((a, b) => a.y - b.y);
  }, [markers, z, c.x, c.y, w, h]);
  const paths = useMemo(() => routes.map((r) => ({ r, d: r.pts.map(([la, ln], i) => { const p = project(la, ln, z); return `${i ? 'L' : 'M'}${(w / 2 + p.x - c.x).toFixed(1)} ${(h / 2 + p.y - c.y).toFixed(1)}`; }).join(''), dot: r.dot ? (() => { const p = project(r.dot.lat, r.dot.lng, z); return { x: w / 2 + p.x - c.x, y: h / 2 + p.y - c.y, color: r.dot.color }; })() : null })), [routes, z, c.x, c.y, w, h]);
  const nOp = Math.max(0, Math.min(1, night));
  const layers = !useTiles ? null : nOp < 0.03 ? layer(false, 1) : nOp > 0.97 ? layer(true, 1) : <>{layer(false, 1)}{layer(true, nOp)}</>;

  return (
    <div ref={ref} className={`overflow-hidden select-none ${className || ''}`} style={{ position: className?.includes('absolute') ? 'absolute' : 'relative', touchAction: 'none', background: nOp > 0.5 ? '#0b0f1f' : '#d9e3ea', cursor: picking ? 'crosshair' : 'grab', ...style }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onDoubleClick={(e) => { const r = ref.current!.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, viewRef.current.zoom + 1); }} role="application" aria-label={label || 'Carte interactive'}>
      {layers}
      {!useTiles && (
        <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden>
          <defs><radialGradient id="wmbg" cx="50%" cy="45%" r="75%"><stop offset="0" stopColor={nOp > 0.5 ? '#16204a' : '#e8eef5'} /><stop offset="1" stopColor={nOp > 0.5 ? '#070a1c' : '#c7d3de'} /></radialGradient></defs>
          <rect width="100%" height="100%" fill="url(#wmbg)" />
          {grid?.xs.map((x, i) => <line key={`x${i}`} x1={x} y1={0} x2={x} y2={h} stroke={nOp > 0.5 ? 'rgba(165,180,252,.14)' : 'rgba(30,41,59,.14)'} />)}{grid?.ys.map((y, i) => <line key={`y${i}`} x1={0} y1={y} x2={w} y2={y} stroke={nOp > 0.5 ? 'rgba(165,180,252,.14)' : 'rgba(30,41,59,.14)'} />)}
        </svg>
      )}
      <div className="absolute inset-0 pointer-events-none" style={{ background: nOp > 0.03 ? `rgba(8,10,40,${0.16 * nOp})` : gold > 0.02 ? `rgba(255,140,70,${0.2 * gold})` : 'transparent', mixBlendMode: gold > 0.02 && nOp < 0.03 ? 'multiply' : 'normal', transition: 'background .8s' }} />
      <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden>
        {paths.map(({ r, d, dot }) => (
          <g key={r.id}>
            <path d={d} fill="none" stroke="rgba(0,0,0,.35)" strokeWidth={r.strong ? 9 : 7} strokeLinecap="round" strokeLinejoin="round" />
            <path d={d} fill="none" stroke={r.color} strokeWidth={r.strong ? 5 : 3.6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={r.kind === 'planned' ? '2 9' : undefined} className={r.flow ? 'world-flow' : undefined} opacity={0.95} />
            {dot && <g><circle cx={dot.x} cy={dot.y} r={13} fill={dot.color} opacity={0.3} className="world-ping-svg" /><circle cx={dot.x} cy={dot.y} r={6.5} fill="#fff" stroke={dot.color} strokeWidth={3} /></g>}
          </g>))}
      </svg>
      {placed.map(({ m, x, y }) => <Pin key={m.id} m={m} x={x} y={y} zoom={z} onClick={() => onMarker?.(m)} />)}
      {!minimal && (
        <div className="absolute right-3 flex flex-col gap-2 z-[80]" style={{ bottom: controlsBottom ?? 130 }} onPointerDown={(e) => e.stopPropagation()}>
          {locate && <button className="btn-round" onClick={locate} aria-label="Ma position"><LocateFixed size={18} /></button>}
          <button className="btn-round" onClick={() => zoomAt(w / 2, h / 2, view.zoom + 1)} aria-label="Zoomer"><Plus size={18} /></button>
          <button className="btn-round" onClick={() => zoomAt(w / 2, h / 2, view.zoom - 1)} aria-label="Dézoomer"><Minus size={18} /></button>
        </div>)}
      {useTiles ? <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="absolute left-2 bottom-1 text-[0.68rem] px-1.5 rounded z-[70]" style={{ background: 'rgba(255,255,255,.75)', color: '#222' }} onPointerDown={(e) => e.stopPropagation()}>© contributeurs OpenStreetMap</a>
        : !minimal && <span className="absolute left-3 top-[5.4rem] text-[0.78rem] px-2.5 py-1 rounded-full z-[70]" style={{ background: 'rgba(5,5,26,.7)', color: '#fff' }}>{!online ? 'Hors connexion · fond schématique' : !tiles ? 'Fond de carte désactivé · vue schématique' : 'Fond de carte indisponible · vue schématique'}</span>}
    </div>
  );
});
export { distM };
