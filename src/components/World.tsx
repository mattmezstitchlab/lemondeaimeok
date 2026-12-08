import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Car, Globe2, LayoutGrid, LocateFixed, MapPin, Maximize2, Navigation, Pause, Play, Radar as RadarIcon, Route as RouteIcon, ShieldCheck, Sparkles, Users, X, Share2, ExternalLink, Heart } from 'lucide-react';
import { useApp } from '../lib/store';
import { WorldMap, fitPoints, useCamera, type MMarker } from './WorldMap';
import { mapScene } from '../lib/worldscene';
import { counts, departures, legEnds, modeOf, nextPlace, personPos, worldP, placesOf, POS_COLOR, ago, type AskCtx, type Shared, type WFocus } from '../lib/world';
import { MODES, cachedRoute, distM, externalRoute, fmtDist, project, routeBetween, unproject } from '../lib/worldmap';
import { personaOf, ROLES, span, subjectsFor, viewFor, type PData, type Persona, type Role, type View } from '../lib/preview';
import { MiniDial } from './MiniDial';
import { AssistantPanel, PeoplePanel, PlacesPanel, PlansPanel, PositionPanel, RadarPanel, RidesPanel, TripsPanel, type Drawer, type Me, type WC } from './WorldPanels';
import ProposalModal from './ProposalModal';
import { Avatar } from './Wedding';
import SideRail from './SideRail';
import { useNow } from '../lib/hooks';
import { fmtTime, dur } from '../lib/tz';
import { sunPos } from '../lib/astro';
import type { Moment, Venue } from '../lib/types';

const DARK = { '--bg': '#000000', '--bg2': '#0b0b0b', '--fg': '#f6f5ff', '--ink': '#05051a', '--dim': 'rgba(246,245,255,.74)', '--faint': 'rgba(200,196,255,.16)', '--glass': 'rgba(255,255,255,.09)', '--glass-2': 'rgba(255,255,255,.14)', '--glass-b': 'rgba(255,255,255,.2)', '--glass-hi': 'rgba(255,255,255,.28)' } as React.CSSProperties;
const SPEEDS = [1, 10, 60, 120];
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const RMAP: Record<string, Role> = { couple: 'couple', guest: 'guest', witness: 'witness', family: 'parent' };
const roleOfPerson = (p?: { kind?: string; trade?: string; role?: string }): Role => { if (!p) return 'couple'; if (p.kind === 'provider') { const x = `${p.trade || ''} ${p.role || ''}`; return /photo|vid/i.test(x) ? 'photographer' : /dj|musique|sono/i.test(x) ? 'musician' : /traiteur/i.test(x) ? 'caterer' : /coordination/i.test(x) ? 'coordinator' : 'couple'; } return RMAP[p.kind || ''] || 'couple'; };

export function useServices() {
  const st = useApp((s) => s.settings); const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => { const a = () => setOnline(true), b = () => setOnline(false); window.addEventListener('online', a); window.addEventListener('offline', b); return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b); }; }, []);
  return { osm: st.integrations?.osm !== false, routing: st.integrations?.routing === true, online };
}
function sharedOf(st: ReturnType<typeof useApp.getState>['settings'], info: ReturnType<typeof useApp.getState>['spaceInfo']): Shared[] {
  const out = new Map<string, Shared>();
  for (const sp of st.spaces) { if (!sp.code) continue; for (const m of info[sp.code]?.members || []) { if (!m.loc) continue; const key = m.castId || `${sp.code}:${m.id}`; const cur = out.get(key); if (!cur || m.loc.at > cur.at) out.set(key, { key, name: m.name, color: m.color, castId: m.castId, lat: m.loc.lat, lng: m.loc.lng, acc: m.loc.acc, at: m.loc.at, until: m.until || 0, self: m.self, space: sp.code, spaceName: sp.name }); } }
  return [...out.values()];
}

