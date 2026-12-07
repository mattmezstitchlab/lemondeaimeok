import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Check, ExternalLink, Music2, Pause, Pencil, Play, Plus, Trash2, Users, Volume2, VolumeX, X, Clock, MapPin, Mic2, Disc3 } from 'lucide-react';
import { useApp, wedDefaults } from '../lib/store';
import { Avatar } from './Wedding';
import { CUE_KIND, CUE_STATUS, LIVE_FLAG, SOURCE, cueTitleMusic, cueTracks, cuesOf, embedOf, fmtDur, isArtist, libOf, playableTrack, waveBars } from '../lib/soundtrack';
import { deck } from '../lib/deck';
import { dayStart, dur, fmtShort, fmtTime } from '../lib/tz';
import { uid, type CueKind, type CueStatus, type Moment, type Person, type SoundCue, type SoundLib, type Track } from '../lib/types';

export const QUOTE = '« La musique devrait être les mots de l’âme. »';
export const emptyLib = (): SoundLib => ({ tracks: [], playlists: [], lib: [] });

export function useSound() {
  const st = useApp((s) => s.settings); const data = useApp((s) => s.data);
  const W = st.universe === 'wedding' ? st.wedding : undefined; const music: SoundLib = W?.music ?? emptyLib();
  const cues = useMemo(() => cuesOf(data.moments).filter((m) => m.universe === 'wedding'), [data.moments]);
  const d0 = W ? dayStart(W.date, st.tz) : 0;
  const prog = useMemo(() => Object.values(data.moments).filter((m) => m.universe === 'wedding' && m.owner === 'me' && (m.ring || 'moments') === 'moments' && (!W || (m.start >= d0 - 2 * 36e5 && m.start < d0 + 30 * 36e5))).sort((a, b) => a.start - b.start), [data.moments, d0]); // eslint-disable-line react-hooks/exhaustive-deps
  const artists = useMemo(() => Object.values(data.people).filter((p) => p.universe === 'wedding' && isArtist(p)), [data.people]);
  const setMusic = (fn: (m: SoundLib) => SoundLib) => { const w = useApp.getState().settings.wedding; if (!w) return; useApp.getState().setSettings({ wedding: { ...w, music: fn(w.music ?? emptyLib()) } }); };
  return { st, data, W, music, cues, prog, people: data.people, artists, setMusic };
}
export function useDeck() {
  const [s, setS] = useState(() => ({ url: deck.url, playing: deck.playing, t: deck.time.t, d: deck.time.d }));
  useEffect(() => { const id = setInterval(() => setS({ url: deck.url, playing: deck.playing, t: deck.time.t, d: deck.time.d }), 400); return () => clearInterval(id); }, []);
  return s;
}
/** Horloge du jour : réelle si on est dans la journée, sinon simulée — toujours dissociée. */
export function useDayClock(S: number, E: number, initial?: number) {
  const [real, setReal] = useState(Date.now()); useEffect(() => { const id = setInterval(() => setReal(Date.now()), 1000); return () => clearInterval(id); }, []);
  const inWin = real >= S - 3 * 36e5 && real <= E + 3 * 36e5; const [mode, setMode] = useState<'real' | 'sim' | null>(initial != null ? 'sim' : null); const [simT, setSimT] = useState<number | null>(initial ?? null);
  const m = mode ?? (inWin ? 'real' : 'sim'); const t = m === 'real' ? real : Math.max(S, Math.min(E, simT ?? S));
  return { t, sim: m === 'sim', real, inWin, setMode, setSimT, jump: (x: number) => { setMode('sim'); setSimT(x); } };
}

export const artistOf = (c: Moment, people: Record<string, Person>) => (c.sound?.artistId ? people[c.sound.artistId] : undefined);
export function patchCue(cue: Moment, music: SoundLib, patch: Partial<SoundCue>, extra: Partial<Moment> = {}, label?: string) {
  const sound = { ...(cue.sound as SoundCue), ...patch }; useApp.getState().updateMoment(cue.id, { sound, music: cueTitleMusic({ ...cue, sound }, music), ...extra }, label);
}
export const statusExtra = (status: CueStatus, artistId?: string): Partial<Moment> => ({ status: status === 'confirmed' || !artistId ? 'confirmed' : 'tentative', participants: artistId ? [{ personId: artistId, perm: 'collab', rsvp: status === 'confirmed' ? 'accepted' : 'pending' }] : [] });
export const moveCue = (c: Moment, min: number) => useApp.getState().requestMove(c.id, undefined, c.start + min * 60000, c.end + min * 60000, 'Déplacer une intervention musicale');
export const Chip = ({ c, children }: { c: string; children: React.ReactNode }) => <span className="inline-flex items-center gap-1.5 text-[0.82rem] font-medium rounded-full px-2.5 py-0.5 whitespace-nowrap" style={{ background: `color-mix(in srgb, ${c} 18%, transparent)`, color: c }}><span className="w-1.5 h-1.5 rounded-full" style={{ background: c }} />{children}</span>;
export const Lbl = ({ children }: { children: React.ReactNode }) => <span className="lbl">{children}</span>;

