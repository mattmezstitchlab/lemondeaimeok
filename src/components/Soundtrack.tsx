import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Check, Clock, Disc3, Download, ExternalLink, FileAudio, ListMusic, Mic2, Music2, Pencil, Plus, Radio, Search, ShieldCheck, Trash2, Upload, Users, X } from 'lucide-react';
import Page from './Page';
import { useApp } from '../lib/store';
import { Avatar } from './Wedding';
import { AddCue, Chip, Cover, CueDetails, Lbl, QUOTE, TrackListen, Wave, artistOf, moveCue, patchCue, useDayClock, useSound } from './SoundCore';
import { CUE_KIND, CUE_STATUS, LIVE_FLAG, SOURCE, cueTracks, detectSource, embedOf, fmtDur, searchUrl } from '../lib/soundtrack';
import { deck } from '../lib/deck';
import { arcD, pt } from '../lib/geo';
import { dayStart, dur, fmtShort, fmtTime } from '../lib/tz';
import { uploadFile, deleteUploaded } from '../lib/upload';
import { uid, type MemCat, type MemPerm, type Moment, type Person, type SourceKind, type Track } from '../lib/types';
import { waveBars } from '../lib/soundtrack';

type Tab = 'dial' | 'timeline' | 'studio' | 'artists' | 'live' | 'memory';
const TABS: { id: Tab; label: string; Icon: typeof Music2 }[] = [
  { id: 'dial', label: 'Cadran musical', Icon: Disc3 }, { id: 'timeline', label: 'Timeline', Icon: Clock }, { id: 'studio', label: 'Playlist', Icon: ListMusic }, { id: 'artists', label: 'Artistes', Icon: Mic2 }, { id: 'live', label: 'Mode LIVE', Icon: Radio }, { id: 'memory', label: 'Mémoire sonore', Icon: FileAudio },
];