/* ================================================================ MINI-MONDE (centre du cadran, PREVIEW) */
export function WorldMini({ P, persona, view, t, sim, onOpen, onFocus, label, expand = true }: { P: PData; persona: Persona; view: View; t: number; sim: boolean; onOpen?: () => void; onFocus?: (f: WFocus) => void; label?: string; expand?: boolean }) {
  const st = useApp((s) => s.settings); const info = useApp((s) => s.spaceInfo); const { osm, routing, online } = useServices(); const real = useNow(5000);
  const shared = useMemo(() => sharedOf(st, info), [st, info]); const checkins = st.wedding?.live?.checkins ?? {};
  const wctx = useMemo(() => ({ P, persona, view, t, sim, checkins, shared, moments: P.moments, now: real }), [P, persona, view, Math.floor(t / 30000), sim, checkins, shared, Math.floor(real / 15000)]); // eslint-disable-line react-hooks/exhaustive-deps
  const sc = useMemo(() => mapScene(wctx, { allVenues: false, routed: routing, sim, cap: 4 }), [wctx, routing, sim]);
  const cam = useCamera({ lat: P.loc.lat, lng: P.loc.lng, zoom: 13 }); const size = useRef({ w: 0, h: 0 }); const [sized, setSized] = useState(false); const key = useRef('');
  const onSize = useCallback((w: number, h: number) => { size.current = { w, h }; setSized(w > 0); }, []);
  useEffect(() => { if (!sized || key.current === sc.focusKey) return; const first = !key.current; key.current = sc.focusKey; const v = fitPoints(sc.focus, size.current.w, size.current.h, 36, 16); if (v) cam.flyTo(v, first ? 0 : 900); }, [sc.focusKey, sized]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = view.scenes.find((m) => m.start <= t && t < m.end) || view.visible.find((m) => m.start <= t && t < m.end);
  return (
    <div className="relative w-full h-full">
      <WorldMap view={cam.view} onView={(v) => cam.setView(v)} markers={sc.markers} routes={sc.routes} night={sc.night} gold={sc.gold} tiles={osm} online={online} minimal onSize={onSize} className="absolute inset-0" label={label || 'Carte du moment'} onMapClick={onOpen} onMarker={onFocus ? (m) => { if (m.kind === 'person') onFocus({ personId: m.id.slice(2) }); else if (m.kind === 'venue') onFocus({ venueId: m.id.slice(2), view: 'places' }); } : undefined} />
      {cur && <div className="absolute left-1/2 -translate-x-1/2 top-2 max-w-[86%] px-2.5 py-0.5 rounded-full text-[0.7rem] font-semibold truncate pointer-events-none z-[90]" style={{ background: 'rgba(5,5,26,.78)', color: '#fff' }}>{cur.title}</div>}
      {expand && onOpen && <button onClick={onOpen} className="absolute left-1/2 -translate-x-1/2 bottom-2 z-[90] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[0.72rem] font-semibold" style={{ background: 'rgba(255,255,255,.92)', color: '#05051a' }} aria-label="Agrandir la carte en plein écran"><Maximize2 size={12} />Agrandir</button>}
    </div>
  );
}
/** Remplace l'horloge au centre du cadran. */
export function WorldCenter({ size, ts, sim }: { size: number; ts: number; sim: boolean }) {
  const st = useApp((s) => s.settings); const data = useApp((s) => s.data); const open = useApp((s) => s.openWorld);
  const P = useMemo(() => worldP(data, st, ts), [data, st, Math.floor(ts / 36e5)]); // eslint-disable-line react-hooks/exhaustive-deps
  const persona = useMemo(() => personaOf('couple', null, P as PData), [P]); const view = useMemo(() => viewFor(persona, P as PData), [persona, P]);
  const box = (180 - 14) * 2 * (size / 1000);
  return (
    <div style={{ position: 'absolute', left: (size - box) / 2, top: (size - box) / 2, width: box, height: box, borderRadius: '50%', overflow: 'hidden', boxShadow: '0 0 0 3px rgba(255,255,255,.25), 0 0 40px rgba(124,92,255,.5)' }} aria-label="THE WORLD : carte du moment">
      {P && <WorldMini P={P} persona={persona} view={view} t={ts} sim={sim} onOpen={() => open({ t: ts })} onFocus={(f) => open({ t: ts, focus: f })} />}
    </div>
  );
}

/* ================================================================ ÉCRAN THE WORLD */
function DrawerShell({ title, kicker, onClose, side, children }: { title: string; kicker: string; onClose: () => void; side: boolean; children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: side ? 0 : 40, x: side ? 40 : 0 }} animate={{ opacity: 1, y: 0, x: 0 }} exit={{ opacity: 0, y: side ? 0 : 40, x: side ? 40 : 0 }} transition={{ type: 'spring', stiffness: 280, damping: 30 }}
      className={`page glass-strong fixed z-30 flex flex-col shadow-2xl ${side ? 'right-4 top-4 bottom-4 w-[470px] rounded-3xl' : 'inset-x-0 bottom-0 max-h-[76vh] rounded-t-[2rem]'}`} role="dialog" aria-label={title}>
      <div className="px-5 pt-4 pb-2.5 flex items-start gap-3"><div className="flex-1 min-w-0"><div className="kicker">{kicker}</div><h2 className="serif text-[1.45rem] leading-tight">{title}</h2></div><button className="btn-round" onClick={onClose} aria-label="Fermer"><X size={19} /></button></div>
      <div className="flex-1 overflow-y-auto px-5 pb-8">{children}</div>
    </motion.div>
  );
}
const DOCK: { id: Exclude<Drawer, null>; label: string; Icon: typeof MapPin; wedOnly?: boolean }[] = [
  { id: 'places', label: 'Lieux', Icon: MapPin }, { id: 'people', label: 'Personnes', Icon: Users }, { id: 'trips', label: 'Trajets', Icon: RouteIcon }, { id: 'radar', label: 'Radar', Icon: RadarIcon },
  { id: 'plans', label: 'Plans', Icon: LayoutGrid, wedOnly: true }, { id: 'rides', label: 'Covoiturage', Icon: Car }, { id: 'assistant', label: 'Assistant', Icon: Sparkles }, { id: 'position', label: 'Ma position', Icon: Share2 },
];
const TITLES: Record<Exclude<Drawer, null>, [string, string]> = { places: ['Lieux', 'Chaque lieu a une histoire'], people: ['Personnes', 'Qui est où, et pourquoi on le sait'], trips: ['Trajets & logistique', 'Heures de départ et incompatibilités'], radar: ['Radar', 'Autour de vous, positions autorisées'], plans: ['Plan intérieur', 'Distinct de la carte GPS'], rides: ['Covoiturage', 'Acceptation mutuelle'], assistant: ['Assistant WORLD', 'Il respecte les permissions'], position: ['Partager ma position', 'Volontaire, temporaire, révocable'] };

