import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, FastForward, GitBranch, Heart, Link2, MapPin, Maximize2, Minimize2, Music2, Pause, Pencil, Play, Rewind, Send, Share2, SkipBack, SkipForward, Sparkles, Sun, Sunrise, Sunset, Users, Volume2, VolumeX, X, Check, ListChecks, Clock } from 'lucide-react';
import { useApp, wedDefaults } from '../lib/store';
import { SkyScene } from './Sky';
import ProposalModal from './ProposalModal';
import { moon, mix, PHASES, phaseAt, SCENES, sceneOf, skyColors, sunPos, weatherSky, type SceneId } from '../lib/astro';
import { answer, buildPData, elevAt, getDrafts, guestCount, insights, lightOf, lightQuality, narration, overlay, personaOf, photoAdvice, PHASE_ADJ, ROLES, scenePeople, sceneAt, setDrafts, span, subjectsFor, viewFor, type Act, type Ctx, type Draft, type PData, type Persona, type Role, type SceneState, type View } from '../lib/preview';
import { arcD, pt } from '../lib/geo';
import { dayStart, fmtLong, fmtTime, dur } from '../lib/tz';
import { calendarDayDistance } from '../lib/dream';
import { findConflicts, resolveConflict } from '../lib/engine';
import { newMoment, type Conflict, type Moment, type Person } from '../lib/types';
import { setPad, stopPad } from '../lib/sound';
import { EditPanel, SharePanel, WhatIfPanel } from './PreviewPanels';
import { MiniDial } from './MiniDial';
import { WorldMini } from './World';
import { TrackListen, Chip as SChip } from './SoundCore';
import SceneChip from './SceneChip';
import { deck } from '../lib/deck';
import { CUE_KIND, CUE_STATUS, cueTracks, playableTrack } from '../lib/soundtrack';
import { worldAnswer, type AskCtx } from '../lib/world';
import { ReplayLayer } from './ReplayLayer';
import { together, togetherText } from '../lib/forever';

const DARK = { '--bg': '#000000', '--bg2': '#0b0b0b', '--fg': '#f6f5ff', '--ink': '#05051a', '--dim': 'rgba(246,245,255,.74)', '--faint': 'rgba(200,196,255,.16)', '--glass': 'rgba(255,255,255,.09)', '--glass-2': 'rgba(255,255,255,.14)', '--glass-b': 'rgba(255,255,255,.2)', '--glass-hi': 'rgba(255,255,255,.28)' } as React.CSSProperties;
const SPEEDS = [1, 10, 60, 120];
const CHORDS = [[130.81, 196, 261.63, 329.63], [110, 164.81, 220, 277.18], [146.83, 220, 293.66, 369.99], [123.47, 185, 246.94, 311.13]];
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
const shadow = '0 2px 40px rgba(0,0,0,.45)';

export interface PanelCtx { scene: Moment | null; t: number; P: PData; jump: (t: number) => void; setWx: (w: SceneId | null) => void; close: () => void }
export interface OwnerBits {
  conflicts: Conflict[]; pending: string[]; draft: Draft | null; panels: { edit: (c: PanelCtx) => React.ReactNode; whatif: (c: PanelCtx) => React.ReactNode; share: (c: PanelCtx) => React.ReactNode };
  onResolve: (c: Conflict) => void; onPhoto: (s: number, e: number) => void; onSync: (k: 'dial' | 'live' | 'sky', t: number) => void; onWorld: (t: number, focus?: import('../lib/world').WFocus) => void; onValidate: () => void; onOriginal: () => void;
}
type DrawerId = null | 'assistant' | 'edit' | 'whatif' | 'share' | 'light' | 'more';
interface Msg { from: 'me' | 'ai'; text: string; act?: Act }

function Avatar({ p, size = 60, ring }: { p: Pick<Person, 'name' | 'photo' | 'color'>; size?: number; ring?: boolean }) {
  const st: React.CSSProperties = { width: size, height: size, boxShadow: ring ? `0 0 0 2.5px rgba(255,255,255,.9), 0 8px 24px rgba(0,0,0,.4)` : '0 6px 18px rgba(0,0,0,.35)' };
  return p.photo ? <img src={p.photo} alt={p.name} loading="lazy" className="rounded-full object-cover shrink-0" style={st} /> : <span className="rounded-full flex items-center justify-center shrink-0 font-semibold" style={{ ...st, background: p.color, color: '#111', fontSize: size * 0.4 }}>{p.name[0]}</span>;
}
function Drawer({ title, kicker, onClose, side, children }: { title: string; kicker: string; onClose: () => void; side: boolean; children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: side ? 0 : 40, x: side ? 40 : 0 }} animate={{ opacity: 1, y: 0, x: 0 }} exit={{ opacity: 0, y: side ? 0 : 40, x: side ? 40 : 0 }} transition={{ type: 'spring', stiffness: 280, damping: 30 }}
      className={`page glass-strong fixed z-30 flex flex-col shadow-2xl ${side ? 'right-4 top-4 bottom-4 w-[470px] rounded-3xl' : 'inset-x-0 bottom-0 max-h-[78vh] rounded-t-[2rem]'}`} role="dialog" aria-label={title}>
      <div className="px-6 pt-5 pb-3 flex items-start gap-3"><div className="flex-1 min-w-0"><div className="kicker">{kicker}</div><h2 className="serif text-[1.55rem] leading-tight">{title}</h2></div><button className="btn-round" onClick={onClose} aria-label="Fermer"><X size={19} /></button></div>
      <div className="flex-1 overflow-y-auto px-6 pb-8 space-y-4">{children}</div>
    </motion.div>
  );
}