export function Cover({ t, size = 56 }: { t?: Pick<Track, 'cover' | 'title' | 'src'> | null; size?: number }) {
  const hue = ((t?.title || 'x').split('').reduce((a, c) => a + c.charCodeAt(0), 0) * 7) % 360;
  return t?.cover ? <img src={t.cover} alt="" className="rounded-xl object-cover shrink-0" style={{ width: size, height: size }} /> : <span className="rounded-xl flex items-center justify-center shrink-0" style={{ width: size, height: size, background: `linear-gradient(135deg, hsl(${hue} 70% 62%), hsl(${(hue + 60) % 360} 70% 42%))`, color: 'rgba(255,255,255,.92)' }}><Disc3 size={size * 0.46} /></span>;
}
export function Wave({ id, n = 42, h = 26, color = 'currentColor', played = 0 }: { id: string; n?: number; h?: number; color?: string; played?: number }) {
  const b = useMemo(() => waveBars(id, n), [id, n]);
  return <svg viewBox={`0 0 ${n * 4} ${h}`} className="w-full" style={{ height: h }} aria-hidden>{b.map((v, i) => <rect key={i} x={i * 4 + 0.5} width="2.4" rx="1.2" y={(h - v * h) / 2} height={v * h} fill={color} opacity={i / n < played ? 1 : 0.45} />)}</svg>;
}

/* ---------------- lecture d'un morceau : fichier autorisé ou lecteur officiel, sur action volontaire ---------------- */
export function TrackListen({ t, compact }: { t: Track; compact?: boolean }) {
  const d = useDeck(); const url = playableTrack(t); const [open, setOpen] = useState(false); const emb = embedOf(t.url);
  if (url) {
    const on = d.url === new URL(url, location.href).href && d.playing; const same = d.url === new URL(url, location.href).href;
    return (
      <div className="flex items-center gap-3 min-w-0">
        <button className="btn-round shrink-0" style={{ background: '#fff', color: '#05051a' }} onClick={() => (on ? deck.pause() : same ? deck.resume() : void deck.play(url, { fade: 400 }))} aria-label={on ? `Pause : ${t.title}` : `Écouter : ${t.title}`}>{on ? <Pause size={18} /> : <Play size={18} />}</button>
        <div className="flex-1 min-w-0"><div className="relative"><Wave id={t.id} n={compact ? 30 : 48} h={compact ? 18 : 24} color="var(--fg)" played={same && d.d ? d.t / d.d : 0} /></div><div className="text-[0.78rem] tabular-nums" style={{ color: 'var(--dim)' }}>{same ? `${fmtDur(d.t)} / ${fmtDur(d.d || t.durSec)}` : `Lecture volontaire · ${fmtDur(t.durSec)}`}</div></div>
      </div>
    );
  }
  if (emb?.embed) return (
    <div className="space-y-2"><button className="btn-ghost" onClick={() => setOpen(!open)}><Play size={15} className="inline mr-1.5 -mt-0.5" />{open ? 'Masquer le lecteur' : `Ouvrir le lecteur ${SOURCE[emb.src].fr}`}</button>
      {open && <iframe title={`Lecteur officiel ${SOURCE[emb.src].fr} : ${t.title}`} src={emb.embed} height={emb.h} className="w-full rounded-2xl" style={{ border: 0, background: 'rgba(255,255,255,.06)' }} allow="encrypted-media; clipboard-write; fullscreen" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />}
      {open && <p className="text-[0.8rem]" style={{ color: 'var(--dim)' }}>Lecteur officiel de la plateforme : la lecture démarre quand vous appuyez sur son bouton.</p>}</div>
  );
  if (t.url) return <a className="btn-ghost inline-flex items-center gap-1.5" href={t.url} target="_blank" rel="noreferrer">Ouvrir le lien<ExternalLink size={13} /></a>;
  return <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>Aucune source audio : référence seulement. Ajoutez un lien ou un fichier autorisé depuis le studio.</p>;
}