/* ================================================================ CADRAN MUSICAL */
function MusicDial({ cues, d0, t, sel, onSel, laneIds, people, tz, h12 }: { cues: Moment[]; d0: number; t: number; sel: string | null; onSel: (id: string) => void; laneIds: string[]; people: Record<string, Person>; tz: string; h12: boolean }) {
  const ang = (x: number) => ((x - d0) / 864e5) * 360; const R0 = 168, STEP = 28, LT = 21; const rOf = (c: Moment) => R0 - Math.max(0, laneIds.indexOf(c.sound?.artistId || 'libre')) * STEP;
  const aT = ang(t) % 360; const cur = cues.find((c) => c.start <= t && t < c.end);
  return (
    <svg viewBox="-215 -215 430 430" className="w-full h-auto" role="group" aria-label="Cadran musical : les interventions de la journée">
      <defs><radialGradient id="mdg"><stop offset="0" stopColor="#7c5cff" stopOpacity=".16" /><stop offset="1" stopColor="#3b82f6" stopOpacity=".03" /></radialGradient></defs>
      <circle r={204} fill="url(#mdg)" stroke="rgba(255,255,255,.22)" strokeWidth="1.2" />
      {Array.from({ length: 24 }, (_, h) => { const a = h * 15; const p0 = pt(h % 3 === 0 ? 190 : 196, a), p1 = pt(204, a); return <line key={h} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke="rgba(255,255,255,.55)" strokeWidth={h % 3 === 0 ? 1.6 : 1} />; })}
      {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => { const p = pt(180, h * 15); return <text key={h} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize="10.5" fontWeight="600" fill="rgba(255,255,255,.82)">{String(h).padStart(2, '0')}</text>; })}
      {laneIds.map((id, i) => <circle key={id} r={R0 - i * STEP - 8} fill="none" stroke="rgba(255,255,255,.1)" strokeDasharray="1 5" />)}
      {cues.map((c) => {
        const r = rOf(c); const a0 = ang(c.start), a1 = Math.max(ang(c.end), a0 + 1.4); const s = c.sound!; const on = sel === c.id; const col = c.color || '#a5b4fc'; const art = artistOf(c, people);
        const len = (((a1 - a0) * Math.PI) / 180) * r; const n = Math.max(4, Math.min(100, Math.floor(len / 3.8))); const bars = waveBars(c.id, n); const sil = s.kind === 'silence'; const amb = s.kind === 'ambience';
        const avR = 10.5; const avOn = !!art && len > 44; const p0 = pt(r, a0 % 360); const cid = `mdav-${c.id}`;
        return (
          <g key={c.id} role="button" tabIndex={0} aria-label={`${c.title}, ${fmtTime(c.start, tz, h12)}${c.status === 'tentative' ? ', proposé, non confirmé' : ''}`} onClick={() => onSel(c.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSel(c.id)} style={{ cursor: 'pointer' }} opacity={sel && !on ? 0.5 : 1}>
            <path d={arcD(r, a0 % 360, (a0 % 360) + (a1 - a0))} fill="none" stroke="transparent" strokeWidth={LT + 10} />
            {on && <path d={arcD(r, a0 % 360, (a0 % 360) + (a1 - a0))} fill="none" stroke="#fff" strokeWidth={LT + 5} strokeLinecap="round" />}
            <path d={arcD(r, a0 % 360, (a0 % 360) + (a1 - a0))} fill="none" stroke={col} strokeWidth={LT} strokeLinecap="round" strokeOpacity={sil ? 0.4 : 1} strokeDasharray={c.status === 'tentative' ? '6 4' : undefined} />
            <g stroke="#05051a" strokeLinecap="round" strokeOpacity={0.6} strokeWidth="1.7">{bars.map((b, k) => { const a = a0 + ((a1 - a0) * (k + 0.5)) / n; const h = sil ? 1.6 : amb ? LT * (0.22 + 0.18 * Math.sin(k / 3)) : LT * 0.8 * b; const q0 = pt(r - h / 2, a % 360), q1 = pt(r + h / 2, a % 360); return <line key={k} x1={q0.x} y1={q0.y} x2={q1.x} y2={q1.y} />; })}</g>
            {avOn && art && <g transform={`translate(${p0.x} ${p0.y})`}><clipPath id={cid}><circle r={avR} /></clipPath>{art.photo ? <image href={art.photo} x={-avR} y={-avR} width={avR * 2} height={avR * 2} clipPath={`url(#${cid})`} preserveAspectRatio="xMidYMid slice" /> : <circle r={avR} fill={art.color} />}<circle r={avR} fill="none" stroke="#fff" strokeWidth="1.8" /></g>}
          </g>
        );
      })}
      <g pointerEvents="none"><line x1="0" y1="0" x2={pt(206, aT).x} y2={pt(206, aT).y} stroke="#fff" strokeWidth="1.6" strokeDasharray="2 4" opacity=".85" /><circle cx={pt(206, aT).x} cy={pt(206, aT).y} r="5" fill="#fff" /></g>
      <text y={-16} textAnchor="middle" fontSize="38" fontWeight="600" fill="#fff" className="tabular-nums">{fmtTime(t, tz, h12)}</text>
      <text y={10} textAnchor="middle" fontSize="11.5" fill="rgba(255,255,255,.8)">{cur ? (cur.title.length > 26 ? `${cur.title.slice(0, 25)}…` : cur.title) : 'Entre deux interventions'}</text>
      <text y={28} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,.55)">{cues.length} intervention{cues.length > 1 ? 's' : ''}</text>
    </svg>
  );
}
function DialTab({ S: c }: { S: ReturnType<typeof useSound> }) {
  const A = useApp.getState; const { st, cues, people, prog, W } = c; const tz = st.tz;
  const d0 = dayStart(W?.date ?? Date.now(), tz); const S = Math.min(...cues.map((x) => x.start), W?.date ?? Date.now()) - 36e5, E = Math.max(...cues.map((x) => x.end), (W?.date ?? Date.now()) + 36e5) + 36e5;
  const clock = useDayClock(S, E, W?.date); const [sel, setSel] = useState<string | null>(null); const [add, setAdd] = useState(false);
  const laneIds = useMemo(() => { const ids = [...new Set(cues.map((x) => x.sound?.artistId || 'libre'))]; return ids.sort((a, b) => (a === 'libre' ? 1 : b === 'libre' ? -1 : 0)); }, [cues]);
  const cue = cues.find((x) => x.id === sel);
  const T = (x: number) => fmtTime(x, tz, st.hour12);
  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)] gap-8 items-start">
      <div className="space-y-4">
        <div className="mx-auto w-full max-w-[560px] rounded-full" style={{ background: 'color-mix(in srgb, var(--bg) 80%, transparent)', backdropFilter: 'blur(22px)', WebkitBackdropFilter: 'blur(22px)' }}><MusicDial cues={cues} d0={d0} t={clock.t} sel={sel} onSel={setSel} laneIds={laneIds} people={people} tz={tz} h12={st.hour12} /></div>
        <div className="flex flex-wrap gap-2 justify-center">{laneIds.map((id) => { const a = id === 'libre' ? null : people[id]; return <span key={id} className="inline-flex items-center gap-2 rounded-full pl-1 pr-3 py-1 text-[0.86rem]" style={{ background: 'var(--glass-2)' }}>{a ? <Avatar p={a} size={26} /> : <span className="w-[26px] h-[26px] rounded-full flex items-center justify-center" style={{ background: 'var(--glass-b)' }}><Music2 size={14} /></span>}{a ? a.name.split(' ')[0] : 'Libre & silences'}</span>; })}</div>
        <div className="glass rounded-2xl p-3.5 space-y-2.5"><div className="flex items-center gap-2 flex-wrap"><span className="text-[0.82rem] font-semibold tracking-[.1em] px-2.5 py-1 rounded-full" style={{ background: clock.sim ? 'color-mix(in srgb,#fbbf24 22%,transparent)' : 'color-mix(in srgb,#4ade80 20%,transparent)', color: clock.sim ? '#fcd34d' : '#86efac' }}>{clock.sim ? 'SIMULATION' : 'HEURE RÉELLE'}</span><span className="tabular-nums text-[0.95rem]">{T(clock.t)}</span>{clock.sim && <span className="text-[0.85rem]" style={{ color: 'var(--dim)' }}>· heure réelle {T(clock.real)}</span>}</div>
          <input type="range" className="hl-range w-full" min={S} max={E} step={60000} value={Math.round(clock.t / 60000) * 60000} onChange={(e) => clock.jump(+e.target.value)} aria-label="Heure du cadran musical" aria-valuetext={T(clock.t)} /></div>
        <div className="flex flex-wrap gap-2 justify-center"><button className="btn-solid" onClick={() => setAdd(!add)}><Plus size={15} className="inline mr-1.5 -mt-0.5" />Ajouter une intervention</button>
          <button className="btn-ghost" onClick={() => { A().setPanel(null); A().setSelRing('soundtrack'); useApp.setState({ focus: W?.date ?? Date.now(), follow: false, zoomTarget: 3 }); }}>Voir sur le cadran HORS LOGE</button></div>
        {add && <AddCue onDone={(id) => { setAdd(false); if (id) setSel(id); }} />}
      </div>
      <div className="min-w-0 xl:sticky xl:top-28">
        {cue ? <CueDetails key={cue.id} cue={cue} onClose={() => setSel(null)} onOpenMoment={(id) => { const m = prog.find((p) => p.id === id); if (m) { A().setPanel(null); A().select(m.id); } }} />
          : <div className="card text-center space-y-3 py-10"><Disc3 size={34} className="mx-auto" style={{ color: 'var(--glow)' }} /><p className="text-[1.05rem]">Touchez un arc pour voir le morceau, l’artiste, la durée, le moment associé, le prestataire, le lieu, le statut et les consignes.</p><p className="serif italic text-[1.2rem]" style={{ color: 'var(--dim)' }}>{QUOTE}</p></div>}
      </div>
    </div>
  );
}
/* ================================================================ TIMELINE (la partition) */
function TimelineTab({ S }: { S: ReturnType<typeof useSound> }) {
  const A = useApp.getState; const { st, cues, prog, people, music } = S; const T = (x: number) => fmtTime(x, st.tz, st.hour12); const [add, setAdd] = useState<string | null>(null); const [open, setOpen] = useState<string | null>(null);
  const orphans = cues.filter((c) => !c.sound?.forMoment || !prog.some((p) => p.id === c.sound?.forMoment));
  const Card = ({ c }: { c: Moment }) => { const s = c.sound!; const art = artistOf(c, people); const trk = cueTracks(c, music); const stat = CUE_STATUS[s.status]; const on = open === c.id;
    return (
      <div className="card !p-3 space-y-2" style={{ borderLeft: `4px solid ${c.color || '#a5b4fc'}` }}>
        <button className="w-full text-left flex items-center gap-3" onClick={() => setOpen(on ? null : c.id)} aria-expanded={on}>
          {art ? <Avatar p={art} size={42} /> : <span className="w-[42px] h-[42px] rounded-full flex items-center justify-center shrink-0" style={{ background: 'var(--glass-2)' }}><Music2 size={19} /></span>}
          <div className="min-w-0 flex-1"><div className="text-[1rem] font-semibold leading-snug truncate">{c.title}</div><div className="text-[0.84rem] tabular-nums truncate" style={{ color: 'var(--dim)' }}>{T(c.start)}–{T(c.end)} · {dur(c.end - c.start)} · {CUE_KIND[s.kind].fr}{trk[0] ? ` · ${trk[0].title}` : ''}</div></div>
          <Chip c={stat.c}>{stat.fr}</Chip></button>
        <div className="opacity-70"><Wave id={c.id} n={60} h={16} color={c.color || '#a5b4fc'} /></div>
        {on && <div className="pt-1 space-y-3"><div className="flex flex-wrap gap-1.5">{[-5, 5, 15].map((m) => <button key={m} className="chip !text-[0.82rem]" onClick={() => moveCue(c, m)}>{m > 0 ? '+' : '−'}{Math.abs(m)} min</button>)}</div><CueDetails cue={c} embedded onClose={() => setOpen(null)} onOpenMoment={(id) => { A().setPanel(null); A().select(id); }} /></div>}
      </div>); };
  return (
    <div className="space-y-5">
      <p className="text-[1rem]" style={{ color: 'var(--dim)' }}>Chaque moment du programme porte sa musique : un morceau, une playlist, une ambiance, un artiste en live ou un silence volontaire. Les interventions suivent le décalage de leur moment.</p>
      {prog.map((m) => { const mine = cues.filter((c) => c.sound?.forMoment === m.id); return (
        <section key={m.id} className="space-y-2.5">
          <div className="flex items-baseline gap-3 flex-wrap"><span className="serif text-[1.7rem] leading-none tabular-nums">{T(m.start)}</span><h3 className="text-[1.15rem] font-semibold">{m.title}</h3><span className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>{dur(m.end - m.start)}</span>
            <span className="ml-auto flex gap-2"><button className="chip" onClick={() => A().requestMove(m.id, undefined, m.start + 15 * 60000, m.end + 15 * 60000, `Retard de « ${m.title} »`)} title="Voir les conséquences sur les musiciens, playlists et interventions">Si +15 min de retard</button><button className="chip" onClick={() => setAdd(add === m.id ? null : m.id)}><Plus size={13} className="inline mr-1 -mt-0.5" />Musique</button></span></div>
          {mine.length === 0 && add !== m.id && <p className="text-[0.9rem] pl-1" style={{ color: 'var(--dim)' }}>Aucune musique associée. Le silence est un choix valable.</p>}
          <div className="space-y-2 pl-1">{mine.map((c) => <Card key={c.id} c={c} />)}</div>
          {add === m.id && <AddCue forMoment={m} onDone={(id) => { setAdd(null); if (id) setOpen(id); }} />}
        </section>); })}
      {orphans.length > 0 && <section className="space-y-2.5"><h3 className="text-[1.15rem] font-semibold">Interventions indépendantes</h3><div className="space-y-2">{orphans.map((c) => <Card key={c.id} c={c} />)}</div></section>}
    </div>
  );
}

