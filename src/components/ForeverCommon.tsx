import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Check, FileAudio, Film, ImagePlus, Mic, Music2, Pencil, Trash2, Type, Upload, X, Brush, Link2 } from 'lucide-react';
import { useApp } from '../lib/store';
import { VoiceRecorder, DrawPad } from './Capture';
import { Avatar } from './Wedding';
import { AUTH_LABEL, KIND_LABEL, VIS_LABEL, addToDate, foreverOf, memoriesOf, phaseOf, refOf, type Memory } from '../lib/forever';
import { embedOf } from '../lib/soundtrack';
import { uploadFile } from '../lib/upload';
import { fmtLong, fmtShort, fmtTime } from '../lib/tz';
import supabase from '../lib/supabase';
import { uid, type Capsule, type Media, type MemAuth, type MemVis, type Moment, type Person, type Venue } from '../lib/types';

export const QUOTE = ['Le temps passe.', 'Les liens demeurent.', 'Les histoires se transmettent.'];

export function useNowF(ms = 1000) {
  const sim = useApp((s) => s.foreverSim); const [n, setN] = useState(Date.now()); useEffect(() => { const id = setInterval(() => setN(Date.now()), ms); return () => clearInterval(id); }, [ms]);
  return sim ?? n;
}
export function useForever() {
  const st = useApp((s) => s.settings); const data = useApp((s) => s.data); const sim = useApp((s) => s.foreverSim); const now = useNowF();
  const W = st.wedding; const f = foreverOf(st); const mems = useMemo(() => memoriesOf(data), [data.moments]); // eslint-disable-line react-hooks/exhaustive-deps
  const people = useMemo(() => Object.values(data.people), [data.people]); const places: Venue[] = useMemo(() => [...(W?.venues || []), ...(st.places || [])], [W?.venues, st.places]);
  return { st, data, W, f, now, sim, phase: phaseOf(W, now, st.tz), mems, people, places, real: !!W && W.isDemo === false };
}
/** Échap pour les fenêtres superposées : ferme seulement la fenêtre, pas toute la page. */
export function useEscape(active: boolean, fn: () => void) { useEffect(() => { if (!active) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fn(); } }; window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true); }, [active, fn]); }
export const LIGHTVARS = { '--fg': '#17151f', '--ink': '#ffffff', '--dim': 'rgba(23,21,31,.66)', '--glass': 'rgba(23,21,31,.05)', '--glass-2': 'rgba(23,21,31,.09)', '--glass-b': 'rgba(23,21,31,.16)', '--faint': 'rgba(23,21,31,.12)', '--glow': '#7c5cd6', '--bg': '#fbf9f6' } as React.CSSProperties;
/** Les fenêtres superposées sortent de la page pour recouvrir toute l'application, barre supérieure comprise. */
export const Portal = ({ children }: { children: React.ReactNode }) => createPortal(children, document.body);
export const saveBlobAs = (blob: Blob, name: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

export function AuthBadge({ a, small }: { a: MemAuth; small?: boolean }) {
  const c = a === 'original' ? '#86efac' : a === 'reconstruction' ? '#fcd34d' : '#a5b4fc';
  return <span className="inline-flex items-center gap-1.5 font-medium rounded-full whitespace-nowrap" style={{ fontSize: small ? '.72rem' : '.8rem', padding: small ? '.15rem .55rem' : '.2rem .65rem', background: `color-mix(in srgb, ${c} 22%, transparent)`, color: a === 'original' ? '#166534' : a === 'reconstruction' ? '#92400e' : '#4338ca' }}><span className="w-1.5 h-1.5 rounded-full" style={{ background: c }} />{AUTH_LABEL[a]}</span>;
}
export function MemoryMedia({ m, big }: { m: Memory; big?: boolean }) {
  if (m.kind === 'photo' && m.url) return <img src={m.url} alt={m.title} loading="lazy" className="w-full object-cover" style={{ borderRadius: 18, aspectRatio: big ? undefined : '4 / 3', maxHeight: big ? '70vh' : undefined, objectFit: big ? 'contain' : 'cover', background: m.media?.drawing ? '#fff' : undefined }} />;
  if (m.kind === 'video' && m.url) { const e = embedOf(m.url); return e?.embed ? <iframe title={m.title} src={e.embed} height={big ? 340 : 200} className="w-full rounded-2xl" style={{ border: 0 }} loading="lazy" allow="encrypted-media; fullscreen" referrerPolicy="strict-origin-when-cross-origin" /> : /^https:\/\/[^/]*supabase\.co\//.test(m.url) || m.url.startsWith('/') ? <video src={m.url} controls preload="metadata" className="w-full rounded-2xl" style={{ maxHeight: big ? '60vh' : 220, background: '#000' }} /> : <a className="btn-ghost inline-block" href={m.url} target="_blank" rel="noreferrer">Ouvrir la vidéo</a>; }
  if (m.kind === 'audio' && m.url) return <div className="rounded-2xl p-4 flex items-center gap-3" style={{ background: '#fff', border: big ? '1px solid rgba(23,21,31,.1)' : 'none' }}><span className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ background: '#efece7' }}><FileAudio size={20} /></span><audio src={m.url} controls preload="none" className="w-full" /></div>;
  if (m.kind === 'text') return <p className={`serif leading-snug whitespace-pre-wrap ${big ? '' : 'p-5'}`} style={{ fontSize: big ? '1.6rem' : '1.2rem' }}>« {m.text} »</p>;
  return <div className="rounded-2xl flex items-center justify-center text-center p-6 serif" style={{ aspectRatio: '4 / 3', background: 'linear-gradient(135deg, color-mix(in srgb, #f9a8d4 35%, transparent), color-mix(in srgb, #a5b4fc 35%, transparent))', fontSize: '1.4rem' }}>{m.title}</div>;
}