/* ---------------- fiche d'une intervention musicale ---------------- */
export function CueDetails({ cue, embedded, onClose, onOpenMoment }: { cue: Moment; embedded?: boolean; onClose?: () => void; onOpenMoment?: (id: string) => void }) {
  const A = useApp.getState; const { st, music, prog, people, artists, W, data } = useSound(); const [edit, setEdit] = useState(false); const [shiftOpen, setShiftOpen] = useState(false);
  const s = cue.sound as SoundCue; const art = artistOf(cue, people); const trk = cueTracks(cue, music); const ven = W?.venues.find((v) => v.id === cue.venueId); const forM = s.forMoment ? data.moments[s.forMoment] : undefined;
  const tz = st.tz, T = (x: number) => fmtTime(x, tz, st.hour12); const stat = CUE_STATUS[s.status]; const lk = Object.values(data.links).find((l) => l.to === cue.id && l.sync);
  const locked = !!art && s.status === 'confirmed'; const late = s.live?.flag === 'late' ? s.live.late : undefined;
  const upd = (patch: Partial<SoundCue>, extra: Partial<Moment> = {}, label?: string) => patchCue(cue, music, patch, extra, label);
  const pl = music.playlists.find((p) => p.id === s.playlistId);
  return (
    <div className="space-y-4">
      {!embedded && <div className="flex items-start gap-3"><div className="min-w-0 flex-1"><div className="kicker">{CUE_KIND[s.kind].fr}{s.instrument ? ` · ${s.instrument}` : ''}</div><h3 className="serif text-[1.55rem] leading-tight">{cue.title}</h3></div>{onClose && <button className="btn-round" onClick={onClose} aria-label="Fermer"><X size={18} /></button>}</div>}
      <div className="flex flex-wrap items-center gap-2"><Chip c={stat.c}>{stat.fr}</Chip>{locked && <Chip c="#fcd34d">Engagement confirmé : protégé</Chip>}{cue.isDemo && <span className="badge">démo</span>}{s.live && <Chip c={LIVE_FLAG[s.live.flag].c}>{LIVE_FLAG[s.live.flag].fr}{late ? ` +${late} min` : ''}</Chip>}</div>
      <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>{stat.hint}</p>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="card !p-3.5"><div className="lbl !mb-0.5">Horaire</div><div className="serif text-[1.6rem] leading-none tabular-nums">{T(cue.start)}</div><div className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>{fmtShort(cue.start, tz)} · {dur(cue.end - cue.start)}, fin {T(cue.end)}</div></div>
        <div className="card !p-3.5"><div className="lbl !mb-0.5">Lieu</div><div className="text-[1rem] font-semibold leading-snug">{ven?.name || 'Non précisé'}</div><div className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>{ven?.address || ''}</div></div>
      </div>
      <div className="card !p-3.5 flex items-center gap-3">{art ? <Avatar p={art} size={52} /> : <span className="w-[52px] h-[52px] rounded-full flex items-center justify-center" style={{ background: 'var(--glass-2)' }}><Mic2 size={22} /></span>}<div className="min-w-0 flex-1"><div className="lbl !mb-0.5">Artiste · prestataire</div><div className="text-[1.05rem] font-semibold leading-snug truncate">{art ? art.name : 'Aucun artiste attribué'}</div><div className="text-[0.84rem] truncate" style={{ color: 'var(--dim)' }}>{art ? `${art.trade} · ${art.company}` : 'Le moment reste libre.'}</div></div>{art && <button className="btn-ghost !py-1.5" onClick={() => { A().setPanel(null); A().openProfile(art.id); }}>Profil</button>}</div>
      {forM && <button className="card card-hover !p-3.5 w-full text-left flex items-center gap-3" onClick={() => onOpenMoment?.(forM.id)}><Clock size={18} style={{ color: 'var(--glow)' }} /><div className="min-w-0 flex-1"><div className="lbl !mb-0.5">Moment associé (synchronisé)</div><div className="text-[1rem] font-semibold truncate">{forM.title}</div><div className="text-[0.84rem] tabular-nums" style={{ color: 'var(--dim)' }}>{T(forM.start)}–{T(forM.end)}{lk ? ' · suit son décalage' : ''}</div></div><ArrowRight size={16} /></button>}
      {late && <div className="rounded-2xl px-3.5 py-2.5 flex gap-2.5 text-[0.92rem]" style={{ background: 'color-mix(in srgb, #fbbf24 14%, transparent)' }}><AlertTriangle size={17} className="shrink-0 mt-0.5" style={{ color: '#fcd34d' }} /><span>Retard signalé : +{late} min. <button className="underline underline-offset-4" onClick={() => moveCue(cue, late)}>Proposer un nouvel horaire</button> (rien ne change sans votre validation).</span></div>}
      <div className="space-y-2"><div className="lbl">{s.kind === 'silence' ? 'Silence volontaire' : s.kind === 'playlist' ? 'Playlist' : 'Morceaux'}</div>
        {s.kind === 'silence' && <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>Aucune musique : ce moment est laissé au silence.</p>}
        {pl && <div className="card !p-3 text-[0.95rem]"><b>{pl.name}</b> · {pl.trackIds.length} morceau{pl.trackIds.length > 1 ? 'x' : ''}</div>}
        {s.kind !== 'silence' && trk.length === 0 && <p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>{s.status === 'free' ? 'Liberté artistique : aucun titre n’est imposé.' : 'Aucun morceau choisi pour l’instant.'}</p>}
        {trk.map((t) => <div key={t.id} className="card !p-3 space-y-2"><div className="flex items-center gap-3"><Cover t={t} size={44} /><div className="min-w-0 flex-1"><div className="font-semibold leading-snug truncate">{t.title}</div><div className="text-[0.84rem] truncate" style={{ color: 'var(--dim)' }}>{t.artist} · {fmtDur(t.durSec)}</div></div><Chip c={SOURCE[t.src].c}>{SOURCE[t.src].fr}</Chip></div><TrackListen t={t} compact /></div>)}
      </div>
      {s.notes && <div className="card !p-3.5"><div className="lbl !mb-0.5">Consignes des mariés</div><p className="text-[0.98rem] leading-snug whitespace-pre-wrap">{s.notes}</p></div>}
      {s.needs && <div className="card !p-3.5"><div className="lbl !mb-0.5">Besoins techniques</div><p className="text-[0.95rem] leading-snug">{s.needs}</p></div>}
      {s.privateNote && <div className="card !p-3.5"><div className="lbl !mb-0.5">Note privée des mariés</div><p className="text-[0.95rem] leading-snug" style={{ color: 'var(--dim)' }}>{s.privateNote}</p></div>}
      <div className="flex flex-wrap gap-2">
        <button className="btn-solid" onClick={() => setEdit(!edit)}><Pencil size={15} className="inline mr-1.5 -mt-0.5" />{edit ? 'Fermer l’édition' : 'Modifier'}</button>
        <button className="btn-ghost" onClick={() => setShiftOpen(!shiftOpen)}>Déplacer</button>
        {forM && <button className="btn-ghost" onClick={() => A().requestMove(forM.id, undefined, forM.start + 15 * 60000, forM.end + 15 * 60000, `Retard de « ${forM.title} »`)}>Si « {forM.title.length > 18 ? forM.title.slice(0, 17) + '…' : forM.title} » a 15 min de retard</button>}
        {!embedded && <button className="btn-ghost" onClick={() => { A().setPanel(null); A().select(cue.id); }}>Fiche complète</button>}
      </div>
      {shiftOpen && <div className="card !p-3.5 space-y-2"><p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>{locked ? 'Engagement confirmé : un nouvel horaire est seulement proposé à l’artiste, jamais appliqué en silence.' : 'Un aperçu des conséquences s’ouvre avant toute validation.'}</p><div className="flex flex-wrap gap-1.5">{[-15, -5, 5, 15, 30].map((m) => <button key={m} className="chip" onClick={() => moveCue(cue, m)}>{m > 0 ? '+' : '−'}{Math.abs(m)} min</button>)}</div></div>}
      {edit && (
        <div className="card !p-4 space-y-3">
          <label className="block"><Lbl>Titre de l’intervention</Lbl><input className="field" defaultValue={cue.title} key={cue.id + cue.title} onBlur={(e) => e.target.value.trim() && e.target.value !== cue.title && A().updateMoment(cue.id, { title: e.target.value.trim() })} /></label>
          <div className="grid grid-cols-2 gap-2"><label className="block"><Lbl>Nature</Lbl><select className="field" value={s.kind} onChange={(e) => upd({ kind: e.target.value as CueKind })}>{(Object.keys(CUE_KIND) as CueKind[]).map((k) => <option key={k} value={k}>{CUE_KIND[k].fr}</option>)}</select></label>
            <label className="block"><Lbl>Instrument</Lbl><input className="field" defaultValue={s.instrument || ''} key={cue.id + (s.instrument || '')} placeholder="Platines, saxophone…" onBlur={(e) => e.target.value !== (s.instrument || '') && upd({ instrument: e.target.value || undefined })} /></label></div>
          <label className="block"><Lbl>Artiste (profil du casting)</Lbl><select className="field" value={s.artistId || ''} onChange={(e) => { const id = e.target.value || undefined; upd({ artistId: id }, { ...statusExtra(s.status, id), resources: [`snd_${id || 'libre'}`], color: id ? people[id]?.color : cue.color }); }}><option value="">Aucun · libre</option>{artists.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.trade}</option>)}</select></label>
          <div><Lbl>Statut</Lbl><div className="flex flex-wrap gap-1.5">{(Object.keys(CUE_STATUS) as CueStatus[]).map((k) => <button key={k} className={`chip ${s.status === k ? 'chip-on' : ''}`} aria-pressed={s.status === k} onClick={() => upd({ status: k }, statusExtra(k, s.artistId), k === 'confirmed' ? 'Confirmation reçue de l’artiste' : undefined)}>{CUE_STATUS[k].fr}</button>)}</div><p className="text-[0.82rem] mt-1" style={{ color: 'var(--dim)' }}>« Confirmé » signifie que l’artiste a répondu : n’utilisez-le que si vous avez sa confirmation.</p></div>
          <label className="block"><Lbl>Moment du programme associé</Lbl><select className="field" value={s.forMoment || ''} onChange={(e) => A().linkCue(cue.id, e.target.value || null)}><option value="">Aucun (indépendant)</option>{prog.map((p) => <option key={p.id} value={p.id}>{T(p.start)} · {p.title}</option>)}</select></label>
          {s.kind !== 'silence' && <div><Lbl>Morceaux associés</Lbl>{music.tracks.length === 0 ? <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>La bibliothèque est vide : ajoutez des morceaux dans l’onglet Playlist.</p> : <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">{music.tracks.map((t) => { const on = s.trackIds.includes(t.id); return <button key={t.id} className={`chip !text-[0.82rem] ${on ? 'chip-on' : ''}`} aria-pressed={on} onClick={() => upd({ trackIds: on ? s.trackIds.filter((x) => x !== t.id) : [...s.trackIds, t.id] })}>{t.title}</button>; })}</div>}
            {music.playlists.length > 0 && <select className="field mt-2" value={s.playlistId || ''} onChange={(e) => upd({ playlistId: e.target.value || undefined })} aria-label="Playlist"><option value="">Aucune playlist</option>{music.playlists.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}</div>}
          <label className="block"><Lbl>Consignes (visibles par l’artiste)</Lbl><textarea className="field" rows={3} defaultValue={s.notes || ''} key={cue.id + (s.notes || '')} onBlur={(e) => e.target.value !== (s.notes || '') && upd({ notes: e.target.value || undefined })} /></label>
          <label className="block"><Lbl>Besoins techniques</Lbl><input className="field" defaultValue={s.needs || ''} key={cue.id + (s.needs || '')} placeholder="Micro HF, prise 220 V…" onBlur={(e) => e.target.value !== (s.needs || '') && upd({ needs: e.target.value || undefined })} /></label>
          <label className="block"><Lbl>Note privée (mariés uniquement)</Lbl><textarea className="field" rows={2} defaultValue={s.privateNote || ''} key={cue.id + (s.privateNote || '')} onBlur={(e) => e.target.value !== (s.privateNote || '') && upd({ privateNote: e.target.value || undefined })} /></label>
          <button className="btn-ghost w-full" style={{ color: '#f9a8d4' }} onClick={() => { A().deleteMoment(cue.id); onClose?.(); }}><Trash2 size={15} className="inline mr-1.5 -mt-0.5" />Supprimer cette intervention</button>
        </div>)}
    </div>
  );
}

