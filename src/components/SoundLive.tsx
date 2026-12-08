import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Clock, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../lib/store';
import { Avatar } from './Wedding';
import { Chip, Cover, QUOTE, TrackListen, patchCue, statusExtra, useDayClock, useSound } from './SoundCore';
import { CUE_KIND, CUE_STATUS, LIVE_FLAG, cueTracks } from '../lib/soundtrack';
import { deck } from '../lib/deck';
import { dur, fmtShort, fmtTime } from '../lib/tz';
import type { LiveFlag, Moment } from '../lib/types';

const DARK = { '--bg': '#000000', '--bg2': '#0b0b0b', '--fg': '#f6f5ff', '--ink': '#05051a', '--dim': 'rgba(246,245,255,.76)', '--faint': 'rgba(200,196,255,.16)', '--glass': 'rgba(255,255,255,.09)', '--glass-2': 'rgba(255,255,255,.14)', '--glass-b': 'rgba(255,255,255,.2)', '--glass-hi': 'rgba(255,255,255,.28)' } as React.CSSProperties;
const FLAGS: LiveFlag[] = ['ready', 'playing', 'done', 'late', 'unavailable'];

export default function SoundLive() {
  const A = useApp.getState; const forId = useApp((s) => s.soundLiveFor); const history = useApp((s) => s.history); const S = useSound(); const { st, cues, artists, music, people } = S; const tz = st.tz;
  const [aid, setAid] = useState<string | null>(forId); const [lateOpen, setLateOpen] = useState(false); const [simOpen, setSimOpen] = useState(false);
  const mine = useMemo(() => (aid ? cues.filter((c) => c.sound?.artistId === aid) : cues), [cues, aid]);
  const S0 = (mine[0]?.start ?? Date.now()) - 36e5, E0 = (mine[mine.length - 1]?.end ?? Date.now()) + 36e5; const clock = useDayClock(S0, E0, mine[0] ? mine[0].start - 20 * 60000 : undefined); const t = clock.t;
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') A().setSoundLive(false); }; window.addEventListener('keydown', k); return () => { window.removeEventListener('keydown', k); deck.stop(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = mine.find((c) => c.start <= t && t < c.end); const next = mine.find((c) => c.start > t); const focus = cur ?? next; const art = aid ? people[aid] : undefined;
  const T = (x: number) => fmtTime(x, tz, st.hour12); const tzp = new Intl.DateTimeFormat('fr-FR', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: st.hour12 }).formatToParts(t);
  const hh = tzp.find((p) => p.type === 'hour')?.value, mm = tzp.find((p) => p.type === 'minute')?.value, ss = tzp.find((p) => p.type === 'second')?.value;
  const changes = useMemo(() => {
    const ids = new Set<string>(); for (const c of mine) { ids.add(c.id); if (c.sound?.forMoment) ids.add(c.sound.forMoment); }
    return history.filter((h) => !h.label.startsWith('LIVE ·') && Object.keys(h.moments).some((k) => ids.has(k))).slice(-5).reverse().map((h) => {
      const k = Object.keys(h.moments).find((x) => ids.has(x)) as string; const [b, a] = h.moments[k]; const m = a || b;
      const txt = b && a && b.start !== a.start ? `${m?.title} : ${T(b.start)} → ${T(a.start)}` : b && !a ? `${m?.title} : supprimé` : !b && a ? `${m?.title} : ajouté` : `${m?.title} : mis à jour`;
      return { id: h.id, ts: h.ts, label: h.label, txt };
    });
  }, [history, mine]); // eslint-disable-line react-hooks/exhaustive-deps
  const flag = (c: Moment, f: LiveFlag, late?: number) => { patchCue(c, music, { live: { flag: f, at: Date.now(), late } }, {}, `LIVE · ${LIVE_FLAG[f].fr} : ${c.title}`); setLateOpen(false); A().toast(`${LIVE_FLAG[f].fr}${late ? ` +${late} min` : ''} signalé pour « ${c.title} ».`, { essential: true }); };
  const confirmIt = (c: Moment) => patchCue(c, music, { status: 'confirmed' }, statusExtra('confirmed', c.sound?.artistId), 'Confirmation de l’artiste');
  const remaining = cur ? cur.end - t : next ? next.start - t : 0; const prog = cur ? (t - cur.start) / (cur.end - cur.start) : 0;
  const trk = focus ? cueTracks(focus, music) : [];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="page fixed inset-0 z-[62] overflow-y-auto" style={{ ...DARK, background: 'radial-gradient(ellipse 80% 50% at 15% 0%, rgba(124,92,255,.35), transparent 70%), radial-gradient(ellipse 70% 50% at 100% 20%, rgba(244,114,182,.22), transparent 70%), #05051a', color: '#fff' }} role="dialog" aria-label="Mode LIVE pour DJ et musiciens">
      <div className="mx-auto w-full px-4 sm:px-8 pt-4 pb-10 space-y-5" style={{ maxWidth: 1100 }}>
        <header className="flex items-center gap-3 flex-wrap">
          <button className="btn-round" onClick={() => A().setSoundLive(false)} aria-label="Quitter le mode LIVE"><X size={19} /></button>
          <button className="chip font-semibold tracking-widest" onClick={() => A().setLanding(true)} aria-label="AIME · retour à l’accueil">AIME®</button>
          {st.universe === 'wedding' && !!st.wedding && <button className="chip" onClick={() => { A().setSoundLive(false); A().setHorsLoge(true); }}>Retour au Jour J</button>}
          <div className="min-w-0 flex-1 basis-[11rem]"><div className="kicker !tracking-[.12em] sm:!tracking-[.2em]">LE MONDE AIME · SOUNDTRACK · LIVE</div><div className="text-[1.05rem] font-semibold flex items-center gap-2">{art ? <><Avatar p={art} size={30} />{art.name} <span className="font-normal" style={{ color: 'var(--dim)' }}>· {art.trade}</span></> : 'Coordination · toutes les interventions'}</div></div>
          <select className="field !w-full sm:!w-auto order-last sm:order-none" value={aid || ''} onChange={(e) => setAid(e.target.value || null)} aria-label="Artiste"><option value="">Toutes les interventions</option>{artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
          <span className="rounded-full px-3 py-1.5 text-[0.82rem] font-semibold tracking-[.08em]" style={{ background: clock.sim ? 'color-mix(in srgb,#fbbf24 22%,transparent)' : 'color-mix(in srgb,#4ade80 20%,transparent)', color: clock.sim ? '#fcd34d' : '#86efac' }}>{clock.sim ? `SIMULATION · réel ${T(clock.real)}` : 'HEURE RÉELLE'}</span>
        </header>

        <section className="text-center py-2" aria-live="off">
          <div className="serif tabular-nums leading-none" style={{ fontSize: 'clamp(5.2rem, 24vw, 15rem)', fontWeight: 300, letterSpacing: '-.04em', textShadow: '0 6px 70px rgba(124,92,255,.6)' }}>{hh}<span className="opacity-60">:</span>{mm}<span className="align-top opacity-60" style={{ fontSize: '0.26em', marginLeft: '.1em' }}>{ss}</span></div>
          <div className="text-[1rem] sm:text-[1.15rem]" style={{ color: 'var(--dim)' }}>{fmtShort(t, tz)}</div>
        </section>

        {mine.length === 0 ? <div className="card text-center py-10">Aucune intervention attribuée{art ? ` à ${art.name}` : ''}.</div> : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-5">
            <section className="glass-strong rounded-[2rem] p-5 sm:p-7 space-y-4" aria-label="Moment en cours">
              <div className="flex items-center gap-2 flex-wrap"><span className="text-[0.86rem] font-semibold tracking-[.14em] uppercase" style={{ color: cur ? '#a5b4fc' : 'var(--dim)' }}>{cur ? 'En cours' : 'Prochaine intervention'}</span>{focus && <Chip c={CUE_STATUS[focus.sound!.status].c}>{CUE_STATUS[focus.sound!.status].fr}</Chip>}{focus?.sound?.live && <Chip c={LIVE_FLAG[focus.sound.live.flag].c}>{LIVE_FLAG[focus.sound.live.flag].fr}{focus.sound.live.late ? ` +${focus.sound.live.late} min` : ''}</Chip>}</div>
              {focus ? <>
                <h2 className="serif leading-tight" style={{ fontSize: 'clamp(2rem, 6vw, 3.6rem)' }}>{focus.title}</h2>
                <div className="flex items-baseline gap-4 flex-wrap"><span className="serif tabular-nums" style={{ fontSize: 'clamp(2.2rem, 6vw, 3.8rem)' }}>{T(focus.start)}</span><span className="text-[1.2rem]" style={{ color: 'var(--dim)' }}>→ {T(focus.end)} · {dur(focus.end - focus.start)} · {CUE_KIND[focus.sound!.kind].fr}</span></div>
                <div><div className="flex justify-between text-[1.05rem] tabular-nums mb-1.5"><span>{cur ? 'Temps restant' : 'Début dans'}</span><b className="serif text-[1.8rem] leading-none">{dur(Math.max(0, remaining))}</b></div>{cur && <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--glass-2)' }}><div className="h-full rounded-full" style={{ width: `${Math.min(100, prog * 100)}%`, background: 'linear-gradient(90deg,#818cf8,#f472b6)' }} /></div>}</div>
                {focus.sound!.kind === 'silence' ? <div className="rounded-2xl p-4 text-[1.15rem] leading-snug" style={{ background: 'var(--glass-2)' }}>Silence volontaire : aucune musique sur ce moment.</div> : <div className="space-y-2.5"><div className="lbl">Morceau prévu</div>{trk.length === 0 && <p className="text-[1.05rem]" style={{ color: 'var(--dim)' }}>{focus.sound!.status === 'free' ? 'Liberté artistique : aucun titre imposé.' : 'Aucun morceau n’est encore choisi.'}</p>}
                  {trk.map((tr) => <div key={tr.id} className="rounded-2xl p-3 space-y-2" style={{ background: 'var(--glass-2)' }}><div className="flex items-center gap-3"><Cover t={tr} size={60} /><div className="min-w-0 flex-1"><div className="text-[1.25rem] font-semibold leading-snug">{tr.title}</div><div className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>{tr.artist}</div></div></div><TrackListen t={tr} />{tr.note && <p className="text-[0.95rem] leading-snug"><b>Note :</b> {tr.note}</p>}</div>)}</div>}
                {focus.sound!.notes && <div className="rounded-2xl p-4" style={{ background: 'color-mix(in srgb,#818cf8 18%,transparent)' }}><div className="lbl">Consignes des mariés</div><p className="text-[1.25rem] leading-snug whitespace-pre-wrap">{focus.sound!.notes}</p></div>}
                {focus.sound!.needs && <p className="text-[0.98rem]" style={{ color: 'var(--dim)' }}><b style={{ color: '#fff' }}>Besoins :</b> {focus.sound!.needs}</p>}
              </> : <p className="text-[1.2rem]">Plus aucune intervention aujourd’hui. Merci pour cette belle journée.</p>}
            </section>
            <aside className="space-y-4">
              {focus && <section className="glass rounded-[1.6rem] p-4 sm:p-5 space-y-3" aria-label="Signaler">
                <div className="lbl">Signaler{art ? '' : ' (coordination)'}</div>
                <div className="grid grid-cols-2 gap-2.5">{FLAGS.map((f) => { const on = focus.sound!.live?.flag === f; return <button key={f} onClick={() => (f === 'late' ? setLateOpen(!lateOpen) : flag(focus, f))} aria-pressed={on} className="rounded-2xl px-3 py-4 text-[1.1rem] font-semibold" style={{ background: on ? LIVE_FLAG[f].c : 'var(--glass-2)', color: on ? '#05051a' : '#fff', boxShadow: on ? `0 0 26px -4px ${LIVE_FLAG[f].c}` : undefined }}>{LIVE_FLAG[f].fr}</button>; })}</div>
                {lateOpen && <div className="flex flex-wrap gap-2">{[5, 10, 15, 20, 30].map((m) => <button key={m} className="chip !text-[1rem] !py-2" onClick={() => flag(focus, 'late', m)}>+{m} min</button>)}</div>}
                {focus.sound!.artistId && focus.sound!.status !== 'confirmed' && <button className="btn-solid w-full !py-3.5" onClick={() => confirmIt(focus)}><Check size={16} className="inline mr-1.5 -mt-0.5" />Je confirme cette intervention</button>}
                <p className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>Un retard signalé ne décale rien automatiquement : les mariés ou la coordination proposent un nouvel horaire, avec aperçu des conséquences.</p>
              </section>}
              {next && cur && <section className="glass rounded-[1.6rem] p-4 sm:p-5 space-y-1.5" aria-label="Prochaine intervention"><div className="lbl">Ensuite</div><div className="flex items-baseline gap-3"><span className="serif text-[2.2rem] leading-none tabular-nums">{T(next.start)}</span><span className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>dans {dur(Math.max(0, next.start - t))}</span></div><div className="text-[1.15rem] font-semibold leading-snug">{next.title}</div>{next.sound?.notes && <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>{next.sound.notes}</p>}</section>}
              <section className="glass rounded-[1.6rem] p-4 sm:p-5 space-y-2" aria-label="Changements validés"><div className="lbl">Changements validés</div>{changes.length === 0 ? <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>Aucun changement depuis la dernière version.</p> : changes.map((c) => <div key={c.id} className="text-[0.98rem] leading-snug"><b>{c.txt}</b><div className="text-[0.8rem]" style={{ color: 'var(--dim)' }}>{c.label} · {fmtTime(c.ts, tz, st.hour12)}</div></div>)}</section>
              <section className="glass rounded-[1.6rem] p-4 space-y-2"><div className="lbl">Programme de {art ? art.name.split(' ')[0] : 'la journée'}</div><div className="space-y-1">{mine.map((c) => <div key={c.id} className="flex items-center gap-3 text-[0.98rem]" style={{ opacity: c.end <= t ? 0.45 : 1 }}><span className="tabular-nums w-[3.6rem] shrink-0 font-semibold">{T(c.start)}</span><span className="flex-1 truncate">{c.title}</span>{c.sound?.live && <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: LIVE_FLAG[c.sound.live.flag].c }} />}{c === cur && <Chip c="#a5b4fc">en cours</Chip>}</div>)}</div></section>
            </aside>
          </div>)}

        <footer className="space-y-3">
          <div className="rounded-2xl px-4 py-3 flex gap-3 text-[0.95rem] leading-snug" style={{ background: 'var(--glass-2)' }}><ShieldCheck size={19} className="shrink-0 mt-0.5" style={{ color: '#86efac' }} /><span><b>Aucune diffusion automatique.</b> L’application ne lance jamais de musique pendant le mariage : l’artiste lance, mixe et arrête sa prestation.</span></div>
          <div className="flex items-center gap-2 flex-wrap"><button className="chip" onClick={() => setSimOpen(!simOpen)}><Clock size={13} className="inline mr-1 -mt-0.5" />{simOpen ? 'Masquer la simulation' : 'Répéter en simulation'}</button>{clock.sim && clock.inWin && <button className="chip" onClick={() => clock.setMode('real')}>Revenir à l’heure réelle</button>}</div>
          {simOpen && <div className="glass rounded-2xl p-3.5 space-y-2"><input type="range" className="hl-range w-full" min={S0} max={E0} step={60000} value={Math.round(t / 60000) * 60000} onChange={(e) => clock.jump(+e.target.value)} aria-label="Heure simulée" aria-valuetext={T(t)} /><div className="flex flex-wrap gap-1.5">{mine.map((c) => <button key={c.id} className="chip !text-[0.82rem]" onClick={() => clock.jump(c.start - 5 * 60000)}>{T(c.start)} {c.title.length > 20 ? c.title.slice(0, 19) + '…' : c.title}</button>)}</div><p className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>Heure simulée : elle n’agit que sur cet écran, jamais sur le programme réel.</p></div>}
          <p className="serif italic text-center text-[1.15rem]" style={{ color: 'var(--dim)' }}>{QUOTE}</p>
        </footer>
      </div>
    </motion.div>
  );
}
