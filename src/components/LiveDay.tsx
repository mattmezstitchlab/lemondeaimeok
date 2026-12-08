import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, BookOpen, Briefcase, Camera, Car, Check, ExternalLink, GitBranch, Info, Minus, Pause, Phone, Play, Plus, RotateCcw, SkipBack, SkipForward, Star, Timer, Users, X } from 'lucide-react';
import { useApp } from '../lib/store';
import { chain, findConflicts, resolveConflict } from '../lib/engine';
import { arcD, pt } from '../lib/geo';
import { dur, fmtShort, fmtTime, parts, zoned } from '../lib/tz';
import { useNow } from '../lib/hooks';
import { uploadFile } from '../lib/upload';
import { uid } from '../lib/types';
import type { LiveState, Moment, Person, WeddingCfg } from '../lib/types';
import { GLYPH } from './Dial';
import { Avatar, SimBadge } from './Wedding';
import ProposalModal from './ProposalModal';
import { printFiche } from '../lib/fiche';

type DrawerId = null | 'delay' | 'team' | 'guests' | 'travel' | 'planb' | 'memory' | 'journal' | 'info' | 'moment';
const EMPTY: LiveState = { checkins: {}, headcount: {}, log: [] };
const SPEEDS = [1, 60, 300, 900];
const ACTIONS = [
  { id: 'delay', label: 'Retard', Icon: Timer, color: '#fde68a' },
  { id: 'team', label: 'Équipe', Icon: Briefcase, color: '#a5b4fc' },
  { id: 'guests', label: 'Invités', Icon: Users, color: '#f0abfc' },
  { id: 'travel', label: 'Trajets', Icon: Car, color: '#5eead4' },
  { id: 'planb', label: 'Plan B', Icon: GitBranch, color: '#fdba74' },
  { id: 'memory', label: 'Souvenir', Icon: Camera, color: '#f9a8d4' },
] as const;
const DARK = { '--bg': '#000000', '--bg2': '#0b0b0b', '--fg': '#f6f5ff', '--ink': '#05051a', '--dim': 'rgba(246,245,255,.72)', '--faint': 'rgba(200,196,255,.16)', '--glass': 'rgba(255,255,255,.07)', '--glass-2': 'rgba(255,255,255,.11)', '--glass-b': 'rgba(255,255,255,.18)', '--glass-hi': 'rgba(255,255,255,.24)' } as React.CSSProperties;