/* ---------------------------------------------------------------- l'expérience */
export function Film({ P, readOnly, onClose, owner }: { P: PData; readOnly: boolean; onClose: () => void; owner?: OwnerBits }) {
  const tz = P.tz, h12 = P.hour12; const T = (x: number) => fmtTime(x, tz, h12);
  const rootRef = useRef<HTMLDivElement>(null); const [barH, setBarH] = useState(0); const roRef = useRef<ResizeObserver | null>(null);
  const barRef = useCallback((el: HTMLDivElement | null) => { roRef.current?.disconnect(); if (!el) return; const ro = new ResizeObserver(() => setBarH(el.offsetHeight)); ro.observe(el); setBarH(el.offsetHeight); roRef.current = ro; }, []);
  const [win, setWin] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => { const f = () => setWin({ w: window.innerWidth, h: window.innerHeight }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  useEffect(() => { const el = rootRef.current; const sibs = [...(el?.parentElement?.children || [])].filter((c) => c !== el && !c.hasAttribute('aria-live')); sibs.forEach((c) => c.setAttribute('inert', '')); return () => sibs.forEach((c) => c.removeAttribute('inert')); }, []);

  /* perspective */
  const [role, setRole] = useState<Role>('couple'); const [subj, setSubj] = useState<string | null>(null); const [pMenu, setPMenu] = useState(false);
  const persona: Persona = useMemo(() => personaOf(role, subj, P), [role, subj, P]);
  const view = useMemo(() => viewFor(persona, P), [persona, P]);
  const st0 = useApp((s) => s.settings); const [mini, setMini] = useState<'map' | 'dial'>('map');
  const [S, E] = useMemo(() => span(view, P), [view, P]);
  const light = useMemo(() => lightOf(P), [P]);
  const dawn = Math.min(light.times.sunrise ? light.times.sunrise - 35 * 60000 : S, S);

  /* temps */
  /* Un replay ne se présente pas : il commence au film. L'intro reste pour la simulation. */
  const [stage, setStage] = useState<'intro' | 'film'>(P.replay ? 'film' : 'intro'); const [step, setStep] = useState(P.replay ? 2 : 0);
  /* Au replay, on se pose à la première scène plutôt qu'au lever du soleil :
     on ouvre sur ce qui a eu lieu, pas sur une journée vide. */
  const [t, setT] = useState(P.replay ? (view.scenes[0]?.start ?? S) : dawn); const [playing, setPlaying] = useState<boolean>(!!P.replay); const [speed, setSpeed] = useState(60); const [dir, setDir] = useState<1 | -1>(1);
  const [drawer, setDrawer] = useState<DrawerId>(null); const [wx, setWx] = useState<SceneId>('clear'); const [wxK, setWxK] = useState(0.7);
  const pendingProposal = useApp((s) => s.proposal); const proposalOpen = !!owner && !!pendingProposal;
  const running = stage === 'film' && playing && !drawer && !proposalOpen;
  const startFilm = useCallback(() => { setT(S); setStage('film'); setPlaying(true); setSpeed(60); setDir(1); }, [S]);
  useEffect(() => {
    if (stage !== 'intro') return; const a = setTimeout(() => setStep(1), 2400), b = setTimeout(() => setStep(2), 5200);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [stage]);
  useEffect(() => {
    if (stage !== 'intro' || step < 2) return; let raf = 0; const t0 = performance.now(); const D = 7000; const from = dawn;
    const loop = (n: number) => { const p = clamp((n - t0) / D, 0, 1); setT(from + (S - from) * ease(p)); if (p < 1) raf = requestAnimationFrame(loop); else startFilm(); };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [stage, step]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!running) return; let last = performance.now();
    const id = setInterval(() => { const n = performance.now(); const dt = n - last; last = n; setT((x) => { const nx = x + dir * dt * speed; if (nx >= E) { setPlaying(false); return E; } if (nx <= S) { setPlaying(false); return S; } return nx; }); }, 100);
    return () => clearInterval(id);
  }, [running, dir, speed, S, E]);
  useEffect(() => { if (stage === 'film') setT((x) => clamp(x, S, E)); }, [S, E, stage]);
  const jump = useCallback((x: number) => setT(clamp(x, S, E)), [S, E]);

  /* ui qui s'efface */
  const [ui, setUi] = useState(true); const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wake = useCallback(() => { setUi(true); clearTimeout(idle.current); idle.current = setTimeout(() => setUi(false), 3600); }, []);
  useEffect(() => { wake(); return () => clearTimeout(idle.current); }, [wake]);
  const showUi = ui || !running || !!drawer || pMenu;

  /* plein écran */
  const [fs, setFs] = useState(false);
  useEffect(() => { const f = () => setFs(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => { document.removeEventListener('fullscreenchange', f); if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); }; }, []);
  const toggleFs = () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); else void rootRef.current?.requestFullscreen?.().catch(() => undefined); };

  /* scène */
  const ss: SceneState = useMemo(() => sceneAt(view, t), [view, t]);
  const idx = ss.main ? view.scenes.findIndex((m) => m.id === ss.main!.id) : -1;
  const sun = sunPos(t, P.loc.lat, P.loc.lng); const ph = phaseAt(sun.elev, t, light.times.noon); const phName = PHASES.find((p) => p.id === ph)?.fr || '';
  const people = useMemo(() => scenePeople(P, persona, ss, t, view), [P, persona, ss.main?.id, ss.kind, view, Math.floor(t / 60000)]); // eslint-disable-line react-hooks/exhaustive-deps
  const conflicts = owner?.conflicts ?? []; const ctx: Ctx = { P, t, persona, st: ss, v: view, conflicts: persona.flags.conflicts ? conflicts : [], draft: owner?.draft?.name, pending: owner?.pending, weather: owner?.draft?.wx || wx };
  const line = narration(ctx);
  const chipInfos = useMemo(() => {
    const out: { text: string; alert?: boolean }[] = []; const m0 = ss.main; const ALERT = /^(Attention|Ce changement|Brouillon)/;
    if (m0 && persona.flags.conflicts) for (const x of conflicts.filter((c) => c.a === m0.id || c.b === m0.id || (c.at < m0.end && (c.end ?? c.at + 15 * 60000) > m0.start)).slice(0, 2)) out.push({ text: x.message.replace(/[«»]/g, '').replace(/\s+/g, ' '), alert: true });
    if (ALERT.test(line) && !out.length) out.push({ text: line.replace(/^Attention : /, ''), alert: true });
    if (m0 && ss.kind === 'scene') out.push({ text: `Jusqu’à ${T(m0.end)}` });
    if (ss.next && (ss.kind === 'scene' || ss.kind === 'gap')) out.push({ text: `${ss.kind === 'gap' ? 'Dans ' + Math.max(1, Math.round((ss.next.start - t) / 60000)) + ' min' : 'Ensuite'} : ${ss.next.title} · ${T(ss.next.start)}` });
    if (ss.also.length) out.push({ text: `En parallèle : ${ss.also.map((x) => x.title).join(' · ')}` });
    if (!ALERT.test(line) && m0 && !line.startsWith(m0.title) && ss.kind !== 'gap' && ss.kind !== 'before' && ss.kind !== 'after') out.push({ text: line });
    if (ss.kind === 'before' || ss.kind === 'after' || ss.kind === 'travel') out.push({ text: line });
    return out;
  }, [line, ss, t, conflicts, persona.flags.conflicts]); // eslint-disable-line react-hooks/exhaustive-deps
  /* Au replay, ce qui n'est pas prouvé vécu n'est pas raconté (cf. replayHidden). */
  const main = P.replay && ss.main?.replayHidden ? null : ss.main; const venue = P.venues.find((v) => v.id === (main?.venueId ?? ss.next?.venueId));
  const music = main?.music; const guests = main && persona.flags.travel !== undefined ? guestCount(P, main) : 0;
  const equipNames = (main?.equipIds || []).map((id) => P.equipment.find((e) => e.id === id)?.name).filter(Boolean) as string[];
  const doneTasks = main?.tasks.filter((x) => x.done).length ?? 0;
  const photos = (main?.media || []).filter((x) => x.kind === 'photo' && x.url).slice(0, 2);
  const title = ss.kind === 'scene' || ss.kind === 'travel' ? (ss.main as Moment).title : ss.kind === 'before' ? 'Le grand jour commence' : ss.kind === 'gap' ? 'Entre deux moments' : ss.kind === 'after' ? 'La journée s’achève' : 'Rien à vivre ici';
  const bigTime = ss.kind === 'scene' || ss.kind === 'travel' ? (ss.main as Moment).start : t;

  /* ciel */
  const wxId: SceneId = owner?.draft?.wx || wx; const sc = sceneOf(wxId, wxK); const sky = weatherSky(skyColors(sun.elev), sc); const mo = moon(t);
  const hor = 52; const posX = (az: number) => 50 + clamp((az - 70) / 220, 0, 1) * 44; const posY = (el: number) => hor - (Math.max(-8, el) / 68) * (hor - 7);
  const mEl = -sun.elev * 0.9 + 6, mAz = (sun.az + 180) % 360; const gold = Math.max(0, 1 - Math.abs(sun.elev - 1.5) / 9); const day = 1 - sky.night;
  const bg = venue?.photo;
  const days = calendarDayDistance(P.date, Date.now(), tz);

  /* musique : toujours facultative, jamais avant une action volontaire ; la partition du mariage prime sur l'ambiance */
  const [sound, setSound] = useState(false); const audioRef = useRef<HTMLAudioElement | null>(null); const [vol, setVol] = useState(0.8);
  const cue = useMemo(() => view.visible.filter((m) => m.ring === 'soundtrack' && m.sound && m.start <= t && t < m.end).sort((a, b) => b.start - a.start)[0], [view, Math.floor(t / 20000)]); // eslint-disable-line react-hooks/exhaustive-deps
  const cueTrk = useMemo(() => (cue ? cueTracks(cue, P.music) : []), [cue, P.music]); const playUrl = playableTrack(cueTrk.find((x) => playableTrack(x))); const silent = cue?.sound?.kind === 'silence';
  useEffect(() => {
    if (!sound || !running) { stopPad(); audioRef.current?.pause(); deck.pause(); return; }
    if (silent) { stopPad(); audioRef.current?.pause(); deck.pause(); return; }
    if (playUrl) { stopPad(); audioRef.current?.pause(); void deck.play(playUrl, { loop: true, fade: 1000 }); return; }
    if (cue) { stopPad(); audioRef.current?.pause(); deck.pause(); if (cue.sound?.kind !== 'ambience') return; }
    deck.pause();
    if (music?.url) { stopPad(); if (!audioRef.current || audioRef.current.src !== new URL(music.url, location.href).href) { audioRef.current?.pause(); audioRef.current = new Audio(music.url); audioRef.current.loop = true; } audioRef.current.volume = vol; void audioRef.current.play().catch(() => undefined); }
    else { audioRef.current?.pause(); const c = CHORDS[Math.max(0, idx) % 4]; setPad(sun.elev < -6 ? c.map((f) => f / 2) : c); }
  }, [sound, running, music?.url, idx, playUrl, silent, cue?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { deck.setVolume(vol); if (audioRef.current) audioRef.current.volume = vol; }, [vol]);
  useEffect(() => () => { stopPad(); audioRef.current?.pause(); deck.stop(); }, []);

  /* assistant */
  const [msgs, setMsgs] = useState<Msg[]>([]); const [q, setQ] = useState(''); const msgEnd = useRef<HTMLDivElement>(null);
  useEffect(() => { msgEnd.current?.scrollIntoView({ block: 'end' }); }, [msgs, drawer]);
  const runAct = (a?: Act) => {
    if (!a) return;
    if (a.kind === 'jump') jump(a.t); else if (a.kind === 'speed') { setSpeed(a.v); setPlaying(true); setDir(1); } else if (a.kind === 'play') { setPlaying(true); setDir(1); } else if (a.kind === 'pause') setPlaying(false);
    else if (a.kind === 'light') setDrawer('light'); else if (a.kind === 'resolve') owner?.onResolve(a.conflict); else if (a.kind === 'photo') owner?.onPhoto(a.start, a.end); else if (a.kind === 'edit') setDrawer('edit'); else if (a.kind === 'world') owner?.onWorld(t, a.focus);
  };
  const ask = (text: string) => { const s = text.trim(); if (!s) return; const wr = worldAnswer(s, { P, persona, view, t, sim: true, checkins: st0.wedding?.live?.checkins ?? {}, shared: [], moments: P.moments, now: Date.now(), me: null, routing: st0.integrations?.routing === true }); const r = wr ? { text: wr.text, act: owner && wr.focus ? ({ kind: 'world', focus: wr.focus } as Act) : undefined } : answer(s, ctx); setMsgs((m) => [...m, { from: 'me', text: s }, { from: 'ai', text: r.text, act: r.act }]); setQ(''); if (r.act && ['speed', 'play', 'pause'].includes(r.act.kind)) runAct(r.act); };
  const ins = useMemo(() => insights(ctx), [P, t > 0 && Math.floor(t / 300000), persona, conflicts, view]); // eslint-disable-line react-hooks/exhaustive-deps

  /* clavier */
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement; const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
      wake(); if (useApp.getState().proposal) return;
      if (e.key === 'Escape') { if (pMenu) setPMenu(false); else if (drawer) setDrawer(null); else if (!document.fullscreenElement) onClose(); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || stage !== 'film') return;
      if (e.key === ' ') { e.preventDefault(); setPlaying((p) => !p); } else if (e.key === 'ArrowRight') nextScene(); else if (e.key === 'ArrowLeft') prevScene(); else if (e.key === 'f') toggleFs();
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const prevScene = () => { const p = [...view.scenes].reverse().find((m) => m.start < t - 3000); jump(p ? p.start : S); };
  const nextScene = () => { const n = view.scenes.find((m) => m.start > t + 1000); if (n) jump(n.start); };
  const togglePlay = () => { if (t >= E - 1000 && dir === 1) setT(S); if (t <= S + 1000 && dir === -1) setT(E); setPlaying((p) => !p); };
  const rewind = () => { setDir(-1); setPlaying(true); };
  const forward = () => { if (dir === -1) { setDir(1); setPlaying(true); } else { setSpeed(SPEEDS[Math.min(SPEEDS.length - 1, SPEEDS.indexOf(speed) + 1)] || 120); setPlaying(true); } };
  const total = Math.round(((E - S) / 120) / 60000 * 10) / 10;

  /* mise en page */
  const desk = win.w >= 1100; const side = desk && !!drawer; const mobile = win.w < 640;
  const dialSize = clamp(Math.min(win.w * 0.24, win.h * 0.34), 190, 320);
  const photoOn = !!bg; const phoName = P.demo ? 'Démonstration' : '';
  const sceneIcon = ss.kind === 'travel' ? '→' : '';
  const subjects = subjectsFor(role, P);
  const gp = (x: number) => ((x - S) / (E - S)) * 100;
  const grad = useMemo(() => { const n = 56; const st2: string[] = []; for (let i = 0; i <= n; i++) { const x = S + ((E - S) * i) / n; const c = skyColors(elevAt(P, x)); st2.push(`${mix(c.top, c.bottom, 0.5)} ${((i / n) * 100).toFixed(1)}%`); } return `linear-gradient(90deg, ${st2.join(',')})`; }, [P, S, E]);

  const panelCtx: PanelCtx = { scene: main && ss.kind === 'scene' ? main : ss.next || ss.prev || null, t, P, jump, setWx: (w) => w && setWx(w), close: () => setDrawer(null) };

  return (
    <motion.div ref={rootRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.1, ease: 'easeInOut' }} className="fixed inset-0 z-[60] overflow-hidden select-none"
      style={{ ...DARK, background: '#000', color: '#fff', cursor: running && !ui ? 'none' : undefined }} role="dialog" aria-label={P.replay ? 'Replay de votre mariage' : 'Aperçu de votre mariage'} onPointerMove={wake} onPointerDown={wake}>
      {/* paysage */}
      <div className="absolute inset-0"><SkyScene top={sky.top} mid={sky.mid} bottom={sky.bottom} night={sky.night} sunX={posX(sun.az)} sunY={posY(sun.elev)} sunOn={sun.elev > -7} moonX={posX(mAz)} moonY={posY(mEl)} moonOn={mEl > -6} moonAge={mo.age} cloud={sc.cloud} rain={sc.rain} snow={sc.snow} fog={sc.fog} storm={sc.storm} warm={gold} /></div>
      <AnimatePresence>{photoOn && <motion.img key={bg} src={bg} alt="" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.6 }} className="absolute inset-x-0 bottom-0 w-full object-cover pointer-events-none" style={{ height: '62%', filter: `brightness(${(0.22 + 0.78 * day) * (1 - sc.cloud * 0.28)}) saturate(${0.75 + gold * 0.5})`, WebkitMaskImage: 'linear-gradient(to top, #000 30%, transparent 92%)', maskImage: 'linear-gradient(to top, #000 30%, transparent 92%)', objectPosition: '50% 70%' }} />}</AnimatePresence>
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(90deg, rgba(0,0,0,.5) 0%, rgba(0,0,0,.12) 55%, transparent 100%), linear-gradient(to top, rgba(0,0,0,.6), transparent 42%), linear-gradient(to bottom, rgba(0,0,0,.35), transparent 22%)' }} />

      {/* indicateur de temps simulé : toujours visible */}
      <div className="absolute z-20 left-3 sm:left-6 top-3 sm:top-5 flex items-center gap-2 flex-wrap" style={{ maxWidth: side ? 'calc(100% - 760px)' : mobile ? 'calc(100% - 70px)' : 'calc(100% - 260px)' }}>
        <button onClick={onClose} className="btn-round shrink-0" aria-label="Quitter l’aperçu" style={{ opacity: showUi ? 1 : 0, pointerEvents: showUi ? 'auto' : 'none', transition: 'opacity .6s' }}><X size={19} /></button>
        <span className="glass rounded-full pl-3 pr-3.5 py-2 text-[0.82rem] sm:text-[0.88rem] font-semibold inline-flex items-center gap-2 tabular-nums"><span className="w-2 h-2 rounded-full pulse-now" style={{ background: '#fbbf24' }} /><span className="tracking-[.08em]">{P.replay ? 'REPLAY' : 'SIMULATION'}</span><span className="font-normal opacity-90">{T(t)}</span>{P.replay ? <span className="hidden sm:inline font-normal opacity-60">· souvenirs enregistrés</span> : <span className="hidden sm:inline font-normal opacity-60">· heure réelle {T(Date.now())}</span>}</span>
        {P.demo && !mobile && !side && <span className="badge" style={{ color: '#fff', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.45)' }}>mariage fictif · démonstration</span>}
        {readOnly && !P.replay && <span className="glass rounded-full px-3 py-2 text-[0.85rem]">Version partagée · lecture seule</span>}
        {owner && !owner.draft && <button className="chip font-semibold tracking-widest" onClick={() => useApp.getState().setLanding(true)} aria-label="AIME · retour à l’accueil">AIME®</button>}
        {owner?.draft && <span className="rounded-full pl-3 pr-1.5 py-1.5 text-[0.85rem] font-semibold inline-flex items-center gap-2" style={{ background: 'rgba(251,191,36,.92)', color: '#1a1200' }}>BROUILLON · {owner.draft.name}<button className="rounded-full px-2.5 py-1 text-[0.8rem]" style={{ background: 'rgba(0,0,0,.14)' }} onClick={owner.onOriginal}>Voir l’original</button><button className="rounded-full px-2.5 py-1 text-[0.8rem]" style={{ background: '#1a1200', color: '#fff' }} onClick={owner.onValidate}>Valider</button></span>}
      </div>
      {/* perspective */}
      <div className="absolute z-20 right-3 sm:right-6 top-3 sm:top-5" style={{ marginRight: side ? 490 : 0, transition: 'margin .4s', opacity: showUi ? 1 : 0, pointerEvents: showUi ? 'auto' : 'none' }}>
        <button onClick={() => setPMenu(!pMenu)} className="glass rounded-full pl-1.5 pr-1.5 sm:pr-4 py-1.5 flex items-center gap-2.5 text-left" aria-expanded={pMenu} aria-label="Changer de point de vue">
          {persona.subject ? <Avatar p={persona.subject} size={mobile ? 38 : 34} /> : <Heart size={20} className="mx-2.5 sm:mr-0" style={{ color: '#f9a8d4' }} />}
          <span className="leading-tight hidden sm:block"><span className="block text-[0.72rem] uppercase tracking-[.1em] opacity-70">Point de vue</span><span className="block text-[0.95rem] font-medium max-w-[11rem] truncate">{persona.label}</span></span>
        </button>
        <AnimatePresence>{pMenu && (
          <motion.div initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} className="page glass-strong rounded-3xl p-3 mt-2 w-[min(88vw,380px)] absolute right-0 shadow-2xl">
            <div className="grid grid-cols-2 gap-1.5">{ROLES.map((r) => <button key={r.id} onClick={() => { setRole(r.id); setSubj(null); if (!subjectsFor(r.id, P).length && r.id !== 'couple') return; }} aria-pressed={role === r.id} className={`chip !rounded-2xl !py-2.5 text-left ${role === r.id ? 'chip-on' : ''}`} disabled={r.id !== 'couple' && !subjectsFor(r.id, P).length}><div className="font-medium text-[0.95rem]">{r.label}</div></button>)}</div>
            <p className="text-[0.88rem] mt-2 px-1" style={{ color: 'var(--dim)' }}>{ROLES.find((r) => r.id === role)?.hint}</p>
            {subjects.length > 1 && <div className="mt-2 flex flex-wrap gap-2 max-h-40 overflow-y-auto">{subjects.map((p) => <button key={p.id} onClick={() => { setSubj(p.id); setPMenu(false); }} title={p.company || p.name} className="rounded-full" aria-label={p.company || p.name} style={{ boxShadow: persona.subject?.id === p.id ? '0 0 0 3px #fff' : undefined }}><Avatar p={p} size={44} /></button>)}</div>}
            <button className="btn-solid w-full mt-3" onClick={() => setPMenu(false)}>Voir la journée ainsi</button>
          </motion.div>)}</AnimatePresence>
      </div>

      {/* scène */}
      {stage === 'film' && (
        <div className="absolute z-10 inset-x-0 px-5 sm:px-10 lg:px-14" style={{ top: mobile ? 72 : 96, bottom: barH + (mobile ? 24 : 36), paddingRight: side ? 510 : undefined, transition: 'padding .4s' }}>
          <AnimatePresence mode="wait">
            <motion.div key={`${ss.kind}-${ss.main?.id ?? ss.next?.id ?? ''}`} initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -16, filter: 'blur(4px)' }} transition={{ duration: 0.7, ease: 'easeOut' }} className="max-w-[56rem]">
              <div className="text-[0.82rem] sm:text-[0.95rem] font-semibold uppercase tracking-[.16em]" style={{ textShadow: shadow, opacity: 0.92 }}>{phName}{idx >= 0 ? ` · scène ${idx + 1}/${view.scenes.length}` : ''}{ss.kind === 'travel' ? ' · en route (trajet simulé)' : ''}</div>
              <div className="tabular-nums leading-[.82] mt-1 sm:mt-2" style={{ fontSize: mobile ? 'clamp(4.2rem, min(27vw, 14vh), 8rem)' : 'clamp(5.5rem, min(20vw, 21vh), 16rem)', fontWeight: 200, letterSpacing: '-.06em', textShadow: '0 4px 60px rgba(0,0,0,.5)', fontFamily: 'var(--font-serif)' }}>{T(bigTime)}</div>
              <h2 className="serif leading-[1.04] mt-3 sm:mt-5" style={{ fontSize: mobile ? 'clamp(1.6rem, min(8.5vw, 4.4vh), 2.4rem)' : 'clamp(2rem, min(5vw, 5.4vh), 4rem)', fontWeight: 600, letterSpacing: '-.03em', textShadow: shadow }}>{sceneIcon}{title}</h2>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-[1rem] sm:text-[1.1rem]" style={{ textShadow: shadow }}>
                {main && ss.kind !== 'before' && <span className="tabular-nums inline-flex items-center gap-1.5"><Clock size={17} />{T(main.start)} – {T(main.end)} · {dur(main.end - main.start)}</span>}
                {ss.kind === 'before' && ss.next && <span>Première scène à {T(ss.next.start)}</span>}
                {venue && ss.kind !== 'after' && <span className="inline-flex items-center gap-1.5"><MapPin size={17} />{venue.name}</span>}
                {guests > 0 && <span className="inline-flex items-center gap-1.5"><Users size={17} />{guests} personnes</span>}
                {persona.flags.tasks && main && main.tasks.length > 0 && <span className="inline-flex items-center gap-1.5"><ListChecks size={17} />{doneTasks}/{main.tasks.length} tâches</span>}
                {music && !cue && <span className="inline-flex items-center gap-1.5"><Music2 size={17} />{music.title}</span>}
                {ss.kind === 'gap' && ss.next && <span>{ss.next.title} dans {Math.max(1, Math.round((ss.next.start - t) / 60000))} min</span>}
              </div>
              {cue?.sound && (
                <div className="mt-3 glass rounded-2xl p-3 sm:p-3.5 max-w-[34rem] space-y-2" aria-label="Musique de la scène" style={{ textShadow: 'none' }}>
                  <div className="flex items-center gap-3">{(() => { const a = P.people.find((x) => x.id === cue.sound?.artistId); return a ? <Avatar p={a} size={mobile ? 40 : 46} ring /> : <span className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'var(--glass-2)' }}><Music2 size={18} /></span>; })()}
                    <div className="min-w-0 flex-1"><div className="text-[0.74rem] uppercase tracking-[.14em] opacity-70">Soundtrack · {CUE_KIND[cue.sound.kind].fr}</div><div className="text-[1.05rem] font-semibold leading-snug truncate">{cueTrk[0]?.title || cue.title}</div><div className="text-[0.84rem] opacity-80 truncate">{cueTrk[0]?.artist || P.people.find((x) => x.id === cue.sound?.artistId)?.name || 'Libre'}</div></div>
                    <SChip c={CUE_STATUS[cue.sound.status].c}>{CUE_STATUS[cue.sound.status].fr}</SChip></div>
                  {silent ? <p className="text-[0.9rem] opacity-85">Silence volontaire : la musique s’arrête pour ce moment.</p> : cueTrk.length ? cueTrk.slice(0, 1).map((x) => <TrackListen key={x.id} t={x} compact />) : <p className="text-[0.88rem] opacity-80">{cue.sound.status === 'free' ? 'Liberté artistique : aucun titre imposé.' : 'Aucun morceau choisi pour l’instant.'} Aucun son n’est inventé pour cette intervention.</p>}
                  {!sound && playUrl && <p className="text-[0.8rem] opacity-75">Activez le son (icône haut-parleur) pour que la musique accompagne la lecture, ou écoutez-la ci-dessus.</p>}
                </div>)}
              {P.replay && main && (() => {
                const lv = P.replay?.lived[main.id];
                /* L'écart n'apparaît que s'il existe : « prévu 15:00 » n'a de sens
                   que face à un horaire réel qui en diffère. */
                const planned = lv && (lv.start !== main.start || lv.end !== main.end) ? { start: main.start, end: main.end } : undefined;
                /* Le composant affiche les horaires du moment : au replay, ce sont
                   ceux qui ont réellement eu lieu, pas ceux du programme. */
                const m = lv ? { ...main, start: lv.start, end: lv.end } : main;
                return <ReplayLayer m={m} lived={!!lv} tz={tz} h12={h12} planned={planned} />;
              })()}
              {main?.description && ss.kind === 'scene' && !mobile && <p className="mt-3 max-w-[40rem] text-[1.05rem] leading-snug opacity-90" style={{ textShadow: shadow }}>{main.description}</p>}
              {persona.flags.equip && equipNames.length > 0 && !mobile && <div className="mt-2 text-[0.92rem] opacity-80" style={{ textShadow: shadow }}>Matériel : {equipNames.join(' · ')}</div>}
              {people.length > 0 && (
                <div className="flex gap-2.5 sm:gap-3.5 mt-4 sm:mt-6 flex-wrap">{people.slice(0, mobile ? 5 : 10).map((p) => <div key={p.id} className="flex flex-col items-center gap-1 w-[58px] sm:w-[72px]"><Avatar p={p} size={mobile ? 50 : 64} ring={p.kind === 'couple'} /><span className="text-[0.74rem] sm:text-[0.8rem] leading-tight text-center truncate w-full" style={{ textShadow: shadow }}>{p.kind === 'provider' ? p.company || p.name : p.name.split(' ')[0]}</span></div>)}</div>)}
            </motion.div>
          </AnimatePresence>
          {photos.length > 0 && !mobile && <div className="absolute right-10 top-4 flex gap-3" style={{ right: side ? 510 : 40 }}>{photos.map((x, i) => <img key={x.id} src={x.url} alt={x.text || 'Photographie associée'} className="w-36 h-36 lg:w-44 lg:h-44 rounded-[1.6rem] object-cover" style={{ transform: `rotate(${i ? 4 : -3}deg)`, boxShadow: '0 12px 40px rgba(0,0,0,.5), 0 0 0 4px rgba(255,255,255,.9)' }} />)}</div>}
        </div>
      )}

      {/* mini cadran (synchronisé) */}
      {stage === 'film' && !mobile && desk && !side && <div className="absolute z-10" style={{ right: side ? 500 : 28, bottom: barH + 96, transition: 'right .4s' }}>
        {mini === 'dial' ? <MiniDial size={dialSize} view={view} S={S} E={E} t={t} tz={tz} h12={h12} onJump={jump} showProv={persona.flags.providers || isProv(persona)} />
          : <div style={{ width: dialSize, height: dialSize, borderRadius: '50%', overflow: 'hidden', boxShadow: '0 0 0 3px rgba(255,255,255,.55), 0 20px 60px rgba(0,0,0,.5)' }}><WorldMini P={P} persona={persona} view={view} t={t} sim onOpen={owner ? () => owner.onWorld(t) : undefined} label="Carte du moment (déplacements prévus)" /></div>}
        <div className="flex justify-center mt-2"><div className="glass rounded-full p-0.5 flex" role="tablist" aria-label="Cadran ou carte">{([['map', 'Carte'], ['dial', 'Cadran']] as const).map(([id, l]) => <button key={id} role="tab" aria-selected={mini === id} onClick={() => setMini(id)} className="px-3.5 py-1 rounded-full text-[0.8rem] font-medium" style={{ background: mini === id ? '#fff' : 'transparent', color: mini === id ? '#05051a' : '#fff' }}>{l}</button>)}</div></div>
      </div>}

      {/* lecteur */}
      {stage === 'film' && (
        <div ref={barRef} className="absolute z-20 inset-x-0 bottom-0 px-2 sm:px-6 pb-2 sm:pb-4 pt-2" style={{ paddingRight: side ? 490 : undefined }}>
          <div className="glass-strong rounded-[1.6rem] px-3 sm:px-5 py-3 space-y-2.5 mx-auto" style={{ maxWidth: 1180 }}>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">{view.scenes.map((m) => { const on = ss.main?.id === m.id; return <SceneChip key={m.id} m={m} on={on} time={T(m.start)} infos={on ? chipInfos : []} alert={persona.flags.conflicts && conflicts.some((x) => x.a === m.id || x.b === m.id || (x.at < m.end && (x.end ?? x.at + 15 * 60000) > m.start))} onClick={() => jump(m.start)} />; })}{view.scenes.length === 0 && <span className="text-[0.9rem] opacity-70 px-2">Aucune scène dans cette perspective.</span>}</div>
            <div className="relative h-9">
              <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-3 rounded-full overflow-hidden" style={{ background: grad, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.25)' }}>
                {light.wins.filter((w) => w.id.startsWith('golden')).map((w) => <span key={w.id} className="absolute top-0 bottom-0" style={{ left: `${clamp(gp(w.from), 0, 100)}%`, width: `${clamp(gp(w.to), 0, 100) - clamp(gp(w.from), 0, 100)}%`, background: 'rgba(251,191,36,.55)' }} />)}
                {view.scenes.map((m) => <span key={m.id} className="absolute top-0 bottom-0 w-[2px] bg-white/80" style={{ left: `${gp(m.start)}%` }} />)}
              </div>
              {light.times.sunrise && gp(light.times.sunrise) > 0 && gp(light.times.sunrise) < 100 && <Sunrise size={15} className="absolute -top-0.5 -translate-x-1/2" style={{ left: `${gp(light.times.sunrise)}%` }} />}
              {light.times.sunset && gp(light.times.sunset) > 0 && gp(light.times.sunset) < 100 && <Sunset size={15} className="absolute -top-0.5 -translate-x-1/2" style={{ left: `${gp(light.times.sunset)}%` }} />}
              <input type="range" className="hl-range hl-range-clear absolute inset-0 w-full" min={S} max={E} step={60000} value={Math.round(t / 60000) * 60000} onChange={(e) => { jump(+e.target.value); }} aria-label="Curseur temporel" aria-valuetext={T(t)} />
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <button className="btn-round" onClick={prevScene} aria-label="Scène précédente"><SkipBack size={18} /></button>
              <button className="btn-round" onClick={rewind} aria-label="Retour en arrière" aria-pressed={playing && dir === -1} style={playing && dir === -1 ? { background: '#fff', color: '#05051a' } : undefined}><Rewind size={18} /></button>
              <button className="btn-round !w-12 !h-12" style={{ background: '#fff', color: '#05051a' }} onClick={togglePlay} aria-label={playing ? 'Pause' : 'Lecture'}>{playing ? <Pause size={22} /> : <Play size={22} />}</button>
              <button className="btn-round" onClick={forward} aria-label="Avance rapide"><FastForward size={18} /></button>
              <button className="btn-round" onClick={nextScene} aria-label="Scène suivante"><SkipForward size={18} /></button>
              <div className="flex gap-1 ml-1">{SPEEDS.map((v) => <button key={v} onClick={() => setSpeed(v)} aria-pressed={speed === v} className="rounded-full px-2.5 sm:px-3 py-1.5 text-[0.82rem] font-semibold tabular-nums" style={{ background: speed === v ? '#fff' : 'var(--glass-2)', color: speed === v ? '#05051a' : '#fff' }} title={`×${v} : ${v} s simulées par seconde réelle`}>×{v}</button>)}</div>
              <span className="hidden xl:inline text-[0.8rem] opacity-70 ml-1">Journée ≈ {total} min à ×120</span>
              <div className="flex items-center gap-1.5 ml-auto">
                <button className="btn-round" onClick={() => setSound(!sound)} aria-pressed={sound} aria-label={sound ? 'Couper l’ambiance sonore' : 'Activer l’ambiance sonore'} title={sound ? (playUrl ? `Soundtrack : ${cueTrk[0]?.title}` : music?.url ? `Votre musique : ${music.title}` : 'Ambiance générée sur votre appareil') : 'Musique et ambiance (facultatives, sur votre action)'}>{sound ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
                {sound && !mobile && <input type="range" className="hl-range w-20" min={0} max={1} step={0.05} value={vol} onChange={(e) => setVol(+e.target.value)} aria-label="Volume" />}
                <button className="btn-round" onClick={() => setDrawer(drawer === 'assistant' ? null : 'assistant')} aria-label="Ouvrir l’assistant HORS LOGE" aria-pressed={drawer === 'assistant'} title="Assistant"><Sparkles size={18} /></button>
                <button className="btn-round" onClick={() => setDrawer(drawer === 'light' ? null : 'light')} aria-label="Ciel et lumière" aria-pressed={drawer === 'light'}><Sun size={18} /></button>
                {owner && <button className="btn-round" onClick={() => setDrawer(drawer === 'whatif' ? null : 'whatif')} aria-label="Et si…" aria-pressed={drawer === 'whatif'}><GitBranch size={18} /></button>}
                {owner && <button className="btn-round" onClick={() => setDrawer(drawer === 'edit' ? null : 'edit')} aria-label="Personnaliser cette scène" aria-pressed={drawer === 'edit'}><Pencil size={18} /></button>}
                {owner && <button className="btn-round" onClick={() => setDrawer(drawer === 'share' ? null : 'share')} aria-label="Partager" aria-pressed={drawer === 'share'}><Share2 size={18} /></button>}
                {owner && <button className="btn-round" onClick={() => setDrawer(drawer === 'more' ? null : 'more')} aria-label="Synchronisation avec les autres vues" aria-pressed={drawer === 'more'}><Link2 size={18} /></button>}
                <button className="btn-round" onClick={toggleFs} aria-label={fs ? 'Quitter le plein écran' : 'Plein écran'}>{fs ? <Minimize2 size={18} /> : <Maximize2 size={18} />}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* introduction cinématographique */}
      <AnimatePresence>{stage === 'intro' && (
        <motion.div key="intro" exit={{ opacity: 0 }} transition={{ duration: 1.2 }} className="absolute inset-0 z-40 flex flex-col items-center justify-center text-center px-6" style={{ background: step < 2 ? 'rgba(2,3,12,.9)' : 'rgba(2,3,12,0)', transition: 'background 2.4s ease', pointerEvents: 'auto' }}>
          <motion.div animate={{ opacity: step >= 2 ? 0 : 1, y: step >= 2 ? -20 : 0 }} transition={{ duration: 1.4 }} className="flex flex-col items-center">
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.6, ease: 'easeOut' }} className="leading-[.95] flex flex-col sm:flex-row items-center sm:items-baseline" style={{ fontSize: mobile ? 'clamp(3.2rem, 17vw, 4.6rem)' : 'clamp(3.4rem, 13vw, 10.5rem)', fontWeight: 200, letterSpacing: '-.05em', fontFamily: 'var(--font-serif)', textShadow: '0 4px 60px rgba(0,0,0,.6)' }}><span>{P.names[0]}</span><span className="sm:mx-[.12em] text-[.6em] sm:text-[1em] leading-none" style={{ color: '#f9a8d4' }}>&amp;</span><span>{P.names[1]}</span></motion.div>
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: step >= 1 ? 1 : 0, y: step >= 1 ? 0 : 14 }} transition={{ duration: 1.2 }} className="mt-6 space-y-1.5">
              <div className="first-letter:uppercase text-[1.15rem] sm:text-[1.6rem] tracking-[.04em]">{fmtLong(P.date, tz)}</div>
              <div className="text-[1rem] sm:text-[1.3rem] opacity-85 inline-flex items-center gap-2 justify-center"><MapPin size={18} />{P.place || P.loc.name}</div>
              <div className="serif text-[1.5rem] sm:text-[2.2rem] pt-3" style={{ color: '#fcd34d' }}>{P.replay ? `Ensemble depuis ${togetherText(together(P.date, Date.now(), tz))}` : days > 0 ? `J−${days}` : days === 0 ? 'C’est aujourd’hui' : `J+${-days}`}<span className="text-[1rem] sm:text-[1.2rem] font-normal opacity-80"> {days > 0 && !P.replay ? `· ${days} jour${days > 1 ? 's' : ''} avant votre plus belle journée` : ''}</span></div>
              {P.demo && <div className="pt-2 text-[0.9rem] opacity-70">Mariage fictif · données de démonstration</div>}
            </motion.div>
          </motion.div>
          <motion.div animate={{ opacity: step >= 2 ? 1 : 0 }} transition={{ duration: 1.4 }} className="absolute bottom-[18%] text-[1.1rem] sm:text-[1.5rem] serif" style={{ textShadow: shadow }}>Le soleil se lève…</motion.div>
          <button onClick={startFilm} className="absolute bottom-6 right-6 btn-ghost" aria-label="Passer l’introduction">Passer l’introduction</button>
        </motion.div>)}
      </AnimatePresence>

      {/* tiroirs */}
      <AnimatePresence>{drawer && stage === 'film' && (
        <Drawer key={drawer} side={desk} onClose={() => setDrawer(null)}
          title={{ assistant: 'Assistant HORS LOGE', edit: 'Personnaliser votre histoire', whatif: 'Et si…', share: 'Partager une version privée', light: 'Ciel & lumière', more: 'Vos autres vues' }[drawer]}
          kicker={{ assistant: 'Il vous accompagne', edit: 'La lecture reprend ensuite', whatif: 'Brouillons indépendants', share: 'Lecture seule', light: 'Soleil calculé · météo simulée', more: 'Même données, même heure' }[drawer]}>
          {drawer === 'assistant' && <>
            <div className="card !p-4"><div className="text-[1.02rem] leading-snug">{line}</div></div>
            {ins.length > 0 && <div className="space-y-2"><div className="lbl">Propositions fondées sur votre programme</div>{ins.map((i) => <div key={i.id} className="card !p-3.5 space-y-2"><p className="text-[0.98rem] leading-snug">{i.text}</p>{i.act && (readOnly ? i.act.kind === 'jump' : true) && <button className="btn-ghost" onClick={() => runAct(i.act)}>{i.label || 'Ouvrir'}</button>}</div>)}</div>}
            <div className="space-y-2">{msgs.map((m, i) => <div key={i} className={`flex ${m.from === 'me' ? 'justify-end' : ''}`}><div className="rounded-2xl px-3.5 py-2.5 max-w-[88%] text-[0.98rem] leading-snug" style={{ background: m.from === 'me' ? 'color-mix(in srgb, var(--accent) 45%, transparent)' : 'var(--glass-2)' }}>{m.text}{m.act && m.act.kind !== 'pause' && m.act.kind !== 'play' && m.act.kind !== 'speed' && <div className="mt-2"><button className="chip" onClick={() => runAct(m.act)}>{m.act.kind === 'jump' ? 'Y aller' : m.act.kind === 'light' ? 'Ciel & lumière' : m.act.kind === 'world' ? 'Ouvrir THE WORLD' : 'Ouvrir'}</button></div>}</div></div>)}<div ref={msgEnd} /></div>
            <div className="flex flex-wrap gap-1.5">{['Quand se couche le soleil ?', 'Y a-t-il des conflits ?', 'Ensuite ?', 'Quand est la cérémonie ?', 'Où est la lumière dorée ?'].map((s) => <button key={s} className="chip !text-[0.85rem]" onClick={() => ask(s)}>{s}</button>)}</div>
            <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex gap-2"><input className="field" placeholder="Posez une question…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Question à l’assistant" /><button className="btn-solid !px-4" aria-label="Envoyer"><Send size={17} /></button></form>
            <p className="text-[0.86rem]" style={{ color: 'var(--dim)' }}>L’assistant répond à partir de votre programme enregistré, par règles : aucune intelligence artificielle ni service externe. Les commandes vocales ne sont pas disponibles : aucun service de reconnaissance vocale n’est connecté.</p>
          </>}
          {drawer === 'edit' && owner?.panels.edit(panelCtx)}
          {drawer === 'whatif' && owner?.panels.whatif(panelCtx)}
          {drawer === 'share' && owner?.panels.share(panelCtx)}
          {drawer === 'light' && <>
            <div className="card space-y-3"><div className="lbl">Météo du film · simulée</div>
              <div className="grid grid-cols-4 gap-2">{SCENES.slice(0, 7).map((s) => { const on = wxId === s.id; return <button key={s.id} onClick={() => setWx(s.id)} disabled={!!owner?.draft?.wx} aria-pressed={on} className="rounded-2xl py-2.5 text-[0.8rem] font-medium" style={{ background: on ? 'var(--accent)' : 'var(--glass-2)', color: '#fff', opacity: owner?.draft?.wx ? 0.6 : 1 }}>{s.fr}</button>; })}</div>
              <label className="block"><span className="lbl">Intensité</span><input type="range" className="hl-range" min={0.15} max={1} step={0.05} value={wxK} onChange={(e) => setWxK(+e.target.value)} aria-label="Intensité" /></label>
              <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>{owner?.draft?.wx ? 'La météo est imposée par le brouillon « Et si… ».' : 'Ce ciel est choisi par vous. Il ne s’agit jamais d’une prévision : aucune météo fiable n’existe des mois à l’avance.'}</p></div>
            <div className="grid grid-cols-2 gap-2">{([['Lever', light.times.sunrise], ['Coucher', light.times.sunset], ['Midi solaire', light.times.noon], ['Fin du crépuscule', light.times.dusk]] as [string, number | null][]).map(([l, x]) => <div key={l} className="card !p-3.5"><div className="text-[0.8rem]" style={{ color: 'var(--dim)' }}>{l}</div><div className="serif text-[1.5rem] tabular-nums">{x ? T(x) : '—'}</div></div>)}</div>
            <div className="card space-y-2.5"><div className="lbl">Fenêtres de lumière · {P.loc.name}</div>{light.wins.map((w) => <button key={w.id} onClick={() => jump(w.from)} className="w-full flex items-center gap-3 text-left rounded-xl px-2 py-1.5 hover:bg-white/10"><span className="w-3.5 h-3.5 rounded-full" style={{ background: w.color }} /><span className="flex-1">{w.label}</span><span className="tabular-nums" style={{ color: 'var(--dim)' }}>{T(w.from)}–{T(w.to)}</span></button>)}{!light.wins.length && <p style={{ color: 'var(--dim)' }}>Calcul solaire indisponible pour ce lieu et cette date.</p>}</div>
            <div className="card space-y-2"><div className="lbl">Vos photographies</div>{photoAdvice(P, view.visible).map((a) => <p key={a.id} className="text-[0.96rem] leading-snug">{a.text}</p>)}<p className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>Soleil et phases : calcul local pour la date et le lieu enregistrés. Position solaire actuelle : {Math.round(sun.elev)}° — {lightQuality(sun.elev)}.</p></div>
          </>}
          {drawer === 'more' && owner && <>
            <p className="text-[1rem]" style={{ color: 'var(--dim)' }}>PREVIEW lit exactement le même programme que le cadran, la journée, Jour J · Live et Ciel & temps. Ouvrez-les à l’heure simulée actuelle ({T(t)}).</p>
            <div className="grid gap-2">
              <button className="btn-solid !py-3.5" onClick={() => owner.onSync('dial', t)}>Voir sur le cadran</button>
              <button className="btn-ghost !py-3.5" onClick={() => owner.onSync('live', t)}>Ouvrir Jour J · Live à cette heure (simulation)</button>
              <button className="btn-ghost !py-3.5" onClick={() => owner.onSync('sky', t)}>Ouvrir Ciel & temps à cette heure</button>
              <button className="btn-ghost !py-3.5" onClick={() => owner.onWorld(t)}>Ouvrir THE WORLD à cette heure (carte)</button>
            </div>
            <div className="card space-y-1.5"><div className="lbl">Raccourcis</div>{[['Espace', 'lecture / pause'], ['←  →', 'scène précédente / suivante'], ['F', 'plein écran'], ['Échap', 'fermer ou quitter']].map(([k, v]) => <div key={k} className="flex gap-3 text-[0.96rem]"><kbd className="px-2 rounded border text-[0.82rem] min-w-[3.4rem] text-center" style={{ borderColor: 'var(--glass-b)' }}>{k}</kbd><span style={{ color: 'var(--dim)' }}>{v}</span></div>)}</div>
          </>}
        </Drawer>)}
      </AnimatePresence>
      {owner && <ProposalModal />}
    </motion.div>
  );
}
const isProv = (p: Persona) => ['photographer', 'musician', 'caterer'].includes(p.role);