/* ---------------- ajouter un souvenir ou une pièce à un moment existant ---------------- */
type K = 'photo' | 'video' | 'text' | 'voice' | 'drawing' | 'audio';
const KS: { id: K; label: string; Icon: typeof Camera }[] = [{ id: 'photo', label: 'Photo', Icon: Camera }, { id: 'video', label: 'Vidéo', Icon: Film }, { id: 'text', label: 'Texte', Icon: Type }, { id: 'voice', label: 'Voix', Icon: Mic }, { id: 'drawing', label: 'Dessin', Icon: Brush }, { id: 'audio', label: 'Musique', Icon: Music2 }];
export function AddMemory({ momentId, onDone, defaultVenue }: { momentId?: string; onDone: (ref?: string) => void; defaultVenue?: string }) {
  const A = useApp.getState; const F = useForever(); const [kind, setKind] = useState<K>('photo'); const [file, setFile] = useState<File | null>(null); const [link, setLink] = useState(''); const [text, setText] = useState(''); const [cap, setCap] = useState('');
  const [mid, setMid] = useState(momentId || 'new'); const [title, setTitle] = useState(''); const [date, setDate] = useState(''); const [venue, setVenue] = useState(defaultVenue || ''); const [ppl, setPpl] = useState<string[]>([]); const [vis, setVis] = useState<MemVis>('private'); const [recon, setRecon] = useState(false); const [consent, setConsent] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const fr = useRef<HTMLInputElement>(null);
  const moments = useMemo(() => Object.values(F.data.moments).filter((m) => (m.owner === 'me' || m.isDemo) && m.ring !== 'finance' && m.ring !== 'soundtrack' && m.ring !== 'providers' && m.kind !== 'travel' && m.ring !== 'travel').sort((a, b) => b.start - a.start).slice(0, 400), [F.data.moments]);
  const accept = kind === 'photo' ? 'image/*' : kind === 'video' ? 'video/*' : 'audio/*'; const needFile = kind === 'photo' || kind === 'audio'; const needsConsent = ['video', 'voice', 'audio'].includes(kind);
  const pick = (f: File) => { setErr(''); if (f.size > 3 * 1024 * 1024) { setErr(kind === 'video' ? 'Vidéo trop volumineuse (3 Mo maximum) : collez plutôt un lien de vidéo.' : 'Fichier trop volumineux (3 Mo maximum).'); return; } setFile(f); };
  const save = async () => {
    setErr(''); const t = text.trim();
    if (kind === 'text' && !t) { setErr('Écrivez votre texte.'); return; } if (needFile && !file) { setErr('Choisissez un fichier.'); return; } if (kind === 'video' && !file && !/^https:\/\//i.test(link.trim())) { setErr('Choisissez une vidéo ou collez un lien https://.'); return; } if ((kind === 'voice' || kind === 'drawing') && !file) { setErr(kind === 'voice' ? 'Enregistrez d’abord votre message.' : 'Validez d’abord votre dessin.'); return; }
    if (mid === 'new') { if (!title.trim()) { setErr('Donnez un titre à ce souvenir.'); return; } if (!date) { setErr('Indiquez sa date.'); return; } }
    if (needsConsent && !consent) { setErr('Confirmez que les personnes concernées sont d’accord et que vous avez le droit de conserver ce contenu.'); return; }
    setBusy(true);
    try {
      let url: string | undefined; if (file) url = (await uploadFile(file, A().workspace)).url; else if (kind === 'video') url = link.trim();
      const author = F.st.profileName || 'Moi'; const k: Media['kind'] = kind === 'photo' || kind === 'drawing' ? 'photo' : kind === 'video' ? 'video' : kind === 'text' ? 'text' : 'audio';
      const base: Moment | undefined = mid !== 'new' ? F.data.moments[mid] : undefined; const at = mid === 'new' ? new Date(`${date}T12:00:00`).getTime() : base?.start ?? Date.now();
      const media: Media = { id: uid(), kind: k, url, text: kind === 'text' ? t : undefined, ts: Date.now(), at, name: file?.name, caption: cap.trim() || undefined, by: author, auth: recon ? 'reconstruction' : 'original', vis, people: ppl.length ? ppl : undefined, drawing: kind === 'drawing' || undefined, sound: k === 'audio' ? { cat: kind === 'voice' ? 'voice' : 'musical', perm: vis === 'private' ? 'private' : vis === 'shared' ? 'guests' : 'couple', consent: true, by: author } : undefined };
      if (mid === 'new') { const id = A().createMoment({ title: title.trim(), start: at, end: at + 36e5, category: 'moment', kind: 'normal', important: true, venueId: venue || undefined, location: F.places.find((v) => v.id === venue)?.name || '', media: [media], tags: ['souvenir'] } as Partial<Moment> & { start: number; end: number }, `Souvenir : ${title.trim()}`); A().toast('Souvenir ajouté à votre mémoire.'); onDone(refOf(id, media.id)); }
      else { A().updateMoment(mid, { media: [...(base as Moment).media, media], ...(venue && !(base as Moment).venueId ? { venueId: venue } : {}) }, `Souvenir ajouté à « ${(base as Moment).title} »`); A().toast('Souvenir rattaché au moment.'); onDone(refOf(mid, media.id)); }
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Type de souvenir">{KS.map((k) => <button key={k.id} role="tab" aria-selected={kind === k.id} className={`chip inline-flex items-center gap-1.5 ${kind === k.id ? 'chip-on' : ''}`} onClick={() => { setKind(k.id); setFile(null); setErr(''); }}><k.Icon size={14} />{k.label}</button>)}</div>
      {(kind === 'photo' || kind === 'audio' || kind === 'video') && <div className="space-y-2"><button className="btn-ghost w-full" onClick={() => fr.current?.click()}><Upload size={15} className="inline mr-1.5 -mt-0.5" />{file ? file.name : kind === 'photo' ? 'Choisir une photographie' : kind === 'video' ? 'Choisir une vidéo (3 Mo maximum)' : 'Choisir un fichier audio (3 Mo maximum)'}</button><input ref={fr} type="file" hidden accept={accept} onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ''; if (x) pick(x); }} />
        {kind === 'video' && !file && <input className="field" placeholder="ou collez un lien de vidéo (YouTube, https://…)" value={link} onChange={(e) => setLink(e.target.value)} inputMode="url" aria-label="Lien de la vidéo" />}</div>}
      {kind === 'text' && <textarea className="field" rows={4} maxLength={1500} placeholder="Un texte, un discours, un mot…" value={text} onChange={(e) => setText(e.target.value)} aria-label="Texte du souvenir" />}
      {kind === 'voice' && (file ? <div className="rounded-2xl p-3 flex items-center gap-3" style={{ background: 'var(--glass)' }}><Check size={18} /> Message prêt <button className="chip ml-auto" onClick={() => setFile(null)}>Refaire</button></div> : <VoiceRecorder onDone={(f) => setFile(f)} />)}
      {kind === 'drawing' && (file ? <div className="rounded-2xl p-3 flex items-center gap-3" style={{ background: 'var(--glass)' }}><Check size={18} /> Dessin prêt <button className="chip ml-auto" onClick={() => setFile(null)}>Refaire</button></div> : <DrawPad onDone={(f) => setFile(f)} />)}
      <input className="field" placeholder="Légende (facultatif)" value={cap} onChange={(e) => setCap(e.target.value)} maxLength={140} aria-label="Légende" />
      <div className="grid sm:grid-cols-2 gap-2"><label className="block"><span className="lbl">Moment concerné</span><select className="field" value={mid} onChange={(e) => setMid(e.target.value)}><option value="new">Un nouveau souvenir (hors programme)</option>{moments.map((m) => <option key={m.id} value={m.id}>{fmtShort(m.start, F.st.tz)} · {m.title}</option>)}</select></label>
        <label className="block"><span className="lbl">Lieu</span><select className="field" value={venue} onChange={(e) => setVenue(e.target.value)}><option value="">Aucun lieu</option>{F.places.filter((v) => v.cat !== 'home' || true).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label></div>
      {mid === 'new' && <div className="grid sm:grid-cols-2 gap-2"><input className="field" placeholder="Titre du souvenir" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} aria-label="Titre du souvenir" /><input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date du souvenir" /></div>}
      <div><span className="lbl">Personnes concernées</span><div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">{F.people.slice(0, 80).map((p) => { const on = ppl.includes(p.id); return <button key={p.id} className={`chip !py-1 !text-[.84rem] ${on ? 'chip-on' : ''}`} aria-pressed={on} onClick={() => setPpl(on ? ppl.filter((x) => x !== p.id) : [...ppl, p.id])}>{p.name.split(' ')[0]}</button>; })}</div></div>
      <div className="grid sm:grid-cols-2 gap-2"><label className="block"><span className="lbl">Qui peut le voir ?</span><select className="field" value={vis} onChange={(e) => setVis(e.target.value as MemVis)}>{(Object.keys(VIS_LABEL) as MemVis[]).map((v) => <option key={v} value={v}>{VIS_LABEL[v]}</option>)}</select></label>
        <label className="flex items-center gap-2.5 text-[.95rem] pt-6"><input type="checkbox" checked={recon} onChange={(e) => setRecon(e.target.checked)} />C’est une reconstitution (pas un souvenir original)</label></div>
      {needsConsent && <label className="flex items-start gap-2.5 text-[.92rem] leading-snug cursor-pointer"><input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />Les personnes concernées sont d’accord et j’ai le droit de conserver ce contenu.</label>}
      {err && <p role="alert" className="text-[.95rem]" style={{ color: '#b45309' }}>{err}</p>}
      <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={() => onDone()}>Annuler</button><button className="btn-solid flex-[2]" disabled={busy} onClick={() => void save()}>{busy ? 'Envoi…' : 'Conserver ce souvenir'}</button></div>
      <p className="text-[.8rem]" style={{ color: 'var(--dim)' }}>La date, l’auteur et la nature (authentique ou reconstitution) sont conservés. Rien n’est inventé ni retouché par l’application.</p>
    </div>
  );
}

/* ---------------- fiche d'un souvenir ---------------- */
export function MemoryView({ mem, onClose, onBook }: { mem: Memory; onClose: () => void; onBook?: (ref: string) => void }) {
  const A = useApp.getState; const F = useForever(); const m = mem.moment; const venue = F.places.find((v) => v.id === mem.venueId); const [cap, setCap] = useState(mem.media?.caption || ''); const people = mem.people.map((id) => F.data.people[id]).filter((p): p is Person => !!p);
  const patch = (p: Partial<Media>) => { if (!mem.media) return; A().updateMoment(m.id, { media: m.media.map((x) => (x.id === mem.media?.id ? { ...x, ...p } : x)) }, 'Modifier un souvenir'); };
  const remove = () => { if (!mem.media) return; if (!confirm('Supprimer ce souvenir ? Le fichier envoyé est aussi effacé du stockage.')) return; A().updateMoment(m.id, { media: m.media.filter((x) => x.id !== mem.media?.id) }, 'Supprimer un souvenir'); if (mem.url && /supabase\.co\/storage/.test(mem.url) && !mem.media.contribId) void import('../lib/upload').then((u) => u.deleteUploaded(mem.url as string, A().workspace)); A().toast('Souvenir supprimé.'); onClose(); };
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3"><div className="min-w-0 flex-1"><div className="text-[.78rem] tracking-[.3em] uppercase opacity-60">{KIND_LABEL[mem.kind]}</div><h3 className="serif leading-tight" style={{ fontSize: '1.9rem' }}>{mem.title}</h3><div className="text-[.98rem]" style={{ color: 'var(--dim)' }}>{fmtLong(mem.ts, F.st.tz)}{mem.by ? ` · ${mem.by}` : ''}</div></div><button className="btn-round" onClick={onClose} aria-label="Fermer"><X size={18} /></button></div>
      <MemoryMedia m={mem} big />
      <div className="flex flex-wrap items-center gap-2"><AuthBadge a={mem.auth} /><span className="chip !cursor-default">{VIS_LABEL[mem.vis]}</span>{mem.auth === 'demo' && <span className="text-[.85rem]" style={{ color: 'var(--dim)' }}>Contenu fictif de démonstration.</span>}</div>
      <div className="card !p-4 space-y-2"><div className="text-[.95rem]"><b>Moment :</b> {m.title} · {fmtShort(m.start, F.st.tz)} {fmtTime(m.start, F.st.tz)}</div>{venue && <div className="text-[.95rem]"><b>Lieu :</b> {venue.name}</div>}{people.length > 0 && <div className="flex items-center gap-2 flex-wrap"><b className="text-[.95rem]">Personnes :</b>{people.map((p) => <span key={p.id} className="inline-flex items-center gap-1.5 text-[.9rem]"><Avatar p={p} size={26} />{p.name.split(' ')[0]}</span>)}</div>}</div>
      {mem.media && <div className="card !p-4 space-y-3"><div className="lbl">Gérer ce souvenir</div>
        <label className="block"><span className="lbl">Légende</span><input className="field" value={cap} onChange={(e) => setCap(e.target.value)} onBlur={() => cap !== (mem.media?.caption || '') && patch({ caption: cap || undefined })} maxLength={140} /></label>
        <div className="grid sm:grid-cols-2 gap-2"><label className="block"><span className="lbl">Qui peut le voir ?</span><select className="field" value={mem.vis} onChange={(e) => patch({ vis: e.target.value as MemVis })}>{(Object.keys(VIS_LABEL) as MemVis[]).map((v) => <option key={v} value={v}>{VIS_LABEL[v]}</option>)}</select></label>
          <label className="block"><span className="lbl">Nature</span><select className="field" value={mem.auth === 'demo' ? 'original' : mem.auth} disabled={mem.auth === 'demo'} onChange={(e) => patch({ auth: e.target.value as MemAuth })}><option value="original">Authentique (vécu)</option><option value="reconstruction">Reconstitution</option></select></label></div>
        <div className="flex flex-wrap gap-2">{onBook && <button className="btn-solid" onClick={() => onBook(mem.ref)}>Ajouter au livre de vie</button>}{mem.url && <a className="btn-ghost inline-block" href={mem.url} download target="_blank" rel="noreferrer">Télécharger</a>}<button className="btn-ghost" style={{ color: '#be3b4a' }} onClick={remove}><Trash2 size={14} className="inline mr-1.5 -mt-0.5" />Supprimer</button></div></div>}
      <div className="flex gap-2"><button className="btn-ghost" onClick={() => { A().setPanel(null); A().select(m.id); }}><Pencil size={14} className="inline mr-1.5 -mt-0.5" />Ouvrir le moment</button></div>
    </div>
  );
}