const cd = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h > 0 ? `${h} h ${String(m).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };
const rel = (ms: number) => (ms < 60000 ? 'moins d’1 min' : ms >= 2 * 864e5 ? `${Math.round(ms / 864e5)} jours` : dur(ms));
function useWin() {
  const [s, setS] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => { const f = () => setS({ w: window.innerWidth, h: window.innerHeight }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return s;
}

const Pill = ({ c, children }: { c: string; children: React.ReactNode }) => <span className="inline-flex items-center gap-1.5 text-[0.82rem] font-medium rounded-full px-2.5 py-0.5" style={{ background: `color-mix(in srgb, ${c} 18%, transparent)`, color: c }}><span className="w-1.5 h-1.5 rounded-full" style={{ background: c }} />{children}</span>;

/**
 * LE PASSÉ RÉEL — la seule chose que la journée produit, et que rien ne peut
 * reconstituer après. Une question, posée une fois, sur le moment lui-même :
 * « ça s'est passé comme prévu ? ».
 *
 * Trois gestes, aucun formulaire :
 *  - comme prévu  → `lived` = les horaires prévus ;
 *  - décalé       → on demande seulement l'heure réelle de début (minutes) ;
 *  - annulé       → `lived` retiré, le moment redevient « non vécu » (et non « perdu »).
 *
 * Le vécu n'est jamais déduit : il est déclaré. C'est cette déclaration qui
 * alimente le replay, `livedOf()`, la mémoire vivante et le livre de vie.
 */
function LivedPanel({ m, now }: { m: Moment; now: number }) {
  const A = useApp.getState;
  const [late, setLate] = useState<number | null>(null);
  const ended = m.end <= now;
  const lv = m.lived;
  const write = (v: Moment['lived'], label: string) => A().updateMoment(m.id, { lived: v }, label);
  const asPlanned = () => write({ start: m.start, end: m.end, at: Date.now() }, `Vécu : « ${m.title} » comme prévu`);
  const shift = (min: number) => write({ start: m.start + min * 60000, end: m.end + min * 60000, at: Date.now() }, `Vécu : « ${m.title} » décalé de ${min} min`);
  const clear = () => write(undefined, `Vécu retiré : « ${m.title} »`);

  if (lv) {
    const d = Math.round((lv.start - m.start) / 60000);
    return (
      <div className="card space-y-2">
        <div className="flex items-center gap-2 flex-wrap"><Pill c="#86efac">Vécu</Pill><span className="tabular-nums text-[1.02rem]">{fmtTime(lv.start, useApp.getState().settings.tz)} – {fmtTime(lv.end, useApp.getState().settings.tz)}</span>{d !== 0 && <span className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>{d > 0 ? `+${d}` : d} min par rapport au prévu</span>}</div>
        <p className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>C’est ce horaire qui entre dans le replay, la mémoire vivante et le livre. Le prévu reste consultable.</p>
        <button className="btn-ghost !py-1.5 !px-3 text-[0.9rem]" onClick={clear}>Ce n’est pas ce qui s’est passé</button>
      </div>
    );
  }

  if (!ended) {
    return (
      <div className="card space-y-1">
        <div className="flex items-center gap-2"><Pill c="#93c5fd">Prévu</Pill></div>
        <p className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>Ce moment n’a pas encore eu lieu. Le vécu se déclarera une fois terminé — jamais par déduction.</p>
      </div>
    );
  }

  return (
    <div className="card space-y-2.5">
      <div className="lbl">Ça s’est passé comme prévu ?</div>
      <div className="flex flex-wrap gap-2">
        <button className="chip" onClick={asPlanned}><Check size={13} className="inline -mt-0.5 mr-1" />Comme prévu</button>
        <button className={`chip ${late !== null ? 'chip-on' : ''}`} onClick={() => setLate(late === null ? 15 : null)}><Timer size={13} className="inline -mt-0.5 mr-1" />Décalé</button>
        <button className="chip" onClick={clear} style={{ color: 'var(--dim)' }}>Pas eu lieu</button>
      </div>
      {late !== null && (
        <div className="space-y-2">
          <div className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>de combien de minutes, en réalité ?</div>
          <div className="flex flex-wrap gap-1.5">{[-30, -15, -5, 5, 10, 15, 30, 45, 60].map((x) => <button key={x} className={`chip ${late === x ? 'chip-on' : ''}`} onClick={() => setLate(x)}>{x > 0 ? `+${x}` : x} min</button>)}</div>
          <button className="btn-solid w-full" onClick={() => shift(late)}>Enregistrer le décalage</button>
        </div>
      )}
      <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>Rien n’est modifié dans votre programme : seul le souvenir de ce qui a eu lieu est ajouté.</p>
    </div>
  );
}

function Drawer({ title, kicker, onClose, side, children }: { title: string; kicker: string; onClose: () => void; side: boolean; children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: side ? 0 : 40, x: side ? 40 : 0 }} animate={{ opacity: 1, y: 0, x: 0 }} exit={{ opacity: 0, y: side ? 0 : 40, x: side ? 40 : 0 }} transition={{ type: 'spring', stiffness: 280, damping: 30 }}
      className={`page glass-strong fixed z-30 flex flex-col shadow-2xl ${side ? 'right-4 top-[4.6rem] bottom-4 w-[460px] rounded-3xl' : 'inset-x-0 bottom-0 max-h-[64vh] rounded-t-[2rem]'}`} role="dialog" aria-label={title}>
      <div className="px-6 pt-5 pb-3 flex items-start gap-3">
        <div className="flex-1 min-w-0"><div className="kicker">{kicker}</div><h2 className="serif text-[1.55rem] leading-tight">{title}</h2></div>
        <button className="btn-round" onClick={onClose} aria-label="Fermer"><X size={19} /></button>
      </div>
      <div className="flex-1 overflow-y-auto px-6 pb-8 space-y-4">{children}</div>
    </motion.div>
  );
}

export default function LiveDay() {
  const A = useApp.getState;
  const st = useApp((s) => s.settings), data = useApp((s) => s.data), lastH = useApp((s) => s.history[s.history.length - 1]?.id);
  const W = st.wedding as WeddingCfg; const tz = st.tz; const live = W.live ?? EMPTY;
  const win = useWin();
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = rootRef.current; const sibs = [...(el?.parentElement?.children || [])].filter((c) => c !== el && !c.hasAttribute('aria-live'));
    sibs.forEach((c) => c.setAttribute('inert', '')); return () => sibs.forEach((c) => c.removeAttribute('inert'));
  }, []);

  /* ---------- fenêtre du jour J ---------- */
  const dp = parts(W.date, tz);
  const spanStart = zoned(dp.y, dp.m, dp.d, 7, 30, 0, tz), spanEnd = zoned(dp.y, dp.m, dp.d + 1, 3, 0, 0, tz), L = spanEnd - spanStart;

  /* ---------- horloge : réelle ou simulée ---------- */
  const real = useNow(1000);
  const inDay = real >= spanStart - 6 * 36e5 && real <= spanEnd + 6 * 36e5;
  const lj = useRef(useApp.getState().liveJump).current;
  useEffect(() => { if (lj != null) useApp.setState({ liveJump: null }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [clockMode, setClockMode] = useState<'real' | 'demo'>(lj != null ? 'demo' : inDay ? 'real' : 'demo');
  const [sim, setSim] = useState(lj ?? zoned(dp.y, dp.m, dp.d, 8, 0, 0, tz)); const [speed, setSpeed] = useState(lj != null ? 0 : 60);
  useEffect(() => {
    if (clockMode !== 'demo' || !speed) return;
    const id = setInterval(() => setSim((s) => { const n = s + 250 * speed; if (n >= spanEnd) { setSpeed(0); return spanEnd; } return n; }), 250);
    return () => clearInterval(id);
  }, [clockMode, speed, spanEnd]);
  const now = clockMode === 'real' ? real : sim; const nowRef = useRef(now); nowRef.current = now;
  const isSim = clockMode === 'demo';

  /* ---------- données ---------- */
  const [drawer, setDrawer] = useState<DrawerId>(null); const drawerRef = useRef(drawer); drawerRef.current = drawer;
  const [selId, setSelId] = useState<string | null>(null);
  const log = (text: string, kind: string) => A().setLive((l) => ({ ...l, log: [{ id: uid(), at: nowRef.current, text, sim: isSim, kind }, ...l.log].slice(0, 200) }));
  const firstH = useRef(lastH);
  useEffect(() => { if (lastH === firstH.current) return; firstH.current = lastH; const e = A().history[A().history.length - 1]; if (e) log(e.label, 'edit'); }, [lastH]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key !== 'Escape' || useApp.getState().proposal) return; if (drawerRef.current) setDrawer(null); else A().setHorsLoge(false); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [A]);
  const [wake, setWake] = useState(false); const wakeOk = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  useEffect(() => {
    if (!wake) return; let off = false; let sent: { release: () => Promise<void> } | null = null;
    (navigator as unknown as { wakeLock: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock.request('screen').then((s) => { if (off) void s.release(); else sent = s; }).catch(() => setWake(false));
    return () => { off = true; void sent?.release().catch(() => undefined); };
  }, [wake]);

  const day = useMemo(() => Object.values(data.moments).filter((m) => m.universe === 'wedding' && m.owner === 'me' && m.end > spanStart && m.start < spanEnd && m.ring !== 'finance' && m.ring !== 'memories'), [data.moments, spanStart, spanEnd]);
  const prog = useMemo(() => day.filter((m) => m.ring === 'moments').sort((a, b) => a.start - b.start), [day]);
  const trips = useMemo(() => day.filter((m) => m.ring === 'travel').sort((a, b) => a.start - b.start), [day]);
  const provMoments = useMemo(() => day.filter((m) => m.ring === 'providers'), [day]);
  const cur = [...prog].reverse().find((m) => m.start <= now && now < m.end);
  const nxt = prog.find((m) => m.start > now);
  const enRoute = trips.find((m) => m.start <= now && now < m.end);
  const pool = useMemo(() => Object.values(data.people).filter((p) => p.universe === 'wedding' && ['guest', 'family', 'witness'].includes(p.kind || '') && p.rsvp !== 'declined'), [data.people]);
  const expectedFor = (m: Moment) => m.guestCount ?? (m.attend ? (m.attend.includes('all') ? pool.length : pool.filter((p) => m.attend!.includes(p.group || '')).length) : 0);
  const gm = (cur?.attend ? cur : nxt?.attend ? nxt : [...prog].reverse().find((m) => m.attend && m.end <= now)) as Moment | undefined;
  const team = useMemo(() => Object.values(data.people).filter((p) => p.kind === 'provider' && p.universe === 'wedding').map((p) => {
    const duty = day.filter((m) => m.participants.some((q) => q.personId === p.id)).sort((a, b) => a.start - b.start);
    return { p, duty, first: duty[0] };
  }).filter((x) => x.first).sort((a, b) => a.first.start - b.first.start), [data.people, day]);
  const unconfirmed = team.filter((x) => !live.checkins[x.p.id] && now - x.first.start > 10 * 60000 && now < spanEnd);
  const conflicts = useMemo(() => findConflicts(data, st, spanStart, spanEnd).filter((c) => c.hard), [data, st, spanStart, spanEnd]);
  const memCount = day.reduce((a, m) => a + m.media.length, 0);

  /* ---------- géométrie du cadran ---------- */
  const radial = win.w >= 760 && win.h >= 620;
  const side = win.w >= 1100 && !!drawer;
  const leftPanel = radial && win.w >= 1200;
  const S = leftPanel ? Math.max(340, Math.min(win.w - 392 - (side ? 480 : 0) - 24, win.h - 76 - 24, 840)) : radial ? Math.max(360, Math.min(win.w - (side ? 480 : 0) - 32, win.h - 76 - 300, 820)) : Math.max(290, Math.min(win.w * 0.94, win.h - 56 - 400, 520));
  const dialPx = radial ? S * 0.74 : S; const k = dialPx / 1040;
  const ang = (t: number) => Math.max(0, Math.min(360, ((t - spanStart) / L) * 360));
  const lanes = useMemo(() => {
    const list = [...provMoments].sort((a, b) => a.start - b.start); const ends: number[] = []; const out: { m: Moment; lane: number }[] = [];
    for (const m of list) { let l = ends.findIndex((e) => e <= m.start); if (l < 0) { l = ends.length; ends.push(0); } ends[l] = m.end; out.push({ m, lane: l }); }
    return { out, n: Math.max(1, ends.length) };
  }, [provMoments]);
  const state = (m: Moment) => (m.end <= now ? 'past' : m.start <= now ? 'now' : 'future');
  const openMoment = (id: string) => { setSelId(id); setDrawer('moment'); };
  const inSpan = now >= spanStart && now <= spanEnd;
  const tPar = parts(now, tz);
  const daysTo = Math.ceil((spanStart - now) / 864e5);

  /* ---------- centre du cadran ---------- */
  const phase = now < spanStart ? 'before' : now >= spanEnd ? 'after' : cur ? 'cur' : nxt ? 'gap' : 'after';
  const focusM = phase === 'cur' ? cur : phase === 'before' || phase === 'gap' ? nxt : undefined;
  const kicker = phase === 'cur' ? 'En cours' : phase === 'before' ? (isSim ? 'Préparation' : `J−${daysTo}`) : phase === 'gap' ? 'Prochain moment' : 'Journée terminée';
  const big = S * (radial ? 1 : 1.05); const tfs = Math.max(22, big * 0.066), nfs = Math.max(14, big * 0.031), sfs = Math.max(11.5, big * 0.021);

  /* ---------- actions ---------- */
  const jumps = ([['Préparatifs', 'wm_prepa_c'], ['First look', 'wm_firstlook'], ['Civile', 'wm_civil'], ['Laïque', 'wm_laique'], ['Cocktail', 'wm_cocktail'], ['Dîner', 'wm_diner'], ['Bal', 'wm_bal']] as const).filter(([, id]) => data.moments[id]);
  const jump = (t: number) => { setClockMode('demo'); setSim(Math.max(spanStart, Math.min(spanEnd, t))); };
  const [tgt, setTgt] = useState<'current' | 'next'>('current'); const [mins, setMins] = useState(10); const [traffic, setTraffic] = useState(1.6);
  const [filter, setFilter] = useState<'all' | 'todo' | 'duty'>('all'); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const delayTarget = tgt === 'current' ? cur : nxt;
  const doDelay = () => {
    const m = delayTarget; if (!m) { A().toast(tgt === 'current' ? 'Aucun moment n’est en cours.' : 'Aucun moment à venir.', { essential: true }); return; }
    const ops = tgt === 'current' ? [{ id: m.id, start: m.start, end: m.end + mins * 60000 }] : [{ id: m.id, start: m.start + mins * 60000, end: m.end + mins * 60000 }];
    const plan = chain(data, st, ops, `Retard de ${mins} min`);
    if (!plan) { A().toast('Ce changement n’a aucune conséquence.', { essential: true }); return; }
    A().setProposal(plan, `Live · ${tgt === 'current' ? 'Prolonger' : 'Décaler'} « ${m.title} » de ${mins} min`);
  };
  const setHC = (id: string, n: number) => A().setLive((l) => ({ ...l, headcount: { ...l.headcount, [id]: Math.max(0, n) } }));
  const toggleCheck = (p: Person) => { const had = !!live.checkins[p.id]; A().setLive((l) => { const c = { ...l.checkins }; if (had) delete c[p.id]; else c[p.id] = nowRef.current; return { ...l, checkins: c }; }); log(had ? `${p.company || p.name} : arrivée annulée` : `${p.company || p.name} : arrivée confirmée`, 'team'); };
  const memTarget = cur ?? [...prog].reverse().find((m) => m.end <= now) ?? nxt;
  const addMedia = (media: Moment['media'], label: string) => { if (!memTarget) return; A().updateMoment(memTarget.id, { media: [...memTarget.media, ...media], important: true }, `Live · souvenir : ${memTarget.title}`); void label; };
  const upload = async (f: File) => {
    setBusy(true);
    try { const r = await uploadFile(f, A().workspace); addMedia([{ id: uid(), kind: f.type.startsWith('video') ? 'video' : f.type.startsWith('audio') ? 'audio' : 'photo', url: r.url, text: '', name: f.name, ts: Date.now() }], f.name); A().toast('Fichier ajouté au souvenir.'); }
    catch (e) { A().toast((e as Error).message, { essential: true }); } finally { setBusy(false); }
  };
  const resetSim = () => { setClockMode('demo'); setSim(zoned(dp.y, dp.m, dp.d, 8, 0, 0, tz)); setSpeed(0); A().resetLive(); A().toast('Simulation et journal remis à zéro.'); };

  const badge = (a: (typeof ACTIONS)[number]['id']) => {
    if (a === 'team') return unconfirmed.length ? { t: String(unconfirmed.length), c: '#fcd34d' } : null;
    if (a === 'guests') return gm ? { t: `${live.headcount[gm.id] ?? 0}/${expectedFor(gm)}`, c: '#f0abfc' } : null;
    if (a === 'travel') { const n = trips.find((m) => m.end > now); return n ? { t: fmtTime(n.start, tz), c: '#5eead4' } : null; }
    if (a === 'planb') return conflicts.length ? { t: String(conflicts.length), c: '#f9a8d4' } : null;
    if (a === 'memory') return memCount ? { t: String(memCount), c: '#f9a8d4' } : null;
    return null;
  };

  /* ---------- tiroirs ---------- */
  const renderDrawer = () => {
    if (drawer === 'moment') {
      const m = selId ? data.moments[selId] : undefined;
      if (!m) return <p style={{ color: 'var(--dim)' }}>Ce moment n’existe plus.</p>;
      const ppl = m.participants.map((q) => data.people[q.personId]).filter(Boolean);
      return <>
        <div className="card space-y-2"><div className="serif text-[1.35rem] leading-snug">{m.title}</div><div className="text-[1.05rem] tabular-nums">{fmtTime(m.start, tz)} – {fmtTime(m.end, tz)} <span style={{ color: 'var(--dim)' }}>· {dur(m.end - m.start)}</span></div>{m.location && <div style={{ color: 'var(--dim)' }}>{m.location}</div>}{m.simulated && <Pill c="#a9b8ff">Trajet simulé</Pill>}{m.description && <p className="text-[0.98rem]" style={{ color: 'var(--dim)' }}>{m.description}</p>}</div>
        {ppl.length > 0 && <div className="flex flex-wrap gap-3">{ppl.map((p) => <span key={p.id} className="inline-flex items-center gap-2"><Avatar p={p} size={36} /><span className="text-[0.98rem]">{p.company || p.name}</span></span>)}</div>}
        <LivedPanel m={m} now={now} />
        {m.tasks.length > 0 && <div className="card space-y-2"><div className="lbl">Tâches · {m.tasks.filter((t) => t.done).length}/{m.tasks.length}</div>{m.tasks.map((t) => <button key={t.id} onClick={() => A().updateMoment(m.id, { tasks: m.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) }, `Live · tâche : ${t.text}`)} className="w-full flex items-center gap-3 text-left py-1"><span className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ background: t.done ? 'var(--accent)' : 'var(--glass-2)' }}>{t.done && <Check size={16} />}</span><span className={t.done ? 'line-through opacity-60' : ''}>{t.text}</span></button>)}</div>}
        <button className="btn-ghost w-full" onClick={() => { A().setHorsLoge(false); A().reveal(m.id); }}>Ouvrir la fiche complète</button>
      </>;
    }
    if (drawer === 'delay') return <>
      <p style={{ color: 'var(--dim)' }}>Le moteur de causalité recalcule la suite et vous montre les conséquences avant toute modification. Les prestataires confirmés restent protégés.</p>
      <div className="card space-y-3"><div className="lbl">Que se passe-t-il ?</div>
        <div className="grid gap-2">{([['current', 'Le moment en cours se prolonge', cur], ['next', 'Le prochain moment est décalé', nxt]] as const).map(([id, l, m]) => <button key={id} onClick={() => setTgt(id)} className={`chip !rounded-2xl !py-3 text-left ${tgt === id ? 'chip-on' : ''}`}><div className="font-medium">{l}</div><div className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>{m ? `« ${m.title} » · ${fmtTime(m.start, tz)}–${fmtTime(m.end, tz)}` : 'aucun pour l’instant'}</div></button>)}</div></div>
      <div className="card space-y-3"><div className="lbl">De combien de minutes ?</div>
        <div className="flex flex-wrap gap-2">{[5, 10, 15, 20, 30, 45].map((x) => <button key={x} className={`chip ${mins === x ? 'chip-on' : ''}`} onClick={() => setMins(x)}>{x} min</button>)}</div>
        <div className="flex items-center gap-3"><button className="btn-round" onClick={() => setMins(Math.max(1, mins - 1))} aria-label="Moins une minute"><Minus size={18} /></button><input className="field text-center tabular-nums" inputMode="numeric" value={mins} onChange={(e) => setMins(Math.max(1, Math.min(240, parseInt(e.target.value, 10) || 1)))} aria-label="Minutes" /><button className="btn-round" onClick={() => setMins(Math.min(240, mins + 1))} aria-label="Plus une minute"><Plus size={18} /></button></div></div>
      <button className="btn-solid w-full !py-3.5" onClick={doDelay} disabled={!delayTarget}>Voir les conséquences</button>
    </>;
    if (drawer === 'team') {
      const rows = team.filter((x) => (filter === 'all' ? true : filter === 'todo' ? unconfirmed.some((u) => u.p.id === x.p.id) : x.duty.some((m) => m.start <= now && now < m.end)));
      return <>
        <div className="flex flex-wrap gap-2">{([['all', `Tous · ${team.length}`], ['todo', `À confirmer · ${unconfirmed.length}`], ['duty', 'En service']] as const).map(([id, l]) => <button key={id} className={`chip ${filter === id ? 'chip-on' : ''}`} onClick={() => setFilter(id)}>{l}</button>)}
          <button className="chip ml-auto" onClick={() => { const due = team.filter((x) => x.first.start <= now && !live.checkins[x.p.id]); if (!due.length) { A().toast('Tous les prestataires attendus sont déjà marqués.'); return; } A().setLive((l) => { const c = { ...l.checkins }; due.forEach((x) => { c[x.p.id] = x.first.start; }); return { ...l, checkins: c }; }); log(`${due.length} arrivée(s) confirmée(s) d’un coup`, 'team'); }}>Tous les attendus sont là</button></div>
        {rows.length === 0 && <p style={{ color: 'var(--dim)' }}>Aucun prestataire dans cette vue.</p>}
        {rows.map(({ p, duty, first }) => { const ck = live.checkins[p.id]; const onDuty = duty.find((m) => m.start <= now && now < m.end); const later = duty.find((m) => m.start > now);
          const status = ck ? { c: '#86efac', t: `Arrivé·e à ${fmtTime(ck, tz)}${ck - first.start > 5 * 60000 ? ` · +${Math.round((ck - first.start) / 60000)} min` : ''}` } : now - first.start > 10 * 60000 ? { c: '#fcd34d', t: `Arrivée non confirmée · attendu·e à ${fmtTime(first.start, tz)}` } : { c: '#a9b8ff', t: first.start > now ? `Attendu·e à ${fmtTime(first.start, tz)} · dans ${rel(first.start - now)}` : `Attendu·e à ${fmtTime(first.start, tz)}` };
          return <div key={p.id} className="card !p-3.5 space-y-2.5"><div className="flex items-center gap-3"><Avatar p={p} size={50} ring={onDuty ? '#86efac' : p.color} /><div className="min-w-0 flex-1"><div className="text-[1.05rem] font-semibold truncate">{p.company || p.name}</div><div className="text-[0.9rem] truncate" style={{ color: 'var(--dim)' }}>{p.trade} · {p.name}</div></div></div>
            <div className="flex flex-wrap items-center gap-2"><Pill c={status.c}>{status.t}</Pill>{onDuty && <Pill c="#86efac">En service</Pill>}</div>
            <div className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>{onDuty ? `Maintenant : ${onDuty.title}` : later ? `Ensuite : ${later.title} · ${fmtTime(later.start, tz)}` : 'Service terminé'}</div>
            <div className="flex gap-2"><button className={ck ? 'btn-ghost flex-1' : 'btn-solid flex-1'} onClick={() => toggleCheck(p)}>{ck ? 'Annuler l’arrivée' : 'Marquer arrivé·e'}</button><a className="btn-ghost inline-flex items-center justify-center gap-2" href={`tel:${(p.phone || '').replace(/\s/g, '')}`} aria-label={`Appeler ${p.name}`}><Phone size={16} />Appeler</a><button className="btn-ghost" onClick={() => { A().setHorsLoge(false); A().openProfile(p.id); }}>Fiche</button></div></div>; })}
        <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>Aucune géolocalisation : l’arrivée est déclarée par vous. <SimBadge /> Numéros fictifs : « Appeler » ouvre simplement l’application téléphone de votre appareil.</p>
      </>;
    }
    if (drawer === 'guests') {
      const exp = gm ? expectedFor(gm) : 0; const hc = gm ? live.headcount[gm.id] ?? 0 : 0; const pct = exp ? Math.min(1, hc / exp) : 0;
      const diets = Object.entries(pool.reduce<Record<string, number>>((a, p) => { if (p.diet) a[p.diet] = (a[p.diet] || 0) + 1; return a; }, {}));
      const wait = Object.values(data.people).filter((p) => p.universe === 'wedding' && p.rsvp === 'pending' && p.kind !== 'provider');
      return <>
        {gm ? <div className="card space-y-4"><div><div className="lbl !mb-0.5">Comptage</div><div className="serif text-[1.25rem] leading-snug">{gm.title}</div><div className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>{fmtTime(gm.start, tz)} – {fmtTime(gm.end, tz)} · {gm.location}</div></div>
          <div className="flex items-center gap-5"><div className="relative w-28 h-28 shrink-0"><svg viewBox="-60 -60 120 120" className="w-full h-full -rotate-90"><circle r={50} fill="none" stroke="var(--fg)" strokeOpacity={0.12} strokeWidth={9} /><circle r={50} fill="none" stroke="#f0abfc" strokeWidth={9} strokeLinecap="round" strokeDasharray={`${pct * 314} 314`} /></svg><div className="absolute inset-0 flex flex-col items-center justify-center"><div className="serif text-[1.9rem] leading-none tabular-nums">{hc}</div><div className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>sur {exp}</div></div></div>
            <div className="flex-1 grid grid-cols-2 gap-2">{[[-1, '−1'], [1, '+1'], [5, '+5'], [10, '+10']].map(([d, l]) => <button key={l} className="btn-ghost" onClick={() => setHC(gm.id, hc + (d as number))}>{l}</button>)}</div></div>
          <div className="flex gap-2"><button className="btn-solid flex-1" onClick={() => { setHC(gm.id, exp); log(`${gm.title} : tous les invités présents (${exp})`, 'guests'); }}>Tous présents</button><button className="btn-ghost flex-1" onClick={() => setHC(gm.id, 0)}>Remettre à 0</button></div>
          {hc !== exp && hc > 0 && <p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>{hc > exp ? `${hc - exp} de plus que prévu.` : `${exp - hc} invité·e·s à attendre.`}</p>}
          <button className="btn-ghost w-full" onClick={() => log(`${gm.title} : ${hc} invités comptés sur ${exp}`, 'guests')}>Noter ce comptage dans le journal</button></div>
          : <p style={{ color: 'var(--dim)' }}>Aucun moment avec invités pour l’instant.</p>}
        <div className="card space-y-2"><div className="lbl">Invités par groupe</div>{W.groups.map((g) => { const all = Object.values(data.people).filter((p) => p.group === g.id); return <div key={g.id} className="flex items-center gap-3"><span className="w-3 h-3 rounded-full" style={{ background: g.color }} /><span className="flex-1">{g.name}</span><span className="tabular-nums" style={{ color: 'var(--dim)' }}>{all.filter((p) => p.rsvp === 'accepted').length} confirmés · {all.filter((p) => p.rsvp === 'pending').length} en attente</span></div>; })}</div>
        {diets.length > 0 && <div className="card space-y-2"><div className="lbl">Régimes à signaler au traiteur</div>{diets.map(([d, n]) => <div key={d} className="flex justify-between"><span>{d}</span><b className="tabular-nums">{n}</b></div>)}</div>}
        {wait.length > 0 && <div className="card space-y-2"><div className="lbl">Sans réponse · {wait.length}</div><div className="flex flex-wrap gap-2.5">{wait.slice(0, 10).map((p) => <span key={p.id} className="inline-flex items-center gap-2 rounded-full pl-1 pr-3 py-1" style={{ background: 'var(--glass-2)' }}><Avatar p={p} size={28} /><span className="text-[0.9rem]">{p.name.split(' ')[0]}</span></span>)}</div></div>}
        <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>Comptage manuel, sans capteur ni liste d’émargement connectée. <SimBadge /></p>
      </>;
    }
    if (drawer === 'travel') return <>
      <div className="card space-y-3"><div className="flex items-center gap-2"><div className="lbl !mb-0 flex-1">Si le trafic change</div><SimBadge /></div>
        <div className="flex gap-2">{([[0.85, 'Fluide'], [1, 'Normal'], [1.6, 'Dense']] as const).map(([v, l]) => <button key={l} className={`chip flex-1 ${traffic === v ? 'chip-on' : ''}`} onClick={() => setTraffic(v)}>{l}</button>)}</div>
        <button className="btn-solid w-full" onClick={() => A().recalcTravel(traffic)}>Recalculer les trajets</button></div>
      {trips.map((m) => { const a = W.venues.find((v) => v.id === m.fromVenue), b = W.venues.find((v) => v.id === m.toVenue); const s2 = m.end <= now ? { c: '#86efac', t: 'Arrivé' } : m.start <= now ? { c: '#5eead4', t: `En route · arrivée dans ${rel(m.end - now)}` } : { c: '#a9b8ff', t: `Départ dans ${rel(m.start - now)}` };
        return <div key={m.id} className="card !p-4 space-y-2"><button className="text-left w-full" onClick={() => openMoment(m.id)}><div className="text-[1.02rem] font-semibold leading-snug">{m.title}</div><div className="text-[0.92rem] tabular-nums" style={{ color: 'var(--dim)' }}>{fmtTime(m.start, tz)} → {fmtTime(m.end, tz)} · ≈ {Math.round((m.end - m.start) / 60000)} min simulées</div></button>
          <div className="flex items-center gap-2 flex-wrap"><Pill c={s2.c}>{s2.t}</Pill><button className="btn-ghost inline-flex items-center gap-2 !py-1.5 !px-3" onClick={() => A().openWorld({ t: Math.max(m.start, Math.min(now, m.end)), focus: { view: 'trips', legId: m.id } })}>Voir sur THE WORLD</button>{a && b && <a className="btn-ghost inline-flex items-center gap-2 !py-1.5 !px-3" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lng}&destination=${b.lat},${b.lng}&travelmode=driving`}><ExternalLink size={14} />Itinéraire</a>}</div></div>; })}
      <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>Durées calculées par HORS LOGE à partir de la distance (simulation). « Itinéraire » ouvre simplement Google Maps dans un nouvel onglet : aucune intégration ni suivi en direct.</p>
    </>;
    if (drawer === 'planb') return <>
      <div className="card space-y-3"><div className="lbl">Conflits du jour · {conflicts.length}</div>{conflicts.length === 0 && <p style={{ color: '#86efac' }}>Aucun conflit détecté.</p>}
        {conflicts.map((c) => <div key={c.id} className="space-y-2 pb-3 border-b last:border-0 last:pb-0" style={{ borderColor: 'var(--glass-b)' }}><div className="flex gap-3"><AlertTriangle size={20} className="shrink-0 mt-0.5" style={{ color: '#f9a8d4' }} /><div><div className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>{fmtTime(c.at, tz)}</div><div className="text-[1rem] leading-snug">{c.message}</div></div></div><button className="btn-solid w-full" onClick={() => { const p = resolveConflict(data, st, c); if (!p) { A().toast('Aucune solution automatique : modifiez l’un des moments.', { essential: true }); return; } A().setProposal(p, `Live · ${p.title}`); }}>Proposer une solution</button></div>)}</div>
      <div className="lbl">Scénarios · et si… ?</div>
      {W.scenarios.map((sc) => <div key={sc.id} className="card space-y-2"><div className="font-semibold leading-snug">{sc.name}</div><p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>{sc.desc}</p><button className="btn-ghost w-full" onClick={() => A().applyScenario(sc.id)}>Simuler les conséquences</button></div>)}
    </>;
    if (drawer === 'memory') return <>
      <div className="card space-y-1"><div className="lbl !mb-0.5">Associé à</div><div className="text-[1.1rem] font-semibold leading-snug">{memTarget ? memTarget.title : 'Aucun moment'}</div>{memTarget && <div className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>{fmtTime(memTarget.start, tz)} – {fmtTime(memTarget.end, tz)}</div>}</div>
      <div className="card space-y-3"><textarea className="field" rows={3} placeholder="Une phrase, une émotion, un fou rire…" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn-solid w-full" disabled={!note.trim() || !memTarget} onClick={() => { addMedia([{ id: uid(), kind: 'text', text: note.trim(), ts: Date.now() }], 'note'); setNote(''); A().toast('Souvenir ajouté.'); }}>Ajouter le texte</button>
        <button className="btn-ghost w-full" disabled={busy || !memTarget} onClick={() => fileRef.current?.click()}><Camera size={17} className="inline mr-2 -mt-0.5" />{busy ? 'Envoi…' : 'Photo, vidéo ou son'}</button>
        <input ref={fileRef} type="file" hidden accept="image/*,video/*,audio/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(f); }} /></div>
      {memTarget && <button className="btn-ghost w-full" onClick={() => A().updateMoment(memTarget.id, { important: !memTarget.important }, `Live · ${memTarget.important ? 'retirer' : 'marquer'} important`)}><Star size={16} className="inline mr-2 -mt-0.5" />{memTarget.important ? 'Retirer des moments importants' : 'Marquer comme moment important'}</button>}
      {memTarget && memTarget.media.length > 0 && <div className="grid grid-cols-2 gap-2">{memTarget.media.map((x) => x.kind === 'photo' && x.url ? <img key={x.id} src={x.url} alt={x.text || 'Souvenir'} className="rounded-2xl w-full aspect-[4/3] object-cover" /> : <div key={x.id} className="card !p-3 col-span-2"><p className="text-[0.98rem]">{x.kind === 'text' ? `« ${x.text} »` : x.name || x.kind}</p></div>)}</div>}
      <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>Les fichiers téléversés sont réellement enregistrés (3 Mo maximum) et visibles dans la mémoire vivante.</p>
    </>;
    if (drawer === 'journal') return <>
      <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={() => A().setLive((l) => ({ ...l, log: [] }))} disabled={!live.log.length}>Effacer le journal</button></div>
      {live.log.length === 0 && <p style={{ color: 'var(--dim)' }}>Rien pour l’instant. Les arrivées, comptages et modifications du programme apparaissent ici.</p>}
      {live.log.map((e) => <div key={e.id} className="flex gap-3 items-start py-1.5 border-b last:border-0" style={{ borderColor: 'var(--glass-b)' }}><span className="tabular-nums text-[0.95rem] w-14 shrink-0 font-semibold">{fmtTime(e.at, tz)}</span><span className="flex-1 leading-snug">{e.text}</span><span className="badge shrink-0" style={{ color: e.sim ? 'var(--glow)' : '#86efac' }}>{e.sim ? 'simulé' : 'réel'}</span></div>)}
    </>;
    if (drawer === 'info') return <>
      <div className="card space-y-2"><div className="lbl" style={{ color: '#86efac' }}>Réel</div>{['Horloge de votre appareil (mode « Heure réelle »)', 'Vos modifications, enregistrées et synchronisées', 'Photos et fichiers téléversés', 'Liens « Itinéraire » et « Appeler » (ouvrent vos applications)'].map((x) => <div key={x} className="flex gap-2"><Check size={17} className="shrink-0 mt-1" style={{ color: '#86efac' }} />{x}</div>)}</div>
      <div className="card space-y-2"><div className="lbl" style={{ color: 'var(--glow)' }}>Démonstration</div>{['Camille & Gabriel, invités, prestataires, lieux et budget', 'Heure de répétition (mode « Simulation »)', 'Durées de trajet : calculées, pas mesurées', 'Numéros de téléphone et adresses e-mail'].map((x) => <div key={x} className="flex gap-2"><span className="w-1.5 h-1.5 rounded-full mt-2.5 shrink-0" style={{ background: 'var(--glow)' }} />{x}</div>)}</div>
      <div className="card space-y-2"><div className="lbl" style={{ color: '#fcd34d' }}>Non connecté</div>{['Géolocalisation des prestataires ou des invités', 'Messagerie, SMS et e-mail', 'Intelligence artificielle : les propositions viennent du moteur de causalité, par règles'].map((x) => <div key={x} className="flex gap-2"><X size={17} className="shrink-0 mt-1" style={{ color: '#fcd34d' }} />{x}</div>)}</div>
      {wakeOk ? <button className="btn-ghost w-full" onClick={() => setWake(!wake)} aria-pressed={wake}>{wake ? 'Écran maintenu allumé · désactiver' : 'Garder l’écran allumé'}</button> : <p className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>Maintien de l’écran allumé non pris en charge par ce navigateur.</p>}
      <button className="btn-ghost w-full" onClick={() => { const W = useApp.getState().settings.wedding; if (W && !printFiche(useApp.getState().data, useApp.getState().settings, W)) A().toast('La fenêtre d’impression a été bloquée : autorisez les fenêtres pour imprimer la fiche.', { essential: true }); }}>
        <BookOpen size={16} className="inline mr-2 -mt-0.5" />Imprimer la fiche du Jour J
      </button>
      <p className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>Une page A4 : le déroulé, les lieux, les prestataires, la légende des états et les hypothèses. Elle porte une empreinte : si le programme change, vous saurez laquelle circule.</p>
      <button className="btn-ghost w-full" onClick={resetSim}><RotateCcw size={16} className="inline mr-2 -mt-0.5" />Réinitialiser la simulation et le journal</button>
    </>;
    return null;
  };
  const titles: Record<string, [string, string]> = { delay: ['Retard ou prolongation', 'Moteur de causalité'], team: ['Équipe du jour J', `${team.length} prestataires`], guests: ['Invités', 'Présence et comptage'], travel: ['Trajets', 'Déplacements simulés'], planb: ['Plan B', 'Conflits et scénarios'], memory: ['Souvenir', 'Garder une trace'], journal: ['Journal du live', `${live.log.length} entrée${live.log.length > 1 ? 's' : ''}`], info: ['Réel ou démonstration', 'Transparence'], moment: ['Moment', 'Détail'] };

  /* ---------- rendu ---------- */
  const R = { prog: 402, prov: 330, trav: 262 };
  const Dial = (
    <svg viewBox="-520 -520 1040 1040" width={dialPx} height={dialPx} className="block" style={{ overflow: 'visible' }} role="group" aria-label="Cadran de la journée">
      <defs>
        <linearGradient id="lvtg" gradientUnits="userSpaceOnUse" x1="-460" y1="0" x2="460" y2="0"><stop offset="0" stopColor="#3b82f6" /><stop offset=".5" stopColor="#7c5cff" /><stop offset="1" stopColor="#f472b6" /></linearGradient>
        <filter id="lvglow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <radialGradient id="lvhalo" r="50%"><stop offset="0" stopColor="#7c6cff" stopOpacity=".2" /><stop offset=".75" stopColor="#7c6cff" stopOpacity=".04" /><stop offset="1" stopColor="#7c6cff" stopOpacity="0" /></radialGradient>
      </defs>
      <circle r={520} fill="url(#lvhalo)" pointerEvents="none" />
      <circle r={462} fill="none" stroke="var(--fg)" strokeOpacity={0.1} />
      <circle r={214} fill="var(--bg)" fillOpacity={0.55} stroke="url(#lvtg)" strokeWidth={8} filter="url(#lvglow)" pointerEvents="none" />
      {[[R.prog, 54], [R.prov, 96], [R.trav, 34]].map(([r, t]) => <circle key={r} r={r} fill="none" stroke="var(--fg)" strokeOpacity={0.05} strokeWidth={t} />)}
      {Array.from({ length: Math.floor(L / 1800000) + 1 }, (_, i) => { const t = spanStart + i * 1800000; const a = ang(t); const hr = parts(t, tz).mi === 0; const p1 = pt(458, a), p2 = pt(hr ? 438 : 446, a); const lab = pt(488, a);
        return <g key={i}><line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="var(--fg)" strokeWidth={hr ? 3 : 1.2} opacity={hr ? 0.9 : 0.4} />{hr && <text x={lab.x} y={lab.y} textAnchor="middle" dominantBaseline="central" fontSize={radial ? 40 : 44} fill="var(--fg)" opacity={0.92} style={{ fontFamily: 'var(--font-serif)', fontWeight: 500 }}>{String(parts(t, tz).h).padStart(2, '0')}</text>}</g>; })}
      {inSpan && <path d={arcD(446, 0, Math.max(0.5, ang(now)))} fill="none" stroke="url(#lvtg)" strokeWidth={6} strokeLinecap="round" filter="url(#lvglow)" pointerEvents="none" />}
      {prog.map((m) => { const a0 = ang(m.start), a1 = Math.max(ang(m.end), a0 + 1.4); const s = state(m); const sel = cur?.id === m.id;
        return <g key={m.id} opacity={s === 'past' ? 0.45 : 1} className={s === 'now' ? 'pulse-now' : undefined} role="button" tabIndex={0} aria-label={`${m.title}, ${fmtTime(m.start, tz)} à ${fmtTime(m.end, tz)}`} onClick={() => openMoment(m.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && openMoment(m.id)} style={{ cursor: 'pointer' }}>
          <title>{`${m.title} · ${fmtTime(m.start, tz)}–${fmtTime(m.end, tz)}`}</title>{sel && <path d={arcD(R.prog, a0, a1)} fill="none" stroke="var(--fg)" strokeWidth={46} strokeLinecap="round" />}
          <path d={arcD(R.prog, a0, a1)} fill="none" stroke={m.color || '#a5b4fc'} strokeWidth={38} strokeLinecap="round" /><path d={arcD(R.prog, Math.max(0, a0 - 1), a1 + 1)} fill="none" stroke="transparent" strokeWidth={56} /></g>; })}
      {lanes.out.map(({ m, lane }) => { const a0 = ang(m.start), a1 = Math.max(ang(m.end), a0 + 1.2); const lt = Math.min(16, 90 / lanes.n - 2); const r = R.prov + 44 - (lt + 2) * (lane + 0.5); const s = state(m);
        return <g key={m.id} opacity={s === 'past' ? 0.4 : 1} role="button" tabIndex={0} aria-label={m.title} onClick={() => openMoment(m.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && openMoment(m.id)} style={{ cursor: 'pointer' }}><title>{`${m.title} · ${fmtTime(m.start, tz)}–${fmtTime(m.end, tz)}`}</title><path d={arcD(r, a0, a1)} fill="none" stroke={m.color || '#a5b4fc'} strokeWidth={lt} strokeLinecap="round" /><path d={arcD(r, a0, a1)} fill="none" stroke="transparent" strokeWidth={Math.max(lt, 18)} /></g>; })}
      {trips.map((m) => { const a0 = ang(m.start), a1 = Math.max(ang(m.end), a0 + 1.6); const s = state(m);
        return <g key={m.id} opacity={s === 'past' ? 0.45 : 1} className={s === 'now' ? 'pulse-now' : undefined} role="button" tabIndex={0} aria-label={m.title} onClick={() => openMoment(m.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && openMoment(m.id)} style={{ cursor: 'pointer' }}><title>{`${m.title} · ${fmtTime(m.start, tz)}–${fmtTime(m.end, tz)} (simulé)`}</title><path d={arcD(R.trav, a0, a1)} fill="none" stroke={m.color || '#5eead4'} strokeWidth={22} strokeLinecap="round" strokeDasharray="14 9" /><path d={arcD(R.trav, a0, a1)} fill="none" stroke="transparent" strokeWidth={34} /></g>; })}
      {([[R.prog, 'moments'], [R.prov, 'providers'], [R.trav, 'travel']] as const).map(([r, g]) => <g key={g} transform={`translate(0 ${-r})`} pointerEvents="none"><circle r={24} fill="var(--bg)" fillOpacity={0.85} stroke="var(--glass-b)" /><g transform="scale(1.1) translate(-12 -12)" fill="none" stroke="var(--fg)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={GLYPH[g] || GLYPH.moments} /></g></g>)}
      {phase === 'cur' && cur && <path d={arcD(226, 0, Math.max(1, Math.min(359.5, ((now - cur.start) / (cur.end - cur.start)) * 360)))} fill="none" stroke="var(--fg)" strokeOpacity={0.85} strokeWidth={5} strokeLinecap="round" pointerEvents="none" />}
      {inSpan && (() => { const a = ang(now); const p1 = pt(232, a), p2 = pt(452, a); const h = pt(452, a); return <g pointerEvents="none"><line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="var(--fg)" strokeWidth={2.2} filter="url(#lvglow)" /><circle cx={h.x} cy={h.y} r={9} fill="var(--fg)" /></g>; })()}
    </svg>
  );

  const Center = (
    <button onClick={() => { const m = focusM || cur; if (m) openMoment(m.id); }} aria-label="Détail du moment" className="absolute rounded-full flex flex-col items-center justify-center text-center focus-visible:outline-none" style={{ left: '50%', top: '50%', width: dialPx * 0.405, height: dialPx * 0.405, transform: 'translate(-50%,-50%)', gap: Math.max(3, big * 0.007) }}>
      <span className="tabular-nums leading-none flex items-baseline" style={{ fontSize: tfs, fontWeight: 600, letterSpacing: '-.03em', fontFamily: 'var(--font-serif)' }}>{fmtTime(now, tz)}<span style={{ fontSize: tfs * 0.4, marginLeft: 4, color: 'var(--glow)', fontWeight: 400 }}>{String(tPar.s).padStart(2, '0')}</span></span>
      <span className="inline-flex items-center gap-1.5 font-semibold uppercase" style={{ fontSize: sfs * 0.86, letterSpacing: '.1em', color: phase === 'cur' ? '#f9a8d4' : 'var(--glow)' }}>{phase === 'cur' && <span className="w-2 h-2 rounded-full pulse-now" style={{ background: '#f472b6' }} />}{kicker}</span>
      <span className="leading-tight font-medium" style={{ fontSize: nfs, maxWidth: '96%', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{phase === 'after' ? 'Merci Camille & Gabriel' : focusM ? focusM.title : '—'}</span>
      {phase === 'cur' && cur && <span className="tabular-nums font-semibold" style={{ fontSize: nfs * 1.05, color: 'var(--glow)' }}>{cd(cur.end - now)}<span className="font-normal" style={{ fontSize: sfs, color: 'var(--dim)' }}> restant</span></span>}
      {(phase === 'gap' || phase === 'before') && nxt && <span className="tabular-nums" style={{ fontSize: sfs * 1.1, color: 'var(--dim)' }}>dans {rel(nxt.start - now)}</span>}
      {phase === 'after' && <span style={{ fontSize: sfs, color: 'var(--dim)' }}>{prog.length} moments vécus</span>}
      {enRoute && enRoute.id !== focusM?.id && radial && <span className="inline-flex items-center gap-1.5" style={{ fontSize: sfs, color: '#5eead4' }}><Car size={sfs + 2} />En route</span>}
    </button>
  );

  const actionBtn = (a: (typeof ACTIONS)[number], round?: boolean) => { const b = badge(a.id); const on = drawer === a.id;
    return <button key={a.id} onClick={() => setDrawer(on ? null : a.id)} aria-pressed={on} aria-label={a.label} className={round ? 'group absolute rounded-full flex flex-col items-center justify-center hover:scale-110 transition-transform' : 'relative rounded-2xl flex flex-col items-center justify-center gap-1.5 py-3 glass'}
      style={round ? { width: S * 0.13, height: S * 0.13, left: '50%', top: '50%', transform: 'translate(-50%,-50%)', background: `radial-gradient(circle at 35% 30%, ${a.color}55, ${a.color}14 70%)`, boxShadow: `0 0 30px ${a.color}33, inset 0 0 0 ${on ? 2 : 1}px ${a.color}${on ? 'cc' : '66'}` } : { boxShadow: on ? `inset 0 0 0 2px ${a.color}` : undefined }}>
      <a.Icon size={round ? Math.max(22, S * 0.034) : 25} style={{ color: a.color }} /><span className="font-medium" style={{ fontSize: round ? Math.max(12.5, S * 0.019) : '0.95rem' }}>{a.label}</span>
      {b && <span className="absolute -top-1 -right-1 min-w-[26px] h-[26px] px-1.5 rounded-full text-[0.78rem] font-semibold flex items-center justify-center tabular-nums" style={{ background: b.c, color: '#111' }}>{b.t}</span>}
    </button>; };

  return (
    <motion.div ref={rootRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2, ease: 'easeInOut' }} className="fixed inset-0 z-[60] overflow-y-auto overflow-x-hidden" style={{ ...DARK, background: 'radial-gradient(ellipse at 50% 45%, #0d0c22 0%, #020208 62%, #000 100%)', color: '#f6f5ff' }} role="dialog" aria-label="Jour J Live">
      <header className="sticky top-0 z-20 flex items-center gap-3 px-3 sm:px-6 h-14 sm:h-[4.6rem]" style={{ background: 'linear-gradient(#05051a, rgba(5,5,26,.0))' }}>
        <button onClick={() => A().setHorsLoge(false)} className="btn-round sm:!w-auto sm:px-4 sm:gap-2 sm:!rounded-full shrink-0" aria-label="Quitter le live"><ArrowLeft size={19} /><span className="hidden sm:inline text-[0.95rem]">Quitter</span></button>
        <button className="shrink-0 font-semibold tracking-widest text-sm" onClick={() => A().setLanding(true)} aria-label="AIME · retour à l’accueil">AIME®</button>
        <div className="flex-1 text-center min-w-0"><div className="inline-flex items-center gap-2 text-[0.92rem] sm:text-[1.05rem] font-semibold tracking-[.14em]"><span className="relative flex w-2.5 h-2.5"><span className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping" style={{ background: '#f472b6' }} /><span className="relative inline-flex rounded-full w-2.5 h-2.5" style={{ background: '#f472b6' }} /></span>JOUR J — LIVE</div><div className="hidden sm:block text-[0.88rem] truncate" style={{ color: 'var(--dim)' }}>Qu’est-ce qui compte maintenant ?</div></div>
        <button className="chip shrink-0" onClick={() => { A().setHorsLoge(false); A().setSoundLive(true, null); }}>Musique</button>
        <button className="chip hidden sm:inline-flex items-center gap-2 !text-[0.85rem]" onClick={() => setDrawer(drawer === 'info' ? null : 'info')} aria-label="Réel ou démonstration"><SimBadge /><span>Camille & Gabriel</span></button>
        <button className="btn-round shrink-0" onClick={() => setDrawer(drawer === 'info' ? null : 'info')} aria-label="Réel ou démonstration" aria-pressed={drawer === 'info'}><Info size={19} /></button>
      </header>

      <div style={{ paddingRight: side && !leftPanel ? 480 : 0, transition: 'padding .4s cubic-bezier(.2,.8,.2,1)' }}>
        <div className="relative" style={{ width: S, height: S, marginLeft: leftPanel ? `calc(392px + (100vw - 392px - ${side ? 480 : 0}px - ${S}px) / 2)` : 'auto', marginRight: leftPanel ? 0 : 'auto', transition: 'margin .4s cubic-bezier(.2,.8,.2,1)' }}>
          <div className="absolute" style={{ left: (S - dialPx) / 2, top: (S - dialPx) / 2, width: dialPx, height: dialPx }}>{Dial}{Center}</div>
          {radial && ACTIONS.map((a, i) => { const th = ((i * 60 + 30) * Math.PI) / 180; return <div key={a.id} className="absolute inset-0 pointer-events-none"><div className="relative w-full h-full"><div style={{ position: 'absolute', left: `${50 + 43.5 * Math.sin(th)}%`, top: `${50 - 43.5 * Math.cos(th)}%`, width: 0, height: 0 }} className="pointer-events-auto">{actionBtn(a, true)}</div></div></div>; })}
        </div>

        {leftPanel ? null : (
        <div className="mx-auto w-full px-3 sm:px-6 pb-8 pt-2 space-y-3" style={{ maxWidth: 1080 }}>
          {!radial && <div className="grid grid-cols-3 gap-2">{ACTIONS.map((a) => actionBtn(a))}</div>}
          <div className="flex flex-wrap items-stretch gap-3">
            <button onClick={() => nxt && openMoment(nxt.id)} disabled={!nxt} className="glass rounded-3xl px-4 py-3 text-left flex-1 min-w-[15rem] flex items-center gap-4"><div className="shrink-0"><div className="serif text-[1.5rem] leading-none tabular-nums">{nxt ? fmtTime(nxt.start, tz) : '—'}</div><div className="text-[0.78rem] uppercase tracking-[.08em] mt-1" style={{ color: 'var(--dim)' }}>Ensuite</div></div><div className="min-w-0"><div className="text-[1.02rem] font-medium leading-snug truncate">{nxt ? nxt.title : 'Plus rien au programme'}</div>{nxt && <div className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>dans {rel(nxt.start - now)}{nxt.location ? ` · ${nxt.location}` : ''}</div>}</div></button>
            <div className="flex flex-wrap items-center gap-2">
              {unconfirmed.length > 0 && <button className="chip !py-2.5" onClick={() => { setFilter('todo'); setDrawer('team'); }} style={{ color: '#fcd34d' }}>{unconfirmed.length} arrivée{unconfirmed.length > 1 ? 's' : ''} à confirmer</button>}
              {conflicts.length > 0 && <button className="chip !py-2.5" onClick={() => setDrawer('planb')} style={{ color: '#f9a8d4' }}>{conflicts.length} conflit{conflicts.length > 1 ? 's' : ''}</button>}
              <button className="chip !py-2.5 inline-flex items-center gap-2" onClick={() => setDrawer(drawer === 'journal' ? null : 'journal')}><BookOpen size={16} />Journal · {live.log.length}</button>
            </div>
          </div>

          <div className="glass rounded-3xl px-4 py-3 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex rounded-full p-0.5" style={{ background: 'var(--glass-2)' }} role="tablist" aria-label="Horloge">{([['real', 'Heure réelle'], ['demo', 'Simulation']] as const).map(([id, l]) => <button key={id} role="tab" aria-selected={clockMode === id} onClick={() => setClockMode(id)} className="px-4 py-1.5 rounded-full text-[0.92rem] font-medium" style={{ background: clockMode === id ? 'var(--fg)' : 'transparent', color: clockMode === id ? 'var(--ink)' : 'var(--dim)' }}>{l}</button>)}</div>
              {isSim ? <span className="text-[0.88rem]" style={{ color: 'var(--glow)' }}>Heure fictive du 26 juin 2027 · {fmtShort(sim, tz)}</span> : <span className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>{inDay ? 'Heure de votre appareil' : `Le jour J est dans ${Math.max(0, Math.ceil((spanStart - real) / 864e5))} jours : utilisez la simulation`}</span>}
            </div>
            {isSim && <>
              <div className="flex items-center gap-2 flex-wrap">
                <button className="btn-round" onClick={() => jump(sim - 15 * 60000)} aria-label="Reculer de 15 minutes"><SkipBack size={18} /></button>
                <button className="btn-round" style={{ background: 'var(--fg)', color: 'var(--ink)' }} onClick={() => setSpeed(speed ? 0 : 60)} aria-label={speed ? 'Pause' : 'Lecture'}>{speed ? <Pause size={19} /> : <Play size={19} />}</button>
                <button className="btn-round" onClick={() => jump(sim + 15 * 60000)} aria-label="Avancer de 15 minutes"><SkipForward size={18} /></button>
                <div className="flex gap-1">{SPEEDS.map((v) => <button key={v} className={`chip !px-3 !py-1.5 ${speed === v ? 'chip-on' : ''}`} onClick={() => setSpeed(v)} aria-pressed={speed === v}>×{v}</button>)}</div>
                <button className="btn-ghost !px-3 !py-2 ml-auto" onClick={resetSim}><RotateCcw size={15} className="inline mr-1.5 -mt-0.5" />Recommencer</button>
              </div>
              <input type="range" className="hl-range" min={spanStart} max={spanEnd} step={60000} value={Math.round(sim / 60000) * 60000} onChange={(e) => jump(+e.target.value)} aria-label="Heure de la simulation" aria-valuetext={fmtTime(sim, tz)} />
              <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1">{jumps.map(([l, id]) => <button key={id} className="chip shrink-0 !py-1.5" onClick={() => jump((data.moments[id] as Moment).start - 5 * 60000)}>{l}</button>)}</div>
            </>}
          </div>
        </div>)}
      </div>
      {leftPanel && <aside className="fixed left-6 bottom-6 z-10 w-[360px] space-y-3 max-h-[calc(100vh-6.2rem)] overflow-y-auto no-scrollbar">
          <div className="flex flex-wrap items-stretch gap-3">
            <button onClick={() => nxt && openMoment(nxt.id)} disabled={!nxt} className="glass rounded-3xl px-4 py-3 text-left flex-1 min-w-[15rem] flex items-center gap-4"><div className="shrink-0"><div className="serif text-[1.5rem] leading-none tabular-nums">{nxt ? fmtTime(nxt.start, tz) : '—'}</div><div className="text-[0.78rem] uppercase tracking-[.08em] mt-1" style={{ color: 'var(--dim)' }}>Ensuite</div></div><div className="min-w-0"><div className="text-[1.02rem] font-medium leading-snug truncate">{nxt ? nxt.title : 'Plus rien au programme'}</div>{nxt && <div className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>dans {rel(nxt.start - now)}{nxt.location ? ` · ${nxt.location}` : ''}</div>}</div></button>
            <div className="flex flex-wrap items-center gap-2">
              {unconfirmed.length > 0 && <button className="chip !py-2.5" onClick={() => { setFilter('todo'); setDrawer('team'); }} style={{ color: '#fcd34d' }}>{unconfirmed.length} arrivée{unconfirmed.length > 1 ? 's' : ''} à confirmer</button>}
              {conflicts.length > 0 && <button className="chip !py-2.5" onClick={() => setDrawer('planb')} style={{ color: '#f9a8d4' }}>{conflicts.length} conflit{conflicts.length > 1 ? 's' : ''}</button>}
              <button className="chip !py-2.5 inline-flex items-center gap-2" onClick={() => setDrawer(drawer === 'journal' ? null : 'journal')}><BookOpen size={16} />Journal · {live.log.length}</button>
            </div>
          </div>

          <div className="glass rounded-3xl px-4 py-3 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex rounded-full p-0.5" style={{ background: 'var(--glass-2)' }} role="tablist" aria-label="Horloge">{([['real', 'Heure réelle'], ['demo', 'Simulation']] as const).map(([id, l]) => <button key={id} role="tab" aria-selected={clockMode === id} onClick={() => setClockMode(id)} className="px-4 py-1.5 rounded-full text-[0.92rem] font-medium" style={{ background: clockMode === id ? 'var(--fg)' : 'transparent', color: clockMode === id ? 'var(--ink)' : 'var(--dim)' }}>{l}</button>)}</div>
              {isSim ? <span className="text-[0.88rem]" style={{ color: 'var(--glow)' }}>Heure fictive du 26 juin 2027 · {fmtShort(sim, tz)}</span> : <span className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>{inDay ? 'Heure de votre appareil' : `Le jour J est dans ${Math.max(0, Math.ceil((spanStart - real) / 864e5))} jours : utilisez la simulation`}</span>}
            </div>
            {isSim && <>
              <div className="flex items-center gap-2 flex-wrap">
                <button className="btn-round" onClick={() => jump(sim - 15 * 60000)} aria-label="Reculer de 15 minutes"><SkipBack size={18} /></button>
                <button className="btn-round" style={{ background: 'var(--fg)', color: 'var(--ink)' }} onClick={() => setSpeed(speed ? 0 : 60)} aria-label={speed ? 'Pause' : 'Lecture'}>{speed ? <Pause size={19} /> : <Play size={19} />}</button>
                <button className="btn-round" onClick={() => jump(sim + 15 * 60000)} aria-label="Avancer de 15 minutes"><SkipForward size={18} /></button>
                <div className="flex gap-1">{SPEEDS.map((v) => <button key={v} className={`chip !px-3 !py-1.5 ${speed === v ? 'chip-on' : ''}`} onClick={() => setSpeed(v)} aria-pressed={speed === v}>×{v}</button>)}</div>
                <button className="btn-ghost !px-3 !py-2 ml-auto" onClick={resetSim}><RotateCcw size={15} className="inline mr-1.5 -mt-0.5" />Recommencer</button>
              </div>
              <input type="range" className="hl-range" min={spanStart} max={spanEnd} step={60000} value={Math.round(sim / 60000) * 60000} onChange={(e) => jump(+e.target.value)} aria-label="Heure de la simulation" aria-valuetext={fmtTime(sim, tz)} />
              <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1">{jumps.map(([l, id]) => <button key={id} className="chip shrink-0 !py-1.5" onClick={() => jump((data.moments[id] as Moment).start - 5 * 60000)}>{l}</button>)}</div>
            </>}
          </div>
      </aside>}

      <AnimatePresence>{drawer && <Drawer key={drawer} side={side} title={drawer === 'moment' ? (selId && data.moments[selId]?.title) || 'Moment' : titles[drawer][0]} kicker={titles[drawer][1]} onClose={() => setDrawer(null)}>{renderDrawer()}</Drawer>}</AnimatePresence>
      <ProposalModal />
    </motion.div>
  );

}