/* ---------------------------------------------------------------- propriétaire : données du moteur existant */
export default function PreviewOwner({ replay = false }: { replay?: boolean }) {
  const A = useApp.getState;
  const data = useApp((s) => s.data), st = useApp((s) => s.settings), pv = useApp((s) => s.preview), proposal = useApp((s) => s.proposal);
  const [drafts, setD] = useState<Draft[]>(() => getDrafts()); const [activeId, setActiveId] = useState<string | null>(null);
  const upd = (d: Draft[]) => { setDrafts(d); setD(d); };
  const active = drafts.find((d) => d.id === activeId) || null;
  const baseData = useMemo(() => { if (!pv) return data; const moments = { ...data.moments }; for (const [k, v] of Object.entries(pv)) { if (v) moments[k] = v; else delete moments[k]; } return { ...data, moments }; }, [data, pv]);
  const effData = useMemo(() => (active ? overlay(baseData, active.plan) : baseData), [baseData, active]);
  const Pbase = useMemo(() => buildPData(data, st), [data, st]);
  const P0 = useMemo(() => buildPData(effData, st), [effData, st]);
  /* Replay : on ne regarde que ce qui a eu lieu. Un moment sans vécu sort du film —
     c'est la conséquence visible de la grammaire temporelle, pas une option. */
  const P = useMemo(() => {
    if (!replay || !P0) return P0;
    const rl = P0.replay?.lived;
    if (!rl) return P0;
    return { ...P0, moments: P0.moments.map((m) => (rl[m.id] ? m : { ...m, replayHidden: true })) };
  }, [P0, replay]);
  const conflicts = useMemo(() => { if (!P) return []; const d0 = dayStart(P.date, P.tz); return findConflicts(effData, st, d0, d0 + 30 * 36e5).filter((c) => c.hard); }, [effData, st, P]);
  const pending = useMemo(() => (proposal ? proposal.changes.filter((c) => c.tag !== 'primary' && c.after).map((c) => (c.after as Moment).title) : []), [proposal]);
  useEffect(() => { if (activeId && !drafts.some((d) => d.id === activeId)) setActiveId(null); }, [drafts, activeId]);
  if (!P || !Pbase) return null;
  const close = () => (replay ? A().setReplay(false) : A().setFilm(false));
  const validate = (d: Draft) => { A().setProposal(d.plan, `Scénario validé : ${d.name}`); A().applyProposal(); upd(drafts.filter((x) => x.id !== d.id)); setActiveId(null); A().toast('Brouillon validé : aucune réservation, notification ni modification contractuelle n’a été déclenchée.', { essential: true }); };
  const owner: OwnerBits = {
    conflicts, pending, draft: active,
    onValidate: () => active && validate(active), onOriginal: () => setActiveId(null),
    onResolve: (c) => { const p = resolveConflict(effData, st, c); if (!p) { A().toast('Aucune solution automatique : modifiez l’un des moments.', { essential: true }); return; } A().setProposal(p, p.title); },
    onPhoto: (s, e) => {
      const m = newMoment({ ...wedDefaults(st), title: 'Photos de couple · heure dorée', description: 'Créneau proposé d’après le calcul solaire.', start: s, end: e, color: '#fbbf24', venueId: P.venues.find((v) => v.name === P.place)?.id, location: P.place });
      A().setProposal({ title: 'Créneau photo', changes: [{ id: m.id, before: null, after: m, tag: 'primary', reason: 'Heure dorée du soir', checked: true }], notes: ['Créé dans votre programme : il apparaîtra sur le cadran, la journée et Jour J · Live.'], confirmPeople: [] }, 'Ajouter un créneau photo à l’heure dorée');
    },
    onWorld: (t, focus) => { A().openWorld({ t, focus }); },
    onSync: (k, t) => {
      if (k === 'dial') { A().setFilm(false); useApp.setState({ focus: t, follow: false, zoomTarget: 3 }); }
      else if (k === 'live') { useApp.setState({ liveJump: t, film: false }); A().setHorsLoge(true); }
      else { useApp.setState({ skyJump: { ts: t, lat: P.loc.lat, lng: P.loc.lng, name: P.loc.name }, film: false }); A().setPanel('sky'); }
    },
    panels: {
      edit: (c) => <EditPanel c={c} data={data} st={st} P={Pbase} />,
      whatif: (c) => <WhatIfPanel c={c} data={baseData} st={st} P={Pbase} drafts={drafts} setDrafts={upd} activeId={activeId} setActive={setActiveId} validate={validate} />,
      share: () => <SharePanel P={Pbase} st={st} />,
    },
  };
  /* Le replay est une lecture : aucune proposition, aucun scénario, aucune écriture. */
  if (replay) return <Film P={P} readOnly onClose={close} />;
  return <Film P={P} readOnly={false} onClose={close} owner={owner} />;
}