/* ---------------- ajout d'une intervention depuis la bibliothèque ---------------- */
export function AddCue({ forMoment, onDone }: { forMoment?: Moment; onDone: (id?: string) => void }) {
  const A = useApp.getState; const { st, music, prog, artists, setMusic, W } = useSound(); const lib = libOf(music);
  const [libId, setLibId] = useState(''); const [title, setTitle] = useState(''); const [kind, setKind] = useState<CueKind>('track'); const [min, setMin] = useState(5); const [forId, setForId] = useState(forMoment?.id || ''); const [art, setArt] = useState('');
  const [custom, setCustom] = useState(false); const [cl, setCl] = useState('');
  const base = prog.find((p) => p.id === forId);
  const pick = (id: string) => { setLibId(id); const it = lib.find((x) => x.id === id); if (it) { setTitle(it.label); setKind(it.kind || 'track'); setMin(it.min); } };
  const create = () => {
    if (!title.trim()) { A().toast('Donnez un titre à l’intervention.', { essential: true }); return; }
    const start = base ? base.start : (W?.date ?? Date.now()); const end = start + Math.max(1, min) * 60000;
    const a = artists.find((x) => x.id === art);
    const id = A().createCue({ title: title.trim(), start, end, venueId: base?.venueId, color: a?.color || base?.color || '#a5b4fc', resources: [`snd_${art || 'libre'}`], ...statusExtra(art ? 'request' : 'free', art || undefined), sound: { kind, trackIds: [], artistId: art || undefined, status: art ? 'request' : 'free', lib: libId || undefined } }, forId || null);
    A().toast(`« ${title.trim()} » ajouté à la partition : visible sur le cadran, la journée et PREVIEW.`); onDone(id);
  };
  return (
    <div className="card !p-4 space-y-3">
      <div className="lbl">Bibliothèque de moments musicaux <span className="normal-case tracking-normal opacity-70">· des points de départ, rien n’est imposé</span></div>
      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">{lib.map((it) => <button key={it.id} className={`chip !text-[0.84rem] ${libId === it.id ? 'chip-on' : ''}`} onClick={() => pick(it.id)}>{it.label}</button>)}<button className="chip !text-[0.84rem]" onClick={() => setCustom(!custom)}><Plus size={13} className="inline mr-1 -mt-0.5" />Mon moment</button></div>
      {custom && <div className="flex gap-2"><input className="field" placeholder="Nom de votre moment musical" value={cl} onChange={(e) => setCl(e.target.value)} /><button className="btn-solid !px-4" onClick={() => { if (!cl.trim()) return; const id = `c_${uid().slice(0, 6)}`; setMusic((m) => ({ ...m, lib: [...m.lib, { id, label: cl.trim(), min: 5, kind: 'track', custom: true }] })); setCl(''); setCustom(false); pick(id); }}>Ajouter</button></div>}
      <input className="field" placeholder="Titre de l’intervention" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Titre" />
      <div className="grid grid-cols-2 gap-2"><select className="field" value={kind} onChange={(e) => setKind(e.target.value as CueKind)} aria-label="Nature">{(Object.keys(CUE_KIND) as CueKind[]).map((k) => <option key={k} value={k}>{CUE_KIND[k].fr}</option>)}</select><label className="flex items-center gap-2"><input className="field" inputMode="numeric" value={min} onChange={(e) => setMin(parseInt(e.target.value, 10) || 0)} aria-label="Durée en minutes" /><span className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>min</span></label></div>
      <select className="field" value={forId} onChange={(e) => setForId(e.target.value)} aria-label="Moment du programme"><option value="">Aucun moment associé</option>{prog.map((p) => <option key={p.id} value={p.id}>{fmtTime(p.start, st.tz, st.hour12)} · {p.title}</option>)}</select>
      <select className="field" value={art} onChange={(e) => setArt(e.target.value)} aria-label="Artiste"><option value="">Aucun artiste · libre</option>{artists.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.trade}</option>)}</select>
      <p className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>L’intervention commence avec le moment choisi et le suit s’il est décalé (moteur de causalité). Vous pourrez ajuster l’horaire ensuite.</p>
      <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={() => onDone()}>Annuler</button><button className="btn-solid flex-[2]" onClick={create}>Ajouter à la partition</button></div>
    </div>
  );
}
export { Check, Music2, Users, Volume2, VolumeX, MapPin, wedDefaults, useRef };