/* ---------------- contributions des invités (mini-site) ---------------- */
export interface Contrib { id: string; author: string; kind: string; text: string; url: string; momentId: string; person: string; place: string; vis: MemVis; capsule: string; status: 'pending' | 'approved' | 'rejected'; applied: boolean; at: number }
export async function minisiteApi(body: Record<string, unknown>) {
  const tk = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;
  const r = await fetch('/api/minisite', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: `Bearer ${tk}` } : {}) }, body: JSON.stringify({ workspace: useApp.getState().workspace, ...body }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`); return j;
}
export function ContribReview({ onChange }: { onChange?: () => void }) {
  const A = useApp.getState; const F = useForever(); const code = F.W?.dream?.mini.code; const [list, setList] = useState<Contrib[] | null>(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState<string | null>(null);
  const load = async () => { if (!code) return; try { setList((await minisiteApi({ action: 'contribs', code })).contribs); setErr(''); } catch (e) { setErr((e as Error).message); } };
  useEffect(() => { void load(); }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!code) return <div className="card !p-5 space-y-2"><b>Contributions des invités</b><p className="text-[.95rem]" style={{ color: 'var(--dim)' }}>Ouvrez la section « Contributions » de votre mini-site (Salon › Mini-site) : vos invités pourront déposer photos, textes, dessins, vidéos et messages vocaux ; rien n’est diffusé sans votre validation.</p><button className="btn-ghost" onClick={() => A().openDream('minisite')}>Ouvrir le mini-site</button></div>;
  const approve = async (c: Contrib) => {
    setBusy(c.id); try {
      const kind: Media['kind'] = c.kind === 'drawing' || c.kind === 'photo' ? 'photo' : c.kind === 'video' ? 'video' : c.kind === 'audio' ? 'audio' : 'text';
      const pid = c.person ? F.people.find((p) => p.name.toLowerCase().includes(c.person.trim().toLowerCase().split(/\s+/)[0]) && c.person.trim().length > 1)?.id : undefined;
      if (c.capsule) {
        const preset = ({ next: { days: 1 }, y1: { years: 1 }, y5: { years: 5 }, y10: { years: 10 }, y25: { years: 25 }, y50: { years: 50 } } as Record<string, { years?: number; days?: number }>)[c.capsule]; const base = F.W?.date ?? Date.now();
        const cap: Capsule = { id: uid(), title: `Message de ${c.author}`, author: c.author, to: F.W ? F.W.names.join(' & ') : 'Les mariés', text: c.kind === 'text' ? c.text : c.text || undefined, media: c.kind !== 'text' && c.url ? [{ id: uid(), kind, url: c.url, ts: c.at, at: c.at, by: c.author, auth: 'original', drawing: c.kind === 'drawing' || undefined }] : [], openAt: addToDate(base, preset || { years: 1 }, F.st.tz), preset: c.capsule, perm: 'couple', created: c.at, from: 'contribution' };
        A().updateForever((f) => ({ ...f, capsules: [...f.capsules, cap] })); A().toast(`Capsule de ${c.author} ajoutée : elle restera scellée jusqu’à son ouverture.`);
      } else {
        const m = c.momentId ? F.data.moments[c.momentId] : undefined; const media: Media = { id: uid(), kind, url: c.url || undefined, text: c.kind === 'text' ? c.text : undefined, ts: c.at, at: c.at, by: c.author, auth: 'original', vis: c.vis, people: pid ? [pid] : undefined, drawing: c.kind === 'drawing' || undefined, contribId: c.id, caption: [c.kind !== 'text' ? c.text : '', c.place ? `Lieu : ${c.place}` : ''].filter(Boolean).join(' · ') || undefined };
        if (m) A().updateMoment(m.id, { media: [...m.media, media] }, `Contribution de ${c.author}`); else A().createMoment({ title: `Contribution de ${c.author}`, start: c.at, end: c.at + 36e5, category: 'moment', kind: 'normal', important: true, media: [media], tags: ['souvenir'] } as Partial<Moment> & { start: number; end: number }, `Contribution de ${c.author}`);
        A().toast(`Contribution de ${c.author} ajoutée à votre mémoire (auteur et date conservés).`);
      }
      await minisiteApi({ action: 'contrib-update', code, id: c.id, status: 'approved', applied: true }); await load(); onChange?.();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  };
  const act = async (c: Contrib, status: 'rejected' | 'pending') => { try { await minisiteApi({ action: 'contrib-update', code, id: c.id, status }); await load(); } catch (e) { setErr((e as Error).message); } };
  const del = async (c: Contrib) => { if (!confirm('Supprimer cette contribution et son fichier ?')) return; try { await minisiteApi({ action: 'contrib-remove', code, id: c.id, keepFile: c.applied }); await load(); } catch (e) { setErr((e as Error).message); } };
  const pending = (list || []).filter((c) => c.status === 'pending'); const rest = (list || []).filter((c) => c.status !== 'pending');
  const VL: Record<string, string> = { private: 'Privé · mariés seulement', shared: 'Partagé · mini-site après validation', family: 'Familial · mémoire familiale' };
  const card = (c: Contrib) => { const m = c.momentId ? F.data.moments[c.momentId] : undefined; return (
    <div key={c.id} className="card !p-4 space-y-2.5"><div className="flex items-start gap-3 flex-wrap"><div className="min-w-0 flex-1"><div className="font-semibold text-[1.05rem]">{c.author}</div><div className="text-[.88rem]" style={{ color: 'var(--dim)' }}>{c.kind === 'drawing' ? 'Dessin' : c.kind === 'photo' ? 'Photographie' : c.kind === 'video' ? 'Vidéo' : c.kind === 'audio' ? 'Message vocal / musique' : 'Message'} · {fmtShort(c.at, F.st.tz)} {fmtTime(c.at, F.st.tz)}{m ? ` · ${m.title}` : ''}{c.person ? ` · à propos de ${c.person}` : ''}{c.place ? ` · ${c.place}` : ''}</div></div><span className="chip !cursor-default">{c.status === 'approved' ? 'Validée' : c.status === 'rejected' ? 'Refusée' : 'À valider'}</span></div>
      {c.kind === 'text' ? <p className="serif text-[1.15rem] leading-snug whitespace-pre-wrap">« {c.text} »</p> : c.url && (c.kind === 'photo' || c.kind === 'drawing' ? <img src={c.url} alt="" className="rounded-xl max-h-64 object-contain" style={{ background: c.kind === 'drawing' ? '#fff' : undefined }} loading="lazy" /> : c.kind === 'video' ? <video src={c.url} controls preload="metadata" className="rounded-xl max-h-64" /> : <audio src={c.url} controls preload="none" className="w-full" />)}
      {c.kind !== 'text' && c.text && <p className="text-[.95rem]">{c.text}</p>}
      <div className="text-[.84rem]" style={{ color: 'var(--dim)' }}>{c.capsule ? `Capsule temporelle : s’ouvrira ${({ next: 'le lendemain du mariage', y1: 'au premier anniversaire', y5: 'dans 5 ans', y10: 'dans 10 ans', y25: 'dans 25 ans', y50: 'dans 50 ans' } as Record<string, string>)[c.capsule]}.` : VL[c.vis]}</div>
      <div className="flex flex-wrap gap-2">{c.status !== 'approved' && <button className="btn-solid !py-2" disabled={busy === c.id} onClick={() => void approve(c)}>{busy === c.id ? 'Ajout…' : c.capsule ? 'Valider en capsule' : 'Valider et ajouter à la mémoire'}</button>}{c.status === 'pending' && <button className="btn-ghost !py-2" onClick={() => void act(c, 'rejected')}>Refuser</button>}{c.status === 'rejected' && <button className="btn-ghost !py-2" onClick={() => void act(c, 'pending')}>Reconsidérer</button>}<button className="chip" style={{ color: '#be3b4a' }} onClick={() => void del(c)}>Supprimer</button></div></div>); };
  return (
    <div className="space-y-4"><div className="flex items-center gap-3"><h3 className="serif text-[1.6rem] flex-1">Contributions de vos invités</h3><button className="btn-ghost" onClick={() => void load()}>Actualiser</button></div>
      {err && <p role="alert" style={{ color: '#b45309' }}>{err}</p>}{list === null && !err && <p style={{ color: 'var(--dim)' }}>Chargement…</p>}
      {list && list.length === 0 && <p style={{ color: 'var(--dim)' }}>Aucune contribution pour l’instant. Partagez le lien de votre mini-site : rien n’apparaît sans votre validation.</p>}
      {pending.length > 0 && <div className="space-y-3"><div className="lbl">À valider ({pending.length})</div>{pending.map(card)}</div>}{rest.length > 0 && <div className="space-y-3"><div className="lbl">Déjà traitées</div>{rest.map(card)}</div>}</div>
  );
}
export { Link2, ImagePlus };