export default function WorldScreen() {
  const A = useApp.getState; const st = useApp((s) => s.settings); const data = useApp((s) => s.data); const info = useApp((s) => s.spaceInfo); const share = useApp((s) => s.share); const proposal = useApp((s) => s.proposal);
  const jumpInit = useRef(useApp.getState().worldJump).current; const { osm, routing, online } = useServices(); const real = useNow(1000);
  const wed = st.universe === 'wedding' && !!st.wedding; const W = wed ? st.wedding : undefined;
  useEffect(() => { if (useApp.getState().worldJump) useApp.setState({ worldJump: null }); }, []);
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = rootRef.current; const sibs = [...(el?.parentElement?.children || [])].filter((c) => c !== el && !c.hasAttribute('aria-live')); sibs.forEach((c) => c.setAttribute('inert', '')); return () => sibs.forEach((c) => c.removeAttribute('inert')); }, []);
  const [win, setWin] = useState({ w: window.innerWidth, h: window.innerHeight }); useEffect(() => { const f = () => setWin({ w: window.innerWidth, h: window.innerHeight }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);

  const anchor = jumpInit?.t ?? (W ? W.date : Date.now());
  const P = useMemo(() => worldP(data, st, anchor) as PData, [data, st, anchor]);
  const [role, setRole] = useState<Role>(() => roleOfPerson(wed ? (st.castId ? Object.values(useApp.getState().data.people).find((p) => p.id === st.castId) : undefined) : undefined)); const [subj, setSubj] = useState<string | null>(wed ? st.castId || null : null); const [pMenu, setPMenu] = useState(false);
  const persona = useMemo(() => personaOf(role, subj, P), [role, subj, P]); const view = useMemo(() => viewFor(persona, P), [persona, P]); const [S, E] = useMemo(() => span(view, P), [view, P]);

  /* horloge : réelle ou simulée (toujours distinguée) */
  const inWin = real >= S - 3 * 36e5 && real <= E + 3 * 36e5; const [modeS, setModeS] = useState<'real' | 'sim' | null>(jumpInit?.t != null ? 'sim' : null); const mode = modeS ?? (!wed || inWin ? 'real' : 'sim');
  const [simT, setSimT] = useState<number | null>(jumpInit?.t ?? null); const [playing, setPlaying] = useState(false); const [speed, setSpeed] = useState(60);
  const t = mode === 'real' ? real : clamp(simT ?? S, S, E); const sim = mode === 'sim';
  useEffect(() => { if (!playing || !sim) return; let last = performance.now(); const id = setInterval(() => { const n = performance.now(); const dt = n - last; last = n; setSimT((x) => { const nx = (x ?? S) + dt * speed; if (nx >= E) { setPlaying(false); return E; } return nx; }); }, 100); return () => clearInterval(id); }, [playing, sim, speed, S, E]);
  const jump = useCallback((x: number) => { setModeS('sim'); setSimT(clamp(x, S, E)); }, [S, E]);

  /* données */
  const allMoments = useMemo(() => Object.values(data.moments).filter((m) => (m.universe || 'life') === (wed ? 'wedding' : 'life') && m.owner === 'me'), [data.moments, wed]);
  const checkins = W?.live?.checkins ?? {}; const shared = useMemo(() => sharedOf(st, info), [st, info]);
  const places = placesOf(st); const setPlaces = (v: Venue[]) => { if (wed && W) A().setSettings({ wedding: { ...W, venues: v } }); else A().setSettings({ places: v }); };
  const spaces = useMemo(() => st.spaces.filter((s) => s.code).map((s) => ({ code: s.code as string, name: s.name })), [st.spaces]);

  /* ma position réelle (opt-in) */
  const [me, setMe] = useState<Me | null>(null); const [locBusy, setLocBusy] = useState(false); const [locErr, setLocErr] = useState(''); const watch = useRef<number | null>(null);
  const locate = useCallback((fly = false) => {
    if (!navigator.geolocation) { setLocErr('La géolocalisation n’est pas disponible sur cet appareil.'); return; } setLocBusy(true); setLocErr('');
    navigator.geolocation.getCurrentPosition((p) => { const m = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Number.isFinite(p.coords.accuracy) ? p.coords.accuracy : null, at: Date.now() }; setMe(m); setLocBusy(false); if (fly) { setFollow(false); cam.flyTo(shift({ lat: m.lat, lng: m.lng, zoom: 15.5 }), 800); }
      if (watch.current == null) watch.current = navigator.geolocation.watchPosition((q) => setMe({ lat: q.coords.latitude, lng: q.coords.longitude, acc: Number.isFinite(q.coords.accuracy) ? q.coords.accuracy : null, at: Date.now() }), () => undefined, { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 }); },
    (e) => { setLocBusy(false); setLocErr(e.code === 1 ? 'Position refusée : autorisez la géolocalisation dans votre navigateur.' : 'Position indisponible pour le moment.'); }, { enableHighAccuracy: true, timeout: 15000 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => () => { if (watch.current != null) navigator.geolocation.clearWatch(watch.current); }, []);
  const myPos: Me | null = me ?? (share?.last ? { lat: share.last.lat, lng: share.last.lng, acc: share.last.acc, at: share.last.at } : null);

  const wctx: AskCtx = useMemo(() => ({ P, persona, view, t, sim, checkins, shared, moments: allMoments, now: real, me: myPos, routing }), [P, persona, view, Math.floor(t / 15000), sim, checkins, shared, allMoments, Math.floor(real / 5000), myPos, routing]); // eslint-disable-line react-hooks/exhaustive-deps

  /* routes réelles préchargées (service activé uniquement) */
  const [rv, setRv] = useState(0); const legSig = view.visible.filter((m) => m.ring === 'travel').map((m) => `${m.id}${modeOf(m)}${m.fromVenue}${m.toVenue}`).join();
  useEffect(() => { if (!routing || !online) return; let off = false; (async () => { for (const l of view.visible.filter((m) => m.ring === 'travel')) { if (off) return; const { a, b } = legEnds(l, P.venues); if (!a || !b || cachedRoute(a, b, modeOf(l)) !== undefined) continue; try { await routeBetween(a, b, modeOf(l)); } catch { return; } if (off) return; setRv((x) => x + 1); await new Promise((r) => setTimeout(r, 150)); } })(); return () => { off = true; }; }, [routing, online, legSig]); // eslint-disable-line react-hooks/exhaustive-deps

  /* sélection, tiroirs, caméra */
  const [barH, setBarH] = useState(120); const roRef = useRef<ResizeObserver | null>(null); const barRef = useCallback((el: HTMLDivElement | null) => { roRef.current?.disconnect(); if (!el) return; const ro = new ResizeObserver(() => setBarH(el.offsetHeight)); ro.observe(el); setBarH(el.offsetHeight); roRef.current = ro; }, []);
  const barHRef = useRef(barH); barHRef.current = barH;
  const [drawer, setDrawer] = useState<Drawer>(null); const [selVenue, setSelVenue] = useState<string | null>(jumpInit?.focus?.venueId ?? null); const [selPerson, setSelPerson] = useState<string | null>(null); const [selLeg, setSelLeg] = useState<string | null>(null);
  const [extra, setExtra] = useState<{ pts: [number, number][]; label: string } | null>(null); const [planFocus, setPlanFocus] = useState<{ planId?: string; zoneId?: string }>();
  const [pick, setPick] = useState<((la: number, ln: number) => void) | null>(null); const [follow, setFollow] = useState(true); const [where, setWhere] = useState(false);
  const side = win.w >= 1100 && !!drawer; const mobile = win.w < 640;
  const scene = useMemo(() => mapScene(wctx, { allVenues: true, selVenue, selPerson, routed: routing, sim, me: myPos, cap: 6, dimOthers: true, selLeg }), [wctx, selVenue, selPerson, routing, sim, myPos, selLeg, rv]);
  const routes = useMemo(() => (extra ? [...scene.routes, { id: 'extra', pts: extra.pts, kind: 'computed' as const, color: '#60a5fa', strong: true, label: extra.label }] : scene.routes), [scene.routes, extra]);
  const cam = useCamera({ lat: P.loc.lat, lng: P.loc.lng, zoom: places.length ? 11 : 5 }); const size = useRef({ w: 0, h: 0 }); const [sized, setSized] = useState(false); const keyRef = useRef('');
  const onSize = useCallback((w: number, h: number) => { size.current = { w, h }; setSized(w > 0); }, []);
  const shift = useCallback((v: { lat: number; lng: number; zoom: number }) => { const dy = (barHRef.current - 84) / 2; const c = project(v.lat, v.lng, v.zoom); const n = unproject(c.x, c.y + dy, v.zoom); return { ...v, lat: n.lat, lng: n.lng }; }, []);
  const fit = useCallback((ms = 900) => { const pts = scene.focus.length ? scene.focus : places.map((v) => ({ lat: v.lat, lng: v.lng })); const v = fitPoints(pts, size.current.w, Math.max(160, size.current.h - barHRef.current - 84), mobile ? 40 : 80, 16.5); if (v) cam.flyTo(shift(v), ms); }, [scene.focus, places, mobile]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!sized || !follow || selVenue || selPerson) return; if (keyRef.current === scene.focusKey) return; const first = !keyRef.current; keyRef.current = scene.focusKey; fit(first ? 0 : 900); }, [scene.focusKey, sized, follow]); // eslint-disable-line react-hooks/exhaustive-deps
  const flyPoint = useCallback((la: number, ln: number, z = 16) => { setFollow(false); cam.flyTo(shift({ lat: la, lng: ln, zoom: z }), 800); }, [cam, shift]);
  const flyVenue = useCallback((id: string) => { const v = places.find((x) => x.id === id); if (v) { setFollow(false); cam.flyTo(shift({ lat: v.lat, lng: v.lng, zoom: 16 }), 800); if (mobile) setDrawer(null); } }, [places, cam, mobile, shift]);
  const sel = (p: { venue?: string | null; person?: string | null; leg?: string | null }) => { if ('venue' in p) setSelVenue(p.venue ?? null); if ('person' in p) setSelPerson(p.person ?? null); if ('leg' in p) setSelLeg(p.leg ?? null); };
  const open = (d: Drawer) => setDrawer(d);
  const applyFocus = useCallback((f: WFocus) => {
    if (f.t != null) jump(f.t); if (f.legId) setSelLeg(f.legId); if (f.venueId) setSelVenue(f.venueId);
    if (f.view === 'plans') { setPlanFocus({ planId: f.planId, zoneId: f.zoneId }); setDrawer('plans'); return; }
    if (f.view && f.view !== 'map') { setDrawer(f.view); return; }
    if (f.personId) { setSelPerson(f.personId); if (drawer !== 'assistant') setDrawer('people'); const p = P.people.find((x) => x.id === f.personId); const pp = p ? personPos(wctx, p) : null; if (pp?.lat != null) flyPoint(pp.lat, pp.lng as number, 16); return; }
    if (f.venueId) flyVenue(f.venueId);
  }, [jump, P.people, wctx, flyPoint, flyVenue, drawer]);
  useEffect(() => { const f = jumpInit?.focus; if (f) setTimeout(() => applyFocus(f), 60); const h = () => setWhere(true); document.addEventListener('world:wherenow', h); return () => document.removeEventListener('world:wherenow', h); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key !== 'Escape' || useApp.getState().proposal) return; const el = e.target as HTMLElement; if (el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return; if (pick) setPick(null); else if (pMenu) setPMenu(false); else if (where) setWhere(false); else if (drawer) setDrawer(null); else A().closeWorld(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [pick, pMenu, where, drawer, A]);
  const close = () => A().closeWorld();

  const wc: WC = { st, data, P, W, wed, persona, view, role, setRole, subj, setSubj, t, sim, now: real, wctx, me: myPos, locate: () => locate(false), locBusy, locErr, routing, osm, online, rv, bumpRoutes: () => setRv((x) => x + 1), places, setPlaces, selVenue, selPerson, selLeg, sel, flyVenue, flyPoint, jump, close, open, applyFocus, startPick: (cb) => { setPick(() => cb); setDrawer(null); }, allMoments, shared, spaces, setExtra, planFocus };

  const cnt = useMemo(() => counts(wctx), [wctx, rv]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = view.scenes.find((m) => m.start <= t && t < m.end) || view.visible.find((m) => m.start <= t && t < m.end && (m.ring || 'moments') === 'moments'); const T = (x: number) => fmtTime(x, P.tz, P.hour12);
  const np = useMemo(() => nextPlace(wctx, myPos), [wctx, myPos]); const dep = np ? departures(P, view, 'car', role).find((d) => d.to.id === np.moment.id) : undefined;
  const subjects = subjectsFor(role, P);
  const routeNow = async (v: Venue) => { if (!myPos) { locate(false); return; } try { const mode = distM(myPos, v) < 1800 ? 'walk' : 'car'; const r = await routeBetween(myPos, v, mode); if (r) { setExtra({ pts: r.pts, label: `${r.min} min` }); setFollow(false); const pts = r.pts.map(([la, ln]) => ({ lat: la, lng: ln })); const fv = fitPoints(pts, size.current.w, Math.max(160, size.current.h - barHRef.current - 84), 80, 16.5); if (fv) cam.flyTo(shift(fv), 900); setRv((x) => x + 1); } else A().toast('Aucun itinéraire trouvé.', { essential: true }); } catch { A().toast('Service d’itinéraires indisponible.', { essential: true }); } };
  const onMarker = (m: MMarker) => { if (m.kind === 'venue') { setSelVenue(m.id.slice(2)); setSelPerson(null); setDrawer('places'); } else if (m.kind === 'person') { setSelPerson(m.id.slice(2)); setDrawer('people'); } };

  return (
    <motion.div ref={rootRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="fixed inset-0 z-[58] overflow-hidden select-none" style={{ ...DARK, background: '#05051a', color: '#fff' }} role="dialog" aria-label="THE WORLD">
      <div className="absolute inset-y-0 left-0" style={{ right: side ? 490 : 0, transition: 'right .4s cubic-bezier(.2,.8,.2,1)' }}>
        <WorldMap view={cam.view} onView={(v, user) => { cam.setView(v); if (user) setFollow(false); }} markers={scene.markers} routes={routes} night={scene.night} gold={scene.gold} tiles={osm} online={online} onMarker={onMarker} picking={!!pick} onMapClick={pick ? (la, ln) => { pick(la, ln); setPick(null); } : undefined} onSize={onSize} locate={() => locate(true)} controlsBottom={barH + 14} className="absolute inset-0" label="Carte THE WORLD" />
        <div className="absolute inset-x-0 top-0 h-24 pointer-events-none" style={{ background: 'linear-gradient(rgba(5,5,26,.75), transparent)' }} />
        <div className="absolute inset-x-0 bottom-0 pointer-events-none" style={{ height: barH + 60, background: 'linear-gradient(transparent, rgba(5,5,26,.85))' }} />
      </div>

      {/* haut gauche */}
      <div className="absolute z-20 left-3 sm:left-5 top-3 sm:top-4 flex flex-col gap-2 items-start" style={{ maxWidth: side ? 'calc(100% - 760px)' : mobile ? 'calc(100% - 70px)' : 'calc(100% - 280px)' }}>
        <div className="flex items-center gap-2 flex-wrap">
          <button className="btn-round shrink-0" onClick={close} aria-label="Quitter THE WORLD"><X size={19} /></button>
          <button className="chip font-semibold tracking-widest" onClick={() => A().setLanding(true)} aria-label="AIME · retour à l’accueil">AIME®</button>
          <span className="glass rounded-full pl-3 pr-4 py-2 inline-flex items-center gap-2 text-[0.92rem] font-semibold tracking-[.12em]"><Globe2 size={17} style={{ color: '#a9b8ff' }} />THE WORLD</span>
          {sim ? <span className="glass rounded-full pl-3 pr-3.5 py-2 text-[0.84rem] font-semibold inline-flex items-center gap-2 tabular-nums"><span className="w-2 h-2 rounded-full pulse-now" style={{ background: '#fbbf24' }} /><span className="tracking-[.08em]">SIMULATION</span><span className="font-normal">{T(t)}</span><span className="hidden sm:inline font-normal opacity-60">· heure réelle {T(real)}</span></span>
            : <span className="glass rounded-full pl-3 pr-3.5 py-2 text-[0.84rem] font-semibold inline-flex items-center gap-2 tabular-nums"><span className="w-2 h-2 rounded-full" style={{ background: '#4ade80' }} /><span className="tracking-[.08em]">HEURE RÉELLE</span><span className="font-normal">{T(t)}</span></span>}
          {P.demo && !mobile && <span className="badge" style={{ color: '#fff', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.45)' }}>mariage fictif · démonstration</span>}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Affichages de la carte">
          <button className="chip" onClick={() => { close(); A().setWorld(!A().world); }}>Basculer la carte au centre</button>
          {st.universe === 'wedding' && <button className="chip" onClick={() => { close(); A().setPanel('map'); }}>Gérer les lieux</button>}
        </div>
        {!mobile && <div className="glass rounded-2xl px-3 py-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[0.76rem]" aria-label="Légende">
          <span className="inline-flex items-center gap-1.5"><i className="w-3 h-3 rounded-full" style={{ background: POS_COLOR.real }} />Réelle ({cnt.real})</span><span className="inline-flex items-center gap-1.5"><i className="w-3 h-3 rounded-full" style={{ background: POS_COLOR.old }} />Ancienne ({cnt.old})</span><span className="inline-flex items-center gap-1.5"><i className="w-3 h-3 rounded-full border-2 border-dashed" style={{ borderColor: POS_COLOR.planned }} />Lieu prévu ({cnt.planned})</span><span className="inline-flex items-center gap-1.5"><i className="w-3 h-3 rounded-full" style={{ background: POS_COLOR.confirmed }} />Confirmée ({cnt.confirmed})</span>
          <span className="inline-flex items-center gap-1.5"><svg width="22" height="6"><line x1="0" y1="3" x2="22" y2="3" stroke="#fff" strokeWidth="3" strokeDasharray="2 5" strokeLinecap="round" /></svg>Trajet prévu</span><span className="inline-flex items-center gap-1.5"><svg width="22" height="6"><line x1="0" y1="3" x2="22" y2="3" stroke="#60a5fa" strokeWidth="3" strokeLinecap="round" /></svg>Itinéraire calculé</span></div>}
      </div>
      {/* haut droite : perspective */}
      {wed && <div className="absolute z-20 right-3 sm:right-5 top-3 sm:top-4" style={{ marginRight: side ? 490 : 0, transition: 'margin .4s' }}>
        <button onClick={() => setPMenu(!pMenu)} className="glass rounded-full pl-1.5 pr-1.5 sm:pr-4 py-1.5 flex items-center gap-2.5 text-left" aria-expanded={pMenu} aria-label="Changer de point de vue">
          {persona.subject ? <Avatar p={persona.subject} size={mobile ? 38 : 34} /> : <Heart size={20} className="mx-2.5 sm:mr-0" style={{ color: '#f9a8d4' }} />}
          <span className="leading-tight hidden sm:block"><span className="block text-[0.72rem] uppercase tracking-[.1em] opacity-70">Point de vue</span><span className="block text-[0.95rem] font-medium max-w-[11rem] truncate">{persona.label}</span></span></button>
        <AnimatePresence>{pMenu && <motion.div initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} className="page glass-strong rounded-3xl p-3 mt-2 w-[min(88vw,380px)] absolute right-0 shadow-2xl z-40">
          <div className="grid grid-cols-2 gap-1.5">{ROLES.map((r) => <button key={r.id} onClick={() => { setRole(r.id); setSubj(null); }} aria-pressed={role === r.id} className={`chip !rounded-2xl !py-2.5 text-left ${role === r.id ? 'chip-on' : ''}`} disabled={r.id !== 'couple' && !subjectsFor(r.id, P).length}><div className="font-medium text-[0.95rem]">{r.label}</div></button>)}</div>
          <p className="text-[0.88rem] mt-2 px-1" style={{ color: 'var(--dim)' }}>{ROLES.find((r) => r.id === role)?.hint} La carte n’affiche que ce que cette perspective peut voir.</p>
          {subjects.length > 1 && <div className="mt-2 flex flex-wrap gap-2 max-h-40 overflow-y-auto">{subjects.map((p) => <button key={p.id} onClick={() => { setSubj(p.id); setPMenu(false); }} title={p.company || p.name} className="rounded-full" aria-label={p.company || p.name} style={{ boxShadow: persona.subject?.id === p.id ? '0 0 0 3px #fff' : undefined }}><Avatar p={p} size={44} /></button>)}</div>}
          <button className="btn-solid w-full mt-3" onClick={() => setPMenu(false)}>Voir le monde ainsi</button></motion.div>}</AnimatePresence>
      </div>}

      {pick && <div className="absolute z-30 left-1/2 -translate-x-1/2 top-20 glass-strong rounded-full pl-5 pr-2 py-2 flex items-center gap-3"><MapPin size={18} style={{ color: '#fcd34d' }} /><span className="text-[0.98rem]">Touchez la carte pour choisir la position</span><button className="btn-ghost !py-1.5" onClick={() => setPick(null)}>Annuler</button></div>}
      {extra && <div className="absolute z-20 left-1/2 -translate-x-1/2 top-[4.4rem] glass rounded-full pl-4 pr-2 py-1.5 flex items-center gap-3 text-[0.9rem]"><span className="w-6 h-[3px] rounded" style={{ background: '#60a5fa' }} />Itinéraire calculé · {extra.label}<button className="btn-ghost !py-1 !px-3" onClick={() => setExtra(null)}>Effacer</button></div>}
      {!follow && !pick && <button className="absolute z-20 left-3 sm:left-5 glass rounded-full px-3.5 py-2 text-[0.88rem] font-medium inline-flex items-center gap-2" style={{ bottom: barH + 14 + (win.w >= 1100 ? 0 : 0) }} onClick={() => { setFollow(true); setSelVenue(null); setSelPerson(null); keyRef.current = ''; fit(); }}><Navigation size={15} />Suivre l’action</button>}

      {/* mini cadran synchronisé */}
      {win.w >= 1100 && !side && <div className="absolute z-10" style={{ left: 72, bottom: barH + 64 }}><MiniDial size={176} view={view} S={S} E={E} t={t} tz={P.tz} h12={P.hour12} onJump={jump} showProv /></div>}

      {/* « Où dois-je aller maintenant ? » */}
      <AnimatePresence>{where && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className="absolute z-30 left-0 flex justify-center px-3 pointer-events-none" style={{ right: side ? 490 : 0, bottom: barH + 14, transition: 'right .4s' }}>
         <div className="glass-strong rounded-3xl p-4 space-y-2.5 pointer-events-auto w-full" style={{ maxWidth: 560 }} role="dialog" aria-label="Où dois-je aller maintenant ?">
          <div className="flex items-center gap-2"><Navigation size={18} style={{ color: '#a9b8ff' }} /><b className="flex-1">Où dois-je aller maintenant ?</b><button className="opacity-70 hover:opacity-100" onClick={() => setWhere(false)} aria-label="Fermer"><X size={18} /></button></div>
          {np ? <>
            <div><div className="serif text-[1.5rem] leading-tight">{np.venue.name}</div><div className="text-[0.98rem]">« {np.moment.title} » · <b className="tabular-nums">{T(np.moment.start)}</b>{np.moment.start > t ? ` · dans ${dur(np.moment.start - t)}` : ' · en cours'}{np.venue.address ? <span style={{ color: 'var(--dim)' }}> · {np.venue.address}</span> : null}</div></div>
            <div className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>{myPos ? <>Vous en êtes à <b style={{ color: '#fff' }}>{fmtDist(distM(myPos, np.venue))}</b> à vol d’oiseau (position relevée {ago(real - myPos.at)}).</> : 'Votre position n’est pas connue : autorisez-la pour obtenir la distance réelle.'}{dep?.depart != null && <> Départ recommandé : <b style={{ color: '#fff' }}>{T(dep.depart)}</b> ({Math.round((dep.dur as number) / 60000)} min, {dep.src === 'route' ? 'calculé' : 'simulé au programme'}).</>}</div>
            <div className="flex flex-wrap gap-2"><button className="btn-solid" onClick={() => { flyVenue(np.venue.id); setSelVenue(np.venue.id); setWhere(false); }}><MapPin size={15} className="inline mr-1.5 -mt-0.5" />Voir sur la carte</button>
              {routing ? <button className="btn-ghost" onClick={() => void routeNow(np.venue)}>{myPos ? 'Itinéraire' : 'Autoriser ma position'}</button> : null}
              <a className="btn-ghost inline-flex items-center gap-1.5" href={externalRoute(myPos, np.venue, 'car')} target="_blank" rel="noreferrer">Itinéraire dans Google Maps<ExternalLink size={12} /></a></div>
            {!routing && <p className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>Itinéraire intégré : activez le service dans Réglages › Intégrations.</p>}
          </> : <p className="text-[0.98rem]">Aucun lieu à venir dans votre programme ({persona.label}).</p>}
         </div>
        </motion.div>)}</AnimatePresence>

      {/* barre d'outils verticale (ordinateur) */}
      {!mobile && <SideRail z={52} panel={null} items={[
        { g: 'Aller', i: Navigation, l: 'Où dois-je aller maintenant ?', on: where, f: () => setWhere(!where) },
        ...DOCK.filter((d) => !d.wedOnly || wed).map((d) => ({ g: 'Outils', i: d.Icon, l: d.label, on: drawer === d.id, f: () => setDrawer(drawer === d.id ? null : d.id) })),
      ]} />}

      {/* bas : dock + lecteur */}
      <div ref={barRef} className="absolute z-20 bottom-0 left-0 md:left-12 px-2 sm:px-5 pb-2 sm:pb-4 pt-2 space-y-2" style={{ right: side ? 490 : 0, transition: 'right .4s cubic-bezier(.2,.8,.2,1)' }}>
        <div className="flex items-center gap-2 mx-auto md:hidden" style={{ maxWidth: 1180 }}>
          <button className="rounded-full px-4 py-2.5 text-[0.92rem] font-semibold inline-flex items-center gap-2 shrink-0" style={{ background: 'var(--fg)', color: 'var(--ink)' }} onClick={() => setWhere(!where)}><Navigation size={16} /><span className={side ? 'hidden' : 'hidden sm:inline'}>Où dois-je aller maintenant ?</span><span className={side ? '' : 'sm:hidden'}>Où aller ?</span></button>
          <div className="glass rounded-full p-1 flex gap-0.5 overflow-x-auto no-scrollbar min-w-0" role="toolbar" aria-label="Outils THE WORLD">
            {DOCK.filter((d) => !d.wedOnly || wed).map((d) => { const on = drawer === d.id; return <button key={d.id} onClick={() => setDrawer(on ? null : d.id)} aria-pressed={on} aria-label={d.label} title={d.label} className="shrink-0 rounded-full px-3 py-2 inline-flex items-center gap-1.5 text-[0.86rem] font-medium" style={{ background: on ? '#fff' : 'transparent', color: on ? '#05051a' : '#fff' }}><d.Icon size={17} /><span className={on ? '' : 'hidden xl:inline'}>{d.label}</span></button>; })}
          </div>
        </div>
        <div className="glass-strong rounded-[1.6rem] px-3 sm:px-5 py-3 space-y-2 mx-auto" style={{ maxWidth: 1180 }}>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">{view.scenes.length === 0 && <span className="text-[0.9rem] opacity-70 px-2">{wed ? 'Aucune scène dans cette perspective.' : 'Aucun moment ce jour-là. Associez un lieu à vos moments pour les voir ici.'}</span>}{view.scenes.map((m) => { const on = cur?.id === m.id; return <button key={m.id} onClick={() => { jump(m.start); if (m.venueId) { setFollow(true); setSelVenue(null); keyRef.current = ''; } }} aria-pressed={on} className="shrink-0 rounded-full px-3 py-1.5 text-[0.82rem] sm:text-[0.88rem] font-medium whitespace-nowrap" style={{ background: on ? '#fff' : 'var(--glass-2)', color: on ? '#05051a' : '#fff' }}><span className="tabular-nums opacity-80 mr-1.5">{T(m.start)}</span>{m.title.length > 24 ? `${m.title.slice(0, 23)}…` : m.title}</button>; })}</div>
          <input type="range" className="hl-range w-full" min={S} max={E} step={60000} value={Math.round(t / 60000) * 60000} onChange={(e) => jump(+e.target.value)} aria-label="Curseur temporel" aria-valuetext={T(t)} />
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <button className="btn-round" style={{ background: '#fff', color: '#05051a' }} onClick={() => { if (!sim) { jump(t); setPlaying(true); } else setPlaying(!playing); }} aria-label={playing ? 'Pause' : 'Lecture en simulation'} title="Animer les trajets prévus (simulation)">{playing ? <Pause size={19} /> : <Play size={19} />}</button>
            <div className="flex gap-1">{SPEEDS.map((v) => <button key={v} onClick={() => setSpeed(v)} aria-pressed={speed === v} className="rounded-full px-2.5 py-1.5 text-[0.82rem] font-semibold tabular-nums" style={{ background: speed === v ? '#fff' : 'var(--glass-2)', color: speed === v ? '#05051a' : '#fff' }}>×{v}</button>)}</div>
            <div className="flex rounded-full p-0.5 ml-1" style={{ background: 'var(--glass-2)' }} role="tablist" aria-label="Horloge">{([['real', 'Réel'], ['sim', 'Simulation']] as const).map(([id, l]) => <button key={id} role="tab" aria-selected={mode === id} disabled={id === 'real' && wed && !inWin} title={id === 'real' && wed && !inWin ? 'Le jour J est dans le futur : utilisez la simulation' : undefined} onClick={() => { setModeS(id); if (id === 'real') setPlaying(false); else setSimT(clamp(real, S, E)); }} className="px-3 py-1.5 rounded-full text-[0.84rem] font-medium disabled:opacity-40" style={{ background: mode === id ? '#fff' : 'transparent', color: mode === id ? '#05051a' : '#fff' }}>{l}</button>)}</div>
            {cur && <span className="hidden md:inline text-[0.88rem] ml-auto truncate max-w-[22rem]" style={{ color: 'var(--dim)' }}><ShieldCheck size={14} className="inline mr-1 -mt-0.5" />{cur.title}{P.venues.find((v) => v.id === cur.venueId) ? ` · ${P.venues.find((v) => v.id === cur.venueId)?.name}` : ''}</span>}
          </div>
          {sim && <p className="text-[0.76rem]" style={{ color: 'var(--dim)' }}>Simulation : les trajets animés sont <b>prévus</b>, pas des déplacements réels. Les positions réelles ne sont jamais animées.</p>}
        </div>
      </div>

      <AnimatePresence>{drawer && (
        <DrawerShell key={drawer} side={win.w >= 1100} title={TITLES[drawer][0]} kicker={TITLES[drawer][1]} onClose={() => setDrawer(null)}>
          {drawer === 'places' && <PlacesPanel c={wc} />}{drawer === 'people' && <PeoplePanel c={wc} />}{drawer === 'trips' && <TripsPanel c={wc} />}{drawer === 'radar' && <RadarPanel c={wc} />}
          {drawer === 'plans' && <PlansPanel c={wc} />}{drawer === 'rides' && <RidesPanel c={wc} />}{drawer === 'assistant' && <AssistantPanel c={wc} />}{drawer === 'position' && <PositionPanel c={wc} />}
        </DrawerShell>)}</AnimatePresence>
      {proposal && <ProposalModal />}
    </motion.div>
  );
}
export type { Moment };