/* ================================================================ STUDIO (playlist) */
const STATUS_T: Record<Track['status'], { fr: string; c: string }> = { requested: { fr: 'Demande des mariés', c: '#fcd34d' }, proposed: { fr: 'Proposé par l’artiste', c: '#f9a8d4' }, confirmed: { fr: 'Confirmé par l’artiste', c: '#86efac' } };
function AddTrack({ S, artistId, onDone }: { S: ReturnType<typeof useSound>; artistId?: string; onDone: () => void }) {
  const A = useApp.getState; const { setMusic, artists } = S; const art = artists.find((a) => a.id === artistId);
  const [f, setF] = useState({ title: '', artist: art?.name || '', src: 'link' as 'link' | 'file' | 'none', url: '', original: false, rights: false, dur: '', note: '', cover: '', status: (artistId ? 'proposed' : 'requested') as Track['status'] });
  const [file, setFile] = useState<File | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const fr = useRef<HTMLInputElement>(null); const cv = useRef<HTMLInputElement>(null);
  const kind = f.url ? detectSource(f.url) : 'none'; const emb = embedOf(f.url);
  const pickFile = (x: File) => { setErr(''); if (!x.type.startsWith('audio/')) { setErr('Choisissez un fichier audio.'); return; } if (x.size > 3 * 1024 * 1024) { setErr('Fichier trop volumineux (3 Mo maximum) : utilisez un lien YouTube, Spotify, Apple Music ou Deezer, ou compressez le fichier.'); return; } setFile(x); const a = new Audio(URL.createObjectURL(x)); a.onloadedmetadata = () => { if (Number.isFinite(a.duration)) setF((s) => ({ ...s, dur: fmtDur(a.duration), title: s.title || x.name.replace(/\.[^.]+$/, '') })); }; };
  const save = async () => {
    setErr(''); if (!f.title.trim()) { setErr('Donnez un titre au morceau.'); return; }
    if (f.src === 'link' && f.url && !/^https:\/\//i.test(f.url.trim())) { setErr('Collez un lien complet commençant par https://'); return; }
    if (f.src === 'file' && (!file)) { setErr('Sélectionnez un fichier audio.'); return; }
    if (f.src === 'file' && !f.rights) { setErr('Confirmez que vous avez les droits d’utilisation de ce fichier.'); return; }
    setBusy(true);
    try {
      let url = f.src === 'link' ? f.url.trim() || undefined : undefined; if (f.src === 'file' && file) url = (await uploadFile(file, A().workspace)).url;
      const m = /^(\d+):(\d{1,2})$/.exec(f.dur.trim()); const durSec = m ? +m[1] * 60 + +m[2] : undefined;
      const t: Track = { id: uid(), title: f.title.trim(), artist: f.artist.trim() || '—', artistId, durSec, src: f.src === 'file' ? 'file' : f.src === 'link' ? (f.url ? kind : 'none') : 'none', url, cover: f.cover || undefined, by: artistId ? 'artist' : 'couple', status: f.status, original: f.original || undefined, rights: f.src === 'file' ? true : undefined, note: f.note.trim() || undefined };
      setMusic((m2) => ({ ...m2, tracks: [...m2.tracks, t] })); A().toast(`« ${t.title} » ajouté au studio.`); onDone();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="card !p-4 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2"><input className="field" placeholder="Titre du morceau" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} aria-label="Titre" /><input className="field" placeholder="Artiste ou compositeur" value={f.artist} onChange={(e) => setF({ ...f, artist: e.target.value })} aria-label="Artiste" /></div>
      <div className="flex flex-wrap gap-1.5">{([['link', 'Lien (YouTube, Spotify, Apple Music, Deezer)'], ['file', 'Fichier audio autorisé'], ['none', 'Référence seulement']] as const).map(([k, l]) => <button key={k} className={`chip ${f.src === k ? 'chip-on' : ''}`} aria-pressed={f.src === k} onClick={() => setF({ ...f, src: k })}>{l}</button>)}</div>
      {f.src === 'link' && <div className="space-y-2"><input className="field" placeholder="https://…" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} aria-label="Lien" inputMode="url" />{f.url && <div className="flex items-center gap-2 text-[0.88rem]"><Chip c={SOURCE[kind].c}>{SOURCE[kind].fr}</Chip><span style={{ color: 'var(--dim)' }}>{emb?.embed ? 'Lecteur officiel intégré disponible.' : kind === 'link' ? 'Lien enregistré tel quel (pas de lecteur intégré).' : 'Lien non reconnu pour le lecteur intégré : il s’ouvrira dans un nouvel onglet.'}</span></div>}
        {emb?.embed && <iframe title="Aperçu du lecteur officiel" src={emb.embed} height={emb.h} className="w-full rounded-2xl" style={{ border: 0 }} allow="encrypted-media; clipboard-write" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />}
        <p className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>Aucune connexion à votre compte n’est faite : on utilise seulement le lecteur officiel de la plateforme, dans le respect des droits.</p></div>}
      {f.src === 'file' && <div className="space-y-2"><button className="btn-ghost w-full" onClick={() => fr.current?.click()}><Upload size={15} className="inline mr-1.5 -mt-0.5" />{file ? file.name : 'Choisir un fichier audio (3 Mo maximum)'}</button><input ref={fr} type="file" hidden accept="audio/*" onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ''; if (x) pickFile(x); }} />
        <label className="flex items-start gap-2.5 text-[0.92rem] leading-snug cursor-pointer"><input type="checkbox" className="mt-1" checked={f.rights} onChange={(e) => setF({ ...f, rights: e.target.checked })} />Je confirme avoir les droits d’utilisation de ce fichier (composition personnelle ou autorisation de l’ayant droit).</label></div>}
      <div className="grid grid-cols-2 gap-2"><input className="field" placeholder="Durée (m:ss)" value={f.dur} onChange={(e) => setF({ ...f, dur: e.target.value })} aria-label="Durée" /><label className="flex items-center gap-2 text-[0.92rem] px-1"><input type="checkbox" checked={f.original} onChange={(e) => setF({ ...f, original: e.target.checked })} />Composition personnelle</label></div>
      <div><Lbl>Statut</Lbl><div className="flex flex-wrap gap-1.5">{(Object.keys(STATUS_T) as Track['status'][]).map((k) => <button key={k} className={`chip ${f.status === k ? 'chip-on' : ''}`} onClick={() => setF({ ...f, status: k })}>{STATUS_T[k].fr}</button>)}</div></div>
      <label className="block"><Lbl>Note privée pour le DJ et les musiciens</Lbl><textarea className="field" rows={2} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Passage à lancer, version, fondu…" /></label>
      <div className="flex items-center gap-2"><button className="btn-ghost" onClick={() => cv.current?.click()}>{f.cover ? 'Pochette ajoutée' : 'Ajouter une pochette (facultatif)'}</button><input ref={cv} type="file" hidden accept="image/*" onChange={async (e) => { const x = e.target.files?.[0]; e.target.value = ''; if (x) { try { setF({ ...f, cover: (await uploadFile(x, A().workspace)).url }); } catch (er) { setErr((er as Error).message); } } }} /></div>
      {err && <p className="text-[0.92rem]" style={{ color: '#fcd34d' }}>{err}</p>}
      <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onDone}>Annuler</button><button className="btn-solid flex-[2]" disabled={busy} onClick={() => void save()}>{busy ? 'Envoi…' : 'Ajouter au studio'}</button></div>
    </div>
  );
}
function TrackCard({ S, t }: { S: ReturnType<typeof useSound>; t: Track }) {
  const A = useApp.getState; const { cues, music, setMusic, st } = S; const [pop, setPop] = useState(false); const [edit, setEdit] = useState(false); const used = cues.filter((c) => c.sound?.trackIds.includes(t.id) || music.playlists.some((p) => p.id === c.sound?.playlistId && p.trackIds.includes(t.id)));
  const toggle = (c: Moment) => { const on = c.sound!.trackIds.includes(t.id); patchCue(c, music, { trackIds: on ? c.sound!.trackIds.filter((x) => x !== t.id) : [...c.sound!.trackIds, t.id] }); };
  const upd = (p: Partial<Track>) => setMusic((m) => ({ ...m, tracks: m.tracks.map((x) => (x.id === t.id ? { ...x, ...p } : x)) }));
  const remove = () => { cues.filter((c) => c.sound?.trackIds.includes(t.id)).forEach((c) => patchCue(c, { ...music, tracks: music.tracks.filter((x) => x.id !== t.id) }, { trackIds: c.sound!.trackIds.filter((x) => x !== t.id) })); setMusic((m) => ({ ...m, tracks: m.tracks.filter((x) => x.id !== t.id), playlists: m.playlists.map((p) => ({ ...p, trackIds: p.trackIds.filter((x) => x !== t.id) })) })); if (t.src === 'file' && t.url && !t.demo) void deleteUploaded(t.url, A().workspace); A().toast(`« ${t.title} » retiré du studio.`); };
  return (
    <div className="card !p-4 space-y-3">
      <div className="flex items-start gap-3"><Cover t={t} size={60} /><div className="min-w-0 flex-1"><div className="text-[1.08rem] font-semibold leading-snug">{t.title}</div><div className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>{t.artist} · {fmtDur(t.durSec)}{t.original ? ' · composition personnelle' : ''}</div><div className="flex flex-wrap gap-1.5 mt-1.5"><Chip c={SOURCE[t.src].c}>{SOURCE[t.src].fr}</Chip><Chip c={STATUS_T[t.status].c}>{STATUS_T[t.status].fr}</Chip>{t.demo && <span className="badge">démo</span>}</div></div></div>
      <TrackListen t={t} />
      {t.note && <div className="rounded-xl px-3 py-2 text-[0.9rem] leading-snug" style={{ background: 'var(--glass-2)' }}><b>Note pour les artistes :</b> {t.note}</div>}
      <div className="flex flex-wrap gap-1.5">{used.length === 0 ? <span className="text-[0.85rem]" style={{ color: 'var(--dim)' }}>Associé à aucun moment.</span> : used.map((c) => <span key={c.id} className="chip !text-[0.8rem] !py-0.5">{fmtTime(c.start, st.tz, st.hour12)} {c.title}</span>)}</div>
      <div className="flex flex-wrap gap-2"><button className="btn-ghost !py-1.5" onClick={() => setPop(!pop)}>Associer à des moments</button><button className="btn-ghost !py-1.5" onClick={() => setEdit(!edit)}><Pencil size={13} className="inline mr-1 -mt-0.5" />Modifier</button><button className="btn-ghost !py-1.5" style={{ color: '#f9a8d4' }} onClick={remove}><Trash2 size={13} className="inline mr-1 -mt-0.5" />Retirer</button></div>
      {pop && <div className="space-y-1.5 max-h-56 overflow-y-auto">{cues.length === 0 && <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>Aucune intervention : créez-en dans l’onglet Timeline.</p>}{cues.filter((c) => c.sound?.kind !== 'silence').map((c) => { const on = c.sound!.trackIds.includes(t.id); return <button key={c.id} className={`w-full chip !rounded-2xl !py-2 text-left flex items-center gap-2 ${on ? 'chip-on' : ''}`} aria-pressed={on} onClick={() => toggle(c)}><span className="tabular-nums opacity-80">{fmtTime(c.start, st.tz, st.hour12)}</span><span className="flex-1 truncate">{c.title}</span>{on && <Check size={14} />}</button>; })}</div>}
      {edit && <div className="space-y-2"><input className="field" defaultValue={t.title} key={t.id + t.title} onBlur={(e) => e.target.value.trim() && upd({ title: e.target.value.trim() })} aria-label="Titre" /><input className="field" defaultValue={t.artist} key={t.id + t.artist} onBlur={(e) => upd({ artist: e.target.value })} aria-label="Artiste" /><textarea className="field" rows={2} defaultValue={t.note || ''} key={t.id + (t.note || '')} placeholder="Note privée pour le DJ et les musiciens" onBlur={(e) => upd({ note: e.target.value || undefined })} /><div className="flex flex-wrap gap-1.5">{(Object.keys(STATUS_T) as Track['status'][]).map((k) => <button key={k} className={`chip ${t.status === k ? 'chip-on' : ''}`} onClick={() => upd({ status: k })}>{STATUS_T[k].fr}</button>)}</div></div>}
    </div>
  );
}
function StudioTab({ S }: { S: ReturnType<typeof useSound> }) {
  const A = useApp.getState; const { music, setMusic, cues, st } = S; const [add, setAdd] = useState(false); const [q, setQ] = useState(''); const [filter, setFilter] = useState<'' | Track['status']>(''); const [pn, setPn] = useState(''); const [plOpen, setPlOpen] = useState<string | null>(null);
  const list = music.tracks.filter((t) => (!filter || t.status === filter) && (!q || `${t.title} ${t.artist} ${t.note || ''}`.toLowerCase().includes(q.toLowerCase())));
  const nReq = music.tracks.filter((t) => t.status === 'requested').length, nCon = music.tracks.filter((t) => t.status === 'confirmed').length, nPro = music.tracks.filter((t) => t.status === 'proposed').length;
  return (
    <div className="space-y-6">
      <div className="card !p-4 space-y-3"><div className="flex items-center gap-2 flex-wrap"><div className="relative flex-1 min-w-[12rem]"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--dim)' }} /><input className="field !pl-10" placeholder="Rechercher dans votre studio…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un morceau" /></div><button className="btn-solid" onClick={() => setAdd(!add)}><Plus size={15} className="inline mr-1.5 -mt-0.5" />Ajouter un morceau</button></div>
        <div className="flex flex-wrap items-center gap-1.5"><span className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>Chercher un titre sur :</span>{(['youtube', 'spotify', 'apple', 'deezer'] as const).map((k) => <a key={k} className="chip inline-flex items-center gap-1.5" href={searchUrl(k, q || 'musique mariage')} target="_blank" rel="noreferrer">{SOURCE[k].fr}<ExternalLink size={11} /></a>)}</div>
        <p className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>Aucun catalogue n’est intégré : la recherche s’ouvre sur le site de la plateforme, puis vous collez le lien du titre pour utiliser son lecteur officiel.</p></div>
      {add && <AddTrack S={S} onDone={() => setAdd(false)} />}
      <div className="flex flex-wrap gap-1.5"><button className={`chip ${!filter ? 'chip-on' : ''}`} onClick={() => setFilter('')}>Tous · {music.tracks.length}</button>{([['requested', nReq], ['proposed', nPro], ['confirmed', nCon]] as const).map(([k, n]) => <button key={k} className={`chip ${filter === k ? 'chip-on' : ''}`} onClick={() => setFilter(filter === k ? '' : k)}>{STATUS_T[k].fr} · {n}</button>)}</div>
      {music.tracks.length === 0 && <div className="card text-center space-y-2 py-8"><ListMusic size={30} className="mx-auto" style={{ color: 'var(--glow)' }} /><p>Votre bande originale est vide. Ajoutez des liens, des compositions ou des fichiers autorisés : rien n’est imposé.</p></div>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{list.map((t) => <TrackCard key={t.id} S={S} t={t} />)}</div>
      <section className="space-y-3"><h3 className="serif text-[1.5rem]">Playlists</h3>
        <div className="flex gap-2"><input className="field" placeholder="Nom de la playlist (ex. Cocktail)" value={pn} onChange={(e) => setPn(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && pn.trim() && (setMusic((m) => ({ ...m, playlists: [...m.playlists, { id: uid(), name: pn.trim(), trackIds: [] }] })), setPn(''))} aria-label="Nom de la playlist" /><button className="btn-solid !px-4" onClick={() => { if (!pn.trim()) return; setMusic((m) => ({ ...m, playlists: [...m.playlists, { id: uid(), name: pn.trim(), trackIds: [] }] })); setPn(''); }}>Créer</button></div>
        {music.playlists.map((p) => { const open = plOpen === p.id; const tr = p.trackIds.map((i) => music.tracks.find((t) => t.id === i)).filter((t): t is Track => !!t); const att = cues.filter((c) => c.sound?.playlistId === p.id);
          const mv = (i: number, d: number) => setMusic((m) => ({ ...m, playlists: m.playlists.map((x) => { if (x.id !== p.id) return x; const a = [...x.trackIds]; const j = i + d; if (j < 0 || j >= a.length) return x; [a[i], a[j]] = [a[j], a[i]]; return { ...x, trackIds: a }; }) }));
          return <div key={p.id} className="card !p-4 space-y-2.5"><div className="flex items-center gap-2"><button className="flex-1 text-left" onClick={() => setPlOpen(open ? null : p.id)} aria-expanded={open}><div className="text-[1.05rem] font-semibold">{p.name} {p.demo && <span className="badge ml-1">démo</span>}</div><div className="text-[0.86rem]" style={{ color: 'var(--dim)' }}>{tr.length} morceau{tr.length > 1 ? 'x' : ''}{att.length ? ` · ${att.map((c) => c.title).join(', ')}` : ' · non attribuée'}</div></button><button className="btn-ghost !py-1.5" style={{ color: '#f9a8d4' }} aria-label={`Supprimer ${p.name}`} onClick={() => { att.forEach((c) => patchCue(c, music, { playlistId: undefined })); setMusic((m) => ({ ...m, playlists: m.playlists.filter((x) => x.id !== p.id) })); }}><Trash2 size={14} /></button></div>
            {open && <div className="space-y-2">{tr.map((t, i) => <div key={t.id} className="flex items-center gap-2"><Cover t={t} size={34} /><span className="flex-1 min-w-0 truncate text-[0.95rem]">{t.title}</span><button className="chip !py-0.5" onClick={() => mv(i, -1)} aria-label="Monter">↑</button><button className="chip !py-0.5" onClick={() => mv(i, 1)} aria-label="Descendre">↓</button><button className="chip !py-0.5" onClick={() => setMusic((m) => ({ ...m, playlists: m.playlists.map((x) => (x.id === p.id ? { ...x, trackIds: x.trackIds.filter((y) => y !== t.id) } : x)) }))} aria-label="Retirer"><X size={12} /></button></div>)}
              <select className="field" value="" onChange={(e) => e.target.value && setMusic((m) => ({ ...m, playlists: m.playlists.map((x) => (x.id === p.id ? { ...x, trackIds: [...new Set([...x.trackIds, e.target.value])] } : x)) }))} aria-label="Ajouter un morceau"><option value="">Ajouter un morceau…</option>{music.tracks.filter((t) => !p.trackIds.includes(t.id)).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select>
              <select className="field" value="" onChange={(e) => { const c = cues.find((x) => x.id === e.target.value); if (c) patchCue(c, music, { playlistId: p.id, kind: c.sound!.kind === 'silence' ? 'playlist' : c.sound!.kind }); }} aria-label="Associer à une intervention"><option value="">Associer à une intervention…</option>{cues.filter((c) => c.sound?.playlistId !== p.id).map((c) => <option key={c.id} value={c.id}>{fmtTime(c.start, st.tz, st.hour12)} · {c.title}</option>)}</select></div>}
          </div>; })}
        {music.playlists.length === 0 && <p className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>Aucune playlist pour l’instant.</p>}
      </section>
      <button className="hidden" onClick={() => A().toast('')} aria-hidden tabIndex={-1} />
      {void st}
    </div>
  );
}

/* ================================================================ ARTISTES */
function ArtistsTab({ S }: { S: ReturnType<typeof useSound> }) {
  const A = useApp.getState; const { st, data, cues, artists, music, setMusic, W, people } = S; const T = (x: number) => fmtTime(x, st.tz, st.hour12); const [sel, setSel] = useState<string | null>(artists[0]?.id ?? null); const [prop, setProp] = useState(false);
  const a = artists.find((x) => x.id === sel) ?? artists[0]; const eq = new Map((W?.equipment || []).map((e) => [e.id, e.name]));
  const info = useMemo(() => {
    if (!a) return null; const mine = cues.filter((c) => c.sound?.artistId === a.id); const setup = Object.values(data.moments).filter((m) => m.universe === 'wedding' && m.ring === 'providers' && m.participants.some((p) => p.personId === a.id)).sort((x, y) => x.start - y.start);
    const items = [...setup.map((m) => ({ m, kind: 'setup' as const })), ...mine.map((m) => ({ m, kind: 'cue' as const }))].sort((x, y) => x.m.start - y.m.start);
    const gaps: { from: number; to: number }[] = []; const cs = mine.slice().sort((x, y) => x.start - y.start); for (let i = 1; i < cs.length; i++) { const g = cs[i].start - cs[i - 1].end; if (g >= 3 * 60000 && g <= 3 * 36e5) gaps.push({ from: cs[i - 1].end, to: cs[i].start }); }
    const needs = [...new Set([...mine.map((c) => c.sound?.needs).filter(Boolean) as string[], ...setup.flatMap((m) => (m.equipIds || []).map((id) => eq.get(id)).filter(Boolean) as string[])])];
    const tr = music.tracks.filter((t) => t.artistId === a.id); return { mine, setup, items, gaps, needs, tr };
  }, [a, cues, data.moments, music.tracks]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!artists.length) return <div className="card text-center py-10">Aucun artiste dans le casting. Ajoutez un prestataire de type musicien, DJ ou chanteur depuis Personnes.</div>;
  const setT = (id: string, p: Partial<Track>) => setMusic((m) => ({ ...m, tracks: m.tracks.map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[17rem_minmax(0,1fr)] gap-6 items-start">
      <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible no-scrollbar">{artists.map((x) => { const n = cues.filter((c) => c.sound?.artistId === x.id).length; const on = a?.id === x.id; return <button key={x.id} onClick={() => setSel(x.id)} aria-pressed={on} className={`card card-hover !p-3 flex items-center gap-3 text-left shrink-0 lg:shrink w-[14rem] lg:w-full`} style={on ? { boxShadow: 'inset 0 0 0 2px #fff' } : undefined}><Avatar p={x} size={48} /><div className="min-w-0"><div className="font-semibold leading-tight truncate">{x.name}</div><div className="text-[0.82rem] truncate" style={{ color: 'var(--dim)' }}>{x.trade} · {n} intervention{n > 1 ? 's' : ''}</div></div></button>; })}</div>
      {a && info && <div className="space-y-5 min-w-0">
        <div className="flex items-center gap-4 flex-wrap"><div className="rounded-full p-1" style={{ background: 'conic-gradient(from 200deg,#3b82f6,#7c5cff,#f472b6,#3b82f6)' }}><Avatar p={a} size={84} ring="transparent" /></div><div className="min-w-0 flex-1"><h3 className="serif text-[1.7rem] leading-tight">{a.name}</h3><div className="text-[0.98rem]" style={{ color: 'var(--dim)' }}>{a.trade} · {a.company}</div><div className="mt-1.5 flex flex-wrap gap-1.5"><Chip c="#fcd34d">{info.mine.filter((c) => c.sound?.status === 'request').length} demande(s)</Chip><Chip c="#86efac">{info.mine.filter((c) => c.sound?.status === 'confirmed').length} confirmée(s)</Chip><Chip c="#f9a8d4">{info.mine.filter((c) => c.sound?.status === 'proposed').length} proposée(s)</Chip></div></div>
          <div className="flex gap-2 flex-wrap"><button className="btn-solid" onClick={() => A().setSoundLive(true, a.id)}><Radio size={15} className="inline mr-1.5 -mt-0.5" />Mode LIVE</button><button className="btn-ghost" onClick={() => { A().setPanel(null); A().openProfile(a.id); }}>Profil complet</button></div></div>
        <section className="space-y-2"><h4 className="lbl">Timeline musicale</h4>
          {info.items.length === 0 && <p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>Aucune intervention pour cet artiste.</p>}
          <div className="relative pl-5 space-y-2.5" style={{ borderLeft: '2px solid var(--glass-b)' }}>{info.items.map(({ m, kind }, i) => { const gap = i > 0 ? m.start - info.items[i - 1].m.end : 0; const s = m.sound; return (
            <div key={m.id} className="space-y-1.5">{gap >= 5 * 60000 && gap <= 3 * 36e5 && <div className="text-[0.82rem] italic" style={{ color: 'var(--dim)' }}>Pause de {dur(gap)}</div>}
              <div className="card !p-3 relative"><span className="absolute -left-[1.62rem] top-4 w-3 h-3 rounded-full" style={{ background: kind === 'setup' ? '#94a3b8' : m.color || '#a5b4fc', boxShadow: '0 0 0 3px var(--bg)' }} />
                <div className="flex items-start gap-3"><div className="tabular-nums w-[4.8rem] shrink-0 text-[0.92rem]"><div className="serif text-[1.3rem] leading-none">{T(m.start)}</div><div style={{ color: 'var(--dim)' }}>{dur(m.end - m.start)}</div></div><div className="min-w-0 flex-1"><div className="font-semibold leading-snug">{m.title}</div><div className="text-[0.86rem]" style={{ color: 'var(--dim)' }}>{kind === 'setup' ? 'Installation et prestation' : `${CUE_KIND[s!.kind].fr}${s?.instrument ? ` · ${s.instrument}` : ''}`}</div>
                  {s && <div className="mt-1 flex flex-wrap gap-1.5"><Chip c={CUE_STATUS[s.status].c}>{CUE_STATUS[s.status].fr}</Chip>{cueTracks(m, music).map((t) => <span key={t.id} className="chip !text-[0.78rem] !py-0.5">{t.title}</span>)}</div>}{s?.notes && <p className="text-[0.86rem] mt-1.5">{s.notes}</p>}</div></div></div></div>); })}</div>
          {info.gaps.length > 0 && <p className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>{info.gaps.length} pause(s) entre ses interventions.</p>}
        </section>
        <section className="space-y-2"><h4 className="lbl">Besoins techniques et installation</h4>{info.needs.length === 0 ? <p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>Aucun besoin renseigné.</p> : <div className="flex flex-wrap gap-1.5">{info.needs.map((n) => <span key={n} className="chip">{n}</span>)}</div>}</section>
        <section className="space-y-3"><div className="flex items-center gap-2"><h4 className="lbl !mb-0 flex-1">Répertoire proposé par l’artiste</h4><button className="chip" onClick={() => setProp(!prop)}><Plus size={13} className="inline mr-1 -mt-0.5" />Proposer un morceau</button></div>
          {prop && <AddTrack S={S} artistId={a.id} onDone={() => setProp(false)} />}
          {info.tr.length === 0 && <p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>Pas encore de répertoire. L’artiste peut proposer ses titres : vous choisissez ensuite, ou vous lui laissez la liberté.</p>}
          <div className="space-y-2">{info.tr.map((t) => <div key={t.id} className="card !p-3 space-y-2"><div className="flex items-center gap-3"><Cover t={t} size={42} /><div className="min-w-0 flex-1"><div className="font-semibold truncate">{t.title}</div><div className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>{t.by === 'artist' ? 'Proposé par l’artiste' : 'Demandé par les mariés'}</div></div><Chip c={STATUS_T[t.status].c}>{STATUS_T[t.status].fr}</Chip></div>
            <div className="flex flex-wrap gap-1.5">{t.status === 'proposed' && <button className="chip chip-on" onClick={() => setT(t.id, { status: 'requested' })}>Retenir (demande)</button>}{t.status !== 'confirmed' && <button className="chip" onClick={() => setT(t.id, { status: 'confirmed' })}>Marquer confirmé par l’artiste</button>}{t.status === 'confirmed' && <button className="chip" onClick={() => setT(t.id, { status: 'requested' })}>Repasser en demande</button>}<button className="chip" style={{ color: '#f9a8d4' }} onClick={() => setMusic((m) => ({ ...m, tracks: m.tracks.filter((x) => x.id !== t.id) }))}>Écarter</button></div></div>)}</div>
          <p className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>Une <b>demande</b> exprime un souhait des mariés ; un morceau n’est <b>confirmé</b> que lorsque l’artiste a donné son accord.</p>
        </section>
      </div>}
      {void people}
    </div>
  );
}

/* ================================================================ MÉMOIRE SONORE */
const MEM: Record<MemCat, string> = { recording: 'Enregistrement autorisé', composition: 'Composition originale', speech: 'Discours', voice: 'Message vocal', ambience: 'Ambiance naturelle', musical: 'Souvenir musical' };
const PERM: Record<MemPerm, string> = { private: 'Privé (moi seul)', couple: 'Les mariés', guests: 'Invités concernés', artists: 'Artistes concernés' };
function MemoryTab({ S }: { S: ReturnType<typeof useSound> }) {
  const A = useApp.getState; const { st, data, prog, cues, W } = S; const all = useMemo(() => [...prog, ...cues, ...Object.values(data.moments).filter((m) => m.universe === 'wedding' && m.ring === 'providers')].sort((a, b) => a.start - b.start), [prog, cues, data.moments]);
  const [mid, setMid] = useState(prog[0]?.id || ''); const [cat, setCat] = useState<MemCat>('recording'); const [perm, setPerm] = useState<MemPerm>('couple'); const [consent, setConsent] = useState(false); const [title, setTitle] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const fr = useRef<HTMLInputElement>(null); const [file, setFile] = useState<File | null>(null); const [q, setQ] = useState(''); const [fc, setFc] = useState<MemCat | ''>('');
  const items = useMemo(() => Object.values(data.moments).filter((m) => m.universe === 'wedding').flatMap((m) => m.media.filter((x) => x.kind === 'audio').map((x) => ({ m, x }))).filter(({ x }) => (!fc || x.sound?.cat === fc) && (!q || `${x.name || ''} ${x.text || ''}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.x.ts - a.x.ts), [data.moments, fc, q]);
  const add = async () => {
    setErr(''); const m = data.moments[mid]; if (!m) { setErr('Choisissez le moment concerné.'); return; } if (!file) { setErr('Sélectionnez un fichier audio.'); return; } if (!file.type.startsWith('audio/')) { setErr('Fichier audio requis.'); return; } if (file.size > 3 * 1024 * 1024) { setErr('Fichier trop volumineux (3 Mo maximum).'); return; }
    if (!consent) { setErr('Confirmez que les personnes concernées sont d’accord et que vous avez le droit de conserver cet enregistrement.'); return; }
    setBusy(true); try { const r = await uploadFile(file, A().workspace); A().updateMoment(m.id, { media: [...m.media, { id: uid(), kind: 'audio', url: r.url, name: title.trim() || file.name, ts: Date.now(), sound: { cat, perm, consent: true, by: 'couple' } }] }, `Souvenir sonore : ${title.trim() || file.name}`); setFile(null); setTitle(''); setConsent(false); A().toast('Souvenir sonore ajouté au moment.'); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const rm = async (m: Moment, id: string, url?: string) => { A().updateMoment(m.id, { media: m.media.filter((x) => x.id !== id) }, 'Supprimer un souvenir sonore'); if (url) { const ok = await deleteUploaded(url, A().workspace); A().toast(ok ? 'Souvenir supprimé, fichier effacé du stockage.' : 'Souvenir retiré du moment.'); } };
  const setP = (m: Moment, id: string, p: MemPerm) => A().updateMoment(m.id, { media: m.media.map((x) => (x.id === id ? { ...x, sound: { cat: x.sound?.cat || 'recording', consent: x.sound?.consent ?? true, ...x.sound, perm: p } } : x)) }, 'Permission d’un souvenir sonore');
  const real = Date.now();
  return (
    <div className="space-y-5">
      <div className="rounded-2xl px-4 py-3 flex gap-3" style={{ background: 'color-mix(in srgb,#4ade80 12%,transparent)' }}><ShieldCheck size={20} className="shrink-0 mt-0.5" style={{ color: '#86efac' }} /><p className="text-[0.95rem] leading-snug">Conservez les voix, discours, compositions et ambiances de la journée. Chaque souvenir est <b>privé par défaut</b> au niveau que vous choisissez, téléchargeable et supprimable à tout moment. Il est rattaché à son moment et inclus dans l’export JSON, prêt pour FOREVER.</p></div>
      <div className="card !p-4 space-y-3"><div className="lbl">Ajouter un souvenir sonore</div>
        <select className="field" value={mid} onChange={(e) => setMid(e.target.value)} aria-label="Moment concerné">{all.map((m) => <option key={m.id} value={m.id}>{fmtTime(m.start, st.tz, st.hour12)} · {m.title}</option>)}</select>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2"><select className="field" value={cat} onChange={(e) => setCat(e.target.value as MemCat)} aria-label="Catégorie">{(Object.keys(MEM) as MemCat[]).map((k) => <option key={k} value={k}>{MEM[k]}</option>)}</select><select className="field" value={perm} onChange={(e) => setPerm(e.target.value as MemPerm)} aria-label="Permission">{(Object.keys(PERM) as MemPerm[]).map((k) => <option key={k} value={k}>{PERM[k]}</option>)}</select></div>
        <input className="field" placeholder="Titre du souvenir (facultatif)" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Titre du souvenir" />
        <button className="btn-ghost w-full" onClick={() => fr.current?.click()}><Upload size={15} className="inline mr-1.5 -mt-0.5" />{file ? file.name : 'Choisir un fichier audio (3 Mo maximum)'}</button><input ref={fr} type="file" hidden accept="audio/*" onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ''; if (x) setFile(x); }} />
        <label className="flex items-start gap-2.5 text-[0.92rem] leading-snug cursor-pointer"><input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />Les personnes enregistrées sont d’accord et j’ai le droit de conserver ce fichier.</label>
        {err && <p className="text-[0.92rem]" style={{ color: '#fcd34d' }}>{err}</p>}<button className="btn-solid w-full" disabled={busy} onClick={() => void add()}>{busy ? 'Envoi…' : 'Ajouter au moment'}</button></div>
      <div className="flex flex-wrap items-center gap-2"><div className="relative flex-1 min-w-[12rem]"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--dim)' }} /><input className="field !pl-10" placeholder="Retrouver un souvenir…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un souvenir sonore" /></div><select className="field !w-auto" value={fc} onChange={(e) => setFc(e.target.value as MemCat | '')} aria-label="Filtrer"><option value="">Toutes les catégories</option>{(Object.keys(MEM) as MemCat[]).map((k) => <option key={k} value={k}>{MEM[k]}</option>)}</select></div>
      {items.length === 0 && <div className="card text-center py-8" style={{ color: 'var(--dim)' }}>Aucun souvenir sonore pour l’instant.</div>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{items.map(({ m, x }) => { const lived = m.end <= real; return (
        <div key={x.id} className="card !p-4 space-y-2.5"><div className="flex items-start gap-3"><span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: 'var(--glass-2)' }}><FileAudio size={21} /></span><div className="min-w-0 flex-1"><div className="font-semibold leading-snug truncate">{x.name || 'Souvenir sonore'}</div><div className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>{m.title} · {fmtShort(m.start, st.tz)}</div></div><Chip c={lived ? '#86efac' : '#a5b4fc'}>{lived ? 'Vécu' : 'Préparé'}</Chip></div>
          {x.url && <audio src={x.url} controls preload="none" className="w-full" />}
          <div className="flex flex-wrap gap-1.5 items-center">{x.sound && <Chip c="#c4b5fd">{MEM[x.sound.cat]}</Chip>}<select className="field !w-auto !py-1.5 !text-[0.88rem]" value={x.sound?.perm || 'couple'} onChange={(e) => setP(m, x.id, e.target.value as MemPerm)} aria-label="Qui peut le retrouver">{(Object.keys(PERM) as MemPerm[]).map((k) => <option key={k} value={k}>{PERM[k]}</option>)}</select></div>
          <div className="flex gap-2">{x.url && <a className="btn-ghost inline-flex items-center gap-1.5 !py-1.5" href={x.url} download={x.name || 'souvenir-sonore'} target="_blank" rel="noreferrer"><Download size={14} />Télécharger</a>}<button className="btn-ghost !py-1.5" style={{ color: '#f9a8d4' }} onClick={() => void rm(m, x.id, x.url)}><Trash2 size={14} className="inline mr-1 -mt-0.5" />Supprimer</button></div></div>); })}</div>
      {void W}
    </div>
  );
}

/* ================================================================ LIVE (entrée) */
function LiveTab({ S }: { S: ReturnType<typeof useSound> }) {
  const A = useApp.getState; const { artists, cues } = S;
  return (
    <div className="space-y-5 max-w-2xl">
      <div className="card !p-5 space-y-3"><div className="flex items-center gap-3"><Radio size={26} style={{ color: '#f9a8d4' }} /><h3 className="serif text-[1.5rem]">Mode LIVE pour DJ et musiciens</h3></div>
        <p className="text-[1rem] leading-snug">Une interface simplifiée pour la scène : l’heure en très grand, le moment en cours, le morceau prévu, la prochaine intervention, le temps restant, les consignes des mariés et les changements validés. L’artiste signale : prêt, en intervention, terminé, retard, indisponibilité.</p>
        <div className="rounded-2xl px-3.5 py-2.5 text-[0.92rem] leading-snug flex gap-2.5" style={{ background: 'var(--glass-2)' }}><ShieldCheck size={17} className="shrink-0 mt-0.5" style={{ color: '#86efac' }} />Aucune musique n’est jamais lancée automatiquement : l’artiste garde le contrôle de sa prestation.</div></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{artists.map((a) => { const n = cues.filter((c) => c.sound?.artistId === a.id).length; return <button key={a.id} className="card card-hover !p-4 flex items-center gap-3 text-left" onClick={() => A().setSoundLive(true, a.id)}><Avatar p={a} size={56} /><div className="min-w-0 flex-1"><div className="font-semibold leading-tight truncate">{a.name}</div><div className="text-[0.84rem] truncate" style={{ color: 'var(--dim)' }}>{a.trade} · {n} intervention{n > 1 ? 's' : ''}</div></div><ArrowRight size={18} /></button>; })}</div>
      <button className="btn-ghost" onClick={() => A().setSoundLive(true, null)}>Ouvrir le mode LIVE (coordination, toutes les interventions)</button>
      <p className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>Le mode LIVE s’ouvre sur l’appareil connecté à ce mariage (coordinateur ou artiste). Les artistes n’ont pas de compte distinct dans cette version.</p>
    </div>
  );
}

/* ================================================================ PAGE */
export default function SoundtrackPage() {
  const A = useApp.getState; const S = useSound(); const [tab, setTab] = useState<Tab>('dial'); const W = S.W;
  useEffect(() => () => deck.stop(), []);
  if (!W) return <Page kicker="LE MONDE AIME · SOUNDTRACK" title="Soundtrack" onClose={() => A().setPanel(null)}><div className="card text-center py-10 space-y-3"><p>SOUNDTRACK accompagne le mode Mariage.</p><button className="btn-solid" onClick={() => A().setUniverse('wedding')}>Passer en mode Mariage</button></div></Page>;
  return (
    <Page kicker="LE MONDE AIME · SOUNDTRACK" title="La partition du mariage" wide onClose={() => A().setPanel(null)}>
      <div className="space-y-6">
        <p className="serif italic text-[1.3rem] sm:text-[1.5rem] leading-snug max-w-3xl" style={{ color: 'var(--dim)' }}>{QUOTE}</p>
        <div className="glass rounded-full p-1 flex gap-0.5 overflow-x-auto no-scrollbar w-full sm:w-fit" role="tablist" aria-label="Navigation SOUNDTRACK">
          {TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className="relative shrink-0 px-3.5 sm:px-4 py-2 rounded-full text-[0.9rem] font-medium inline-flex items-center gap-2 whitespace-nowrap" style={{ color: tab === t.id ? '#05051a' : 'var(--fg)' }}>{tab === t.id && <motion.span layoutId="snd-tab" className="absolute inset-0 rounded-full" style={{ background: '#fff' }} transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}<span className="relative inline-flex items-center gap-2"><t.Icon size={16} />{t.label}</span></button>)}
        </div>
        {tab === 'dial' && <DialTab S={S} />}{tab === 'timeline' && <TimelineTab S={S} />}{tab === 'studio' && <StudioTab S={S} />}{tab === 'artists' && <ArtistsTab S={S} />}{tab === 'live' && <LiveTab S={S} />}{tab === 'memory' && <MemoryTab S={S} />}
        <p className="text-[0.82rem] pt-2" style={{ color: 'var(--dim)' }}>Aucune plateforme musicale n’est connectée : liens et lecteurs officiels uniquement, fichiers audio autorisés, aucun catalogue intégré. Chaque intervention est un moment du programme : elle suit le cadran, la journée, PREVIEW et la causalité.</p>
      </div>
    </Page>
  );
}
export { AlertTriangle, Users, LIVE_FLAG, pt };
