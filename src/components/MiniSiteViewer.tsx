import { Children, cloneElement, isValidElement, useEffect, useId, useMemo, useState } from 'react';
import { PosterSVG, toPosterData } from './Poster';
import { DrawPad, VoiceRecorder } from './Capture';
import { countdown, publicHttps, type SiteSnap } from '../lib/dream';
import { fmtDay, fmtTime } from '../lib/tz';
import type { SourceKind } from '../lib/types';
import { SOURCE, embedOf } from '../lib/soundtrack';

const SERIF = "'Didot','Bodoni 72','Playfair Display',Georgia,'Times New Roman',serif";
const pad2 = (n: number) => String(n).padStart(2, '0');
function useVh() { const [h, setH] = useState({ w: window.innerWidth, h: window.innerHeight }); useEffect(() => { const f = () => setH({ w: window.innerWidth, h: window.innerHeight }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []); return h; }
const Sec = ({ children, dark, id, wide }: { children: React.ReactNode; dark?: boolean; id?: string; wide?: boolean }) => <section id={id} className={`min-w-0 overflow-hidden rounded-2xl border ${wide ? 'md:col-span-2' : ''}`} style={{ background: dark ? '#14101f' : '#fff', color: dark ? '#f6f5ff' : '#17151f', borderColor: dark ? '#14101f' : '#e4dfd9', scrollMarginTop: 96 }}><div className="mx-auto p-6 sm:p-8" style={{ maxWidth: 980 }}>{children}</div></section>;
const H = ({ k, children }: { k: string; children: React.ReactNode }) => <div className="mb-5"><div style={{ fontSize: '.78rem', letterSpacing: '.12em', textTransform: 'uppercase', marginBottom: 10 }}>{k}</div><h2 style={{ fontWeight: 600, fontSize: 'clamp(1.5rem, 3vw, 2.4rem)', lineHeight: 1.15, letterSpacing: '-.02em', overflowWrap: 'anywhere' }}>{children}</h2></div>;
const btn = (dark?: boolean, solid?: boolean): React.CSSProperties => ({ borderRadius: 999, padding: '.8rem 1.4rem', fontSize: '1.02rem', fontWeight: 600, border: solid ? 'none' : `1.5px solid ${dark ? 'rgba(255,255,255,.4)' : 'rgba(23,21,31,.3)'}`, background: solid ? (dark ? '#fff' : '#17151f') : 'transparent', color: solid ? (dark ? '#14101f' : '#fff') : 'inherit', cursor: 'pointer' });

function WeddingClock({ program, now, tz }: { program: SiteSnap['program']; now: number; tz: string }) {
  const sorted = [...program].sort((a,b) => a.start-b.start);
  const [picked, setPicked] = useState<string | null>(null);
  const active = sorted.find(m => m.start <= now && now < m.end);
  const next = sorted.find(m => m.start > now);
  const selected = sorted.find(m => m.id === picked) || active || next || sorted[sorted.length-1];
  if (!selected) return null;
  const minute = (t: number) => { const p = new Intl.DateTimeFormat('en-GB', {timeZone: tz, hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).formatToParts(t); return Number(p.find(x=>x.type==='hour')?.value)*60 + Number(p.find(x=>x.type==='minute')?.value); };
  const point = (m: number, radius: number) => { const a = m/1440*Math.PI*2-Math.PI/2; return {x:160+radius*Math.cos(a),y:160+radius*Math.sin(a)}; };
  const hand = point(minute(picked ? selected.start : now), 112);
  return <div className="grid gap-4">
    <svg viewBox="0 0 320 320" className="w-full mx-auto" style={{maxWidth:360}} role="img" aria-label="Cadran des moments sur 24 heures">
      <circle cx="160" cy="160" r="143" fill="none" stroke="currentColor" opacity=".22"/>
      {Array.from({length:24},(_,i)=>{const a=point(i*60,132), b=point(i*60, i%3===0?119:126), l=point(i*60,105);return <g key={i}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="currentColor" opacity=".65"/>{i%3===0&&<text x={l.x} y={l.y} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize="11">{pad2(i)}</text>}</g>})}
      {sorted.map(m=>{const p=point(minute(m.start),137);return <circle key={m.id} cx={p.x} cy={p.y} r={m.id===selected.id?7:4} fill={m.id===selected.id?'#f5a8c6':'#b8a7ff'}/>})}
      <line x1="160" y1="160" x2={hand.x} y2={hand.y} stroke="#f5a8c6" strokeWidth="2" opacity=".65"/>
      <circle cx="160" cy="160" r="75" fill="#14101f"/>
      <text x="160" y="146" textAnchor="middle" fill="#fff" fontSize="26" fontFamily={SERIF}>{fmtTime(picked?selected.start:now,tz)}</text>
      <text x="160" y="172" textAnchor="middle" fill="#ddd" fontSize="10">{picked?'Moment choisi':'Heure locale'}</text>
    </svg>
    <div aria-live="polite" className="text-center"><p className="text-xs uppercase tracking-widest opacity-70">{picked?'Moment choisi':active?'En cours':next?'Prochain moment':'Dernier moment prévu'}</p><p className="text-xl mt-1">{selected.title}</p><p className="opacity-80">{fmtTime(selected.start,tz)} · {selected.venue}</p></div>
    <div className="flex flex-wrap gap-2 justify-center">{sorted.map(m=><button type="button" key={m.id} aria-pressed={picked===m.id} onClick={()=>setPicked(m.id)} style={{...btn(true,picked===m.id),fontSize:'.8rem',padding:'.5rem .8rem'}}>{fmtTime(m.start,tz)} · {m.title}</button>)}</div>
    {picked&&<button type="button" onClick={()=>setPicked(null)} style={btn(true)}>Revenir au présent</button>}
  </div>;
}

const INTENTS = [
  { id: 'all', label: 'Tout', order: [] },
  { id: 'venir', label: 'Je viens au mariage', order: ['rsvp','horloge','programme','lieux','infos','faire-part','compte-a-rebours'] },
  { id: 'participer', label: 'Je participe', order: ['contrib','cagnotte','messages','programme','rsvp','faire-part'] },
  { id: 'decouvrir', label: 'Je découvre', order: ['faire-part','video','photos','musique','compte-a-rebours','messages'] },
] as const;
type SiteIntent = typeof INTENTS[number]['id'];
function intentFromUrl(): SiteIntent { const v = new URLSearchParams(location.search).get('intent'); return INTENTS.find(i => i.id === v)?.id || 'all'; }

export function SiteView({ snap, rsvp, shared }: { snap: SiteSnap; rsvp?: { code: string; pin?: string }; shared?: Shared[] }) {
  const posterId = useId().replace(/[^a-zA-Z0-9_-]/g, ''); const [now, setNow] = useState(Date.now()); useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const [intent, setIntent] = useState<SiteIntent>(() => rsvp ? intentFromUrl() : 'all');
  const chooseIntent = (id: SiteIntent) => {
    setIntent(id);
    if (rsvp) { const url = new URL(location.href); if (id === 'all') url.searchParams.delete('intent'); else url.searchParams.set('intent', id); history.replaceState(history.state, '', url); }
  };
  const video = publicHttps(snap.heroVideo); const gift = publicHttps(snap.giftUrl); const videoEmbed = video ? embedOf(video) : null;
  const s = snap.sections; const cd = snap.date ? countdown(snap.date, now, snap.tz) : null; const names = snap.names; const T = (x: number) => fmtTime(x, snap.tz);
  const pd = useMemo(() => toPosterData({ ...snap.poster, dateText: snap.poster.dateText || snap.dateText, placeText: snap.poster.placeText || snap.place || undefined }, names, snap.portraits), [snap, names]);
  const page = (
    <div className="mx-auto grid grid-cols-1 md:grid-cols-2 gap-3 p-3 sm:p-5 max-w-6xl" style={{ fontFamily: "'Avenir Next','Helvetica Neue',Arial,sans-serif", background: '#fbf9f6' }}>
      <section id="mini-site-introduction" className="relative isolate overflow-hidden md:col-span-2 rounded-2xl min-h-[70vh] flex flex-col items-center justify-center text-center px-6 py-12 gap-5" style={{ background: s.poster && snap.poster.photo ? '#14101f' : '#fbf9f6', color: s.poster && snap.poster.photo ? '#fff' : '#17151f' }}>
        {snap.poster.photo && s.poster && <><img src={snap.poster.photo} alt="" className="absolute inset-0 w-full h-full object-cover rounded-2xl" /><div className="absolute inset-0 rounded-2xl bg-black/55" aria-hidden="true" /></>}
        <div className="relative z-10 flex flex-col items-center gap-5">
        {snap.demo && <span className="rounded-full border border-current px-3 py-1 text-xs">Démonstration</span>}
        <span className="uppercase tracking-[.3em] text-xs">Notre mariage</span>
        {s.couple && snap.portraits.length > 0 && <div className="flex items-center justify-center gap-3 flex-wrap">{snap.portraits.map((p, i) => <img key={i} src={p} alt="Portrait du couple" className="rounded-full object-cover" style={{ width: 'clamp(90px,18vw,180px)', aspectRatio: '1' }} />)}</div>}
        <h1 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 'clamp(3rem,10vw,8rem)', lineHeight: 1.02, overflowWrap: 'anywhere' }}>{names[0]} <span style={{ fontStyle: 'italic' }}>&amp;</span> {names[1]}</h1>
        {s.poster && <p className="text-lg">{[snap.dateText, snap.place].filter(Boolean).join(' · ')}</p>}
        {snap.welcome && <p className="max-w-xl whitespace-pre-wrap text-lg">{snap.welcome}</p>}
        {s.couple && snap.couple && <p className="max-w-xl whitespace-pre-wrap text-base">{snap.couple}</p>}
        <nav aria-label="Accès rapides" className="flex flex-wrap gap-2 justify-center">{s.poster && <a href="#faire-part" style={btn(!!(s.poster && snap.poster.photo))}>Faire-part</a>}{s.program && snap.program.length>0 && <a href="#programme" style={btn(!!(s.poster && snap.poster.photo))}>Programme</a>}{s.venues && snap.venues.length>0 && <a href="#lieux" style={btn(!!(s.poster && snap.poster.photo))}>Lieux</a>}{video && <a href="#video" style={btn(!!(s.poster && snap.poster.photo))}>Vidéo</a>}{gift && <a href="#cagnotte" style={btn(!!(s.poster && snap.poster.photo))}>Cagnotte</a>}{s.rsvp && rsvp && <a href="#rsvp" style={btn(!!(s.poster && snap.poster.photo),true)}>Répondre</a>}</nav>
        <div className="w-full max-w-2xl pt-4"><p className="text-sm mb-3">Que souhaitez-vous faire ?</p><div role="group" aria-label="Votre intention" className="flex flex-wrap justify-center gap-2">{INTENTS.map(i => <button key={i.id} type="button" aria-pressed={intent === i.id} onClick={() => chooseIntent(i.id)} style={{...btn(!!(s.poster && snap.poster.photo), intent === i.id), fontSize:'.9rem',padding:'.65rem 1rem'}}>{i.label}</button>)}</div><p role="status" className="text-xs opacity-80 mt-3">{intent === 'all' ? 'Le site complet, dans son ordre habituel.' : 'Les rubriques utiles apparaissent en premier. Tout reste accessible.'}</p></div>
        </div>
      </section>
      {s.poster && <Sec id="faire-part" dark wide><H k="Notre faire-part">Vous êtes invités.</H><div className="mx-auto overflow-hidden rounded-xl" style={{ maxWidth: 440, boxShadow: '0 20px 70px rgba(0,0,0,.32)' }}><PosterSVG d={{ ...pd, brand: false }} W={480} H={640} id={`site-${posterId}`} label="Faire-part du mariage" className="w-full h-auto" /></div></Sec>}
      {video && <Sec id="video" wide><H k="Notre film">Notre histoire en images.</H>{videoEmbed?.src === "youtube" && videoEmbed.embed ? <iframe title="Vidéo des mariés" src={videoEmbed.embed} loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" style={{width:"100%",aspectRatio:"16/9",border:0,borderRadius:16}} /> : /\.(mp4|webm)(?:[?#]|$)/i.test(video) ? <video src={video} controls playsInline preload="none" poster={s.poster ? snap.poster.photo : undefined} style={{width:"100%",borderRadius:16}} /> : <a href={video} target="_blank" rel="noopener noreferrer" style={btn(false,true)}>Voir la vidéo</a>}</Sec>}
      {cd && s.countdown && <Sec id="compte-a-rebours"><H k="Le compte à rebours">{cd.past ? 'C’était le grand jour.' : cd.totalDays === 0 ? 'C’est aujourd’hui.' : `Plus que ${cd.totalDays} jour${cd.totalDays > 1 ? 's' : ''}.`}</H>
        <div className="grid grid-cols-3 gap-4 max-w-2xl">{([['Années', cd.years], ['Mois', cd.months], ['Jours', cd.days], ['Heures', cd.hours], ['Minutes', cd.minutes], ['Secondes', cd.seconds]] as const).map(([l, v]) => <div key={l}><div style={{ fontFamily: SERIF, fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{pad2(v)}</div><div style={{ fontSize: '.74rem', letterSpacing: '.2em', textTransform: 'uppercase', opacity: 0.6, marginTop: 6 }}>{l}</div></div>)}</div>
        {snap.milestones.length > 0 && <div className="mt-12 space-y-8">{snap.milestones.map((m) => <div key={m.days} className="grid sm:grid-cols-[8rem_1fr] gap-3"><div style={{ fontFamily: SERIF, fontSize: '2.2rem', lineHeight: 1 }}>{m.label}</div><div className="space-y-3">{m.photo && <img src={m.photo} alt="" loading="lazy" style={{ width: '100%', borderRadius: 18, aspectRatio: '16/9', objectFit: 'cover' }} />}{m.message && <p style={{ fontFamily: SERIF, fontSize: '1.5rem', lineHeight: 1.35 }}>{m.message}</p>}</div></div>)}</div>}</Sec>}
      {s.program && snap.program.length > 0 && <Sec id="horloge" dark><H k="Horloge du mariage">Chaque moment compte.</H><WeddingClock program={snap.program} now={now} tz={snap.tz} /></Sec>}
      {s.program && snap.program.length > 0 && <Sec id="programme" dark><H k="Le programme">La journée, heure par heure.</H>{snap.program.map((m) => <div key={m.id} className="flex items-baseline gap-5 sm:gap-8 py-4" style={{ borderTop: '1px solid rgba(255,255,255,.16)' }}><span style={{ fontFamily: SERIF, fontSize: 'clamp(1.5rem, 3vw, 2.1rem)', minWidth: '4.6ch', fontVariantNumeric: 'tabular-nums' }}>{T(m.start)}</span><span><span style={{ fontSize: '1.3rem' }}>{m.title}</span>{m.venue && <span style={{ display: 'block', opacity: 0.7, fontSize: '.95rem' }}>{m.venue}</span>}</span></div>)}</Sec>}
      {s.info && snap.info && <Sec id="infos"><H k="Informations pratiques">Pour bien vous préparer.</H><p style={{ fontSize: '1.15rem', lineHeight: 1.7, whiteSpace: 'pre-wrap', maxWidth: 680 }}>{snap.info}</p></Sec>}
      {s.venues && snap.venues.length > 0 && <Sec id="lieux" dark><H k="Les lieux">Où nous retrouver.</H><div className="space-y-10">{snap.venues.map((v) => <div key={v.id} className="grid gap-4 items-center">{v.photo ? <img src={v.photo} alt={v.name} loading="lazy" style={{ width: '100%', borderRadius: 22, aspectRatio: '4/3', objectFit: 'cover' }} /> : <div />}<div className="space-y-2"><div style={{ fontFamily: SERIF, fontSize: '2rem', lineHeight: 1.1 }}>{v.name}</div><div style={{ opacity: 0.85, fontSize: '1.05rem' }}>{v.address}</div>{v.hours && <div style={{ opacity: 0.7 }}>{v.hours}</div>}{v.address && <a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(v.address)} target="_blank" rel="noreferrer" className="block underline">Itinéraire Google Maps</a>}{v.lat != null && v.lng != null && <a href={`https://www.openstreetmap.org/?mlat=${v.lat}&mlon=${v.lng}#map=16/${v.lat}/${v.lng}`} target="_blank" rel="noreferrer" style={{ display: 'inline-block', marginTop: 8, textDecoration: 'underline', textUnderlineOffset: 4 }}>Voir sur la carte</a>}</div></div>)}</div></Sec>}
      {s.photos && snap.photos.length > 0 && <Sec id="photos"><H k="Photographies">Quelques images.</H><div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{snap.photos.map((p) => <img key={p} src={p} alt="" loading="lazy" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 16 }} />)}</div></Sec>}
      {s.music && snap.tracks.length > 0 && <Sec id="musique" dark><H k="La musique">Notre bande originale.</H><div className="space-y-6">{snap.tracks.map((t) => { const emb = embedOf(t.url); return <div key={t.id} className="space-y-2"><div style={{ fontSize: '1.3rem', fontWeight: 600 }}>{t.title} <span style={{ fontWeight: 400, opacity: 0.7, fontSize: '1rem' }}>· {t.artist} · {SOURCE[t.src as SourceKind]?.fr || ''}</span></div>{t.src === 'file' && t.url ? <audio src={t.url} controls preload="none" style={{ width: '100%', maxWidth: 520 }} /> : emb?.embed ? <iframe title={`Lecteur officiel : ${t.title}`} src={emb.embed} height={emb.h} loading="lazy" allow="encrypted-media; clipboard-write" referrerPolicy="strict-origin-when-cross-origin" style={{ width: '100%', maxWidth: 520, border: 0, borderRadius: 16 }} /> : t.url ? <a href={t.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>Écouter</a> : null}</div>; })}</div></Sec>}
      {gift && <Sec id="cagnotte" wide><H k="Notre urne de mariage">Un cadeau pour notre avenir.</H><div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center"><div className="rounded-2xl p-8 text-center" style={{background:"#eee7df",color:"#17151f"}}><div aria-hidden="true" className="mx-auto w-28 h-2 rounded-full bg-[#17151f]"/><div className="mt-8 text-4xl" aria-hidden="true">♡</div><div className="mt-3 uppercase tracking-widest text-sm">Merci</div></div><div className="space-y-4">{snap.giftText && <p className="whitespace-pre-wrap">{snap.giftText}</p>}<a href={gift} target="_blank" rel="noopener noreferrer" style={{...btn(false,true),display:"inline-block"}}>Participer à la cagnotte</a><p className="text-sm opacity-70">Vous serez redirigé vers le site externe choisi par les mariés. Aucun paiement n’est traité par AIME.</p></div></div></Sec>}
      {s.contrib && rsvp && <Sec id="contrib" dark wide><H k="Souvenirs">Gardons ce jour ensemble.</H><ContribForm {...rsvp} moments={snap.contribMoments || []} />{shared && shared.length > 0 && <div style={{ marginTop: 56 }}><div style={{ fontFamily: SERIF, fontSize: '1.8rem', marginBottom: 18 }}>Déjà partagés</div><div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{shared.map((x) => <figure key={x.id} style={{ margin: 0 }}>{x.kind === 'photo' || x.kind === 'drawing' ? <img src={x.url} alt="" loading="lazy" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 14, background: '#fff' }} /> : x.kind === 'video' ? <video src={x.url} controls preload="metadata" style={{ width: '100%', borderRadius: 14 }} /> : x.kind === 'audio' ? <audio src={x.url} controls preload="none" style={{ width: '100%' }} /> : <blockquote style={{ margin: 0, fontFamily: SERIF, fontSize: '1.1rem', lineHeight: 1.4 }}>« {x.text} »</blockquote>}<figcaption style={{ fontSize: '.8rem', opacity: 0.75, marginTop: 4 }}>{x.author}</figcaption></figure>)}</div></div>}</Sec>}
      {s.rsvp && rsvp && <Sec id="rsvp" wide><H k="Votre réponse">Serez-vous des nôtres ?</H><RsvpForm {...rsvp} /></Sec>}
      {s.messages && snap.messages.length > 0 && <Sec id="messages" dark><H k="Les messages">Mots d’amour.</H><div className="space-y-6">{snap.messages.map((m, i) => <blockquote key={i} style={{ fontFamily: SERIF, fontSize: '1.5rem', lineHeight: 1.4, fontStyle: 'italic' }}>« {m.text} »<footer style={{ fontFamily: 'inherit', fontStyle: 'normal', fontSize: '.95rem', opacity: 0.7, marginTop: 6 }}>— {m.author}</footer></blockquote>)}</div></Sec>}
      <footer id="mini-site-footer" className="md:col-span-2" style={{ background: '#fbf9f6', color: 'rgba(23,21,31,.6)', textAlign: 'center', padding: '2.5rem 1rem', fontSize: '.85rem', letterSpacing: '.3em', textTransform: 'uppercase' }}>Le Monde Aime{snap.demo ? ' · démonstration' : ''}<div style={{ letterSpacing: 'normal', textTransform: 'none', marginTop: 6, fontSize: '.8rem' }}>{fmtDay(snap.sharedAt, snap.tz)}</div></footer>
    </div>
  );
  // Reorder real DOM nodes, not just CSS: keyboard and screen-reader order follow the chosen intent.
  // Stable keys preserve guest form input while switching views. No new data or permissions.
  const order: readonly string[] = INTENTS.find(i => i.id === intent)?.order || [];
  const rank = (node: React.ReactNode) => {
    const id = isValidElement<{ id?: string }>(node) ? node.props.id : undefined;
    if (id === 'mini-site-introduction') return -1;
    if (id === 'mini-site-footer') return 1000;
    const i = id ? order.indexOf(id) : -1;
    return i < 0 ? 100 : i;
  };
  const children = Children.toArray(page.props.children);
  const ordered = intent === 'all' ? children : children.sort((a,b) => rank(a)-rank(b));
  return cloneElement(page, undefined, ordered);
}
export interface Shared { id: string; author: string; kind: string; text: string; url?: string; at: number }
const PRE: [string, string][] = [['', 'Tout de suite, après validation des mariés'], ['next', 'Le lendemain du mariage'], ['y1', 'Au premier anniversaire'], ['y5', 'Dans 5 ans'], ['y10', 'Dans 10 ans'], ['y25', 'Dans 25 ans'], ['y50', 'Dans 50 ans']];
function ContribForm({ code, pin, moments }: { code: string; pin?: string; moments: { id: string; title: string; start: number }[] }) {
  const [kind, setKind] = useState<'photo' | 'video' | 'text' | 'drawing' | 'audio'>('text'); const [author, setAuthor] = useState(() => localStorage.getItem('lma:guest') || ''); const [text, setText] = useState(''); const [file, setFile] = useState<File | null>(null); const [moment, setMoment] = useState(''); const [person, setPerson] = useState(''); const [place, setPlace] = useState(''); const [vis, setVis] = useState('private'); const [cap, setCap] = useState(''); const [consent, setConsent] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ok, setOk] = useState(false);
  const f: React.CSSProperties = { width: '100%', padding: '.9rem 1rem', borderRadius: 14, border: '1.5px solid rgba(255,255,255,.55)', background: 'rgba(255,255,255,.14)', fontSize: '1.05rem', color: '#fff', fontFamily: 'inherit' };
  const KS: [typeof kind, string][] = [['text', 'Un mot'], ['photo', 'Photo'], ['drawing', 'Dessin'], ['audio', 'Voix'], ['video', 'Vidéo']];
  const pick = (x: File) => { setErr(''); if (x.size > 3 * 1024 * 1024) { setErr('Fichier trop volumineux (3 Mo maximum).'); return; } setFile(x); };
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); if (!author.trim()) { setErr('Indiquez votre nom : il sera conservé avec votre contribution.'); return; } if (kind === 'text' ? !text.trim() : !file) { setErr(kind === 'text' ? 'Écrivez votre message.' : 'Ajoutez votre fichier.'); return; } if (kind !== 'text' && !consent) { setErr('Confirmez que vous avez le droit de partager ce contenu et que les personnes concernées sont d’accord.'); return; }
    setBusy(true); try {
      let url = ''; if (file) { const b64 = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(new Error('Lecture impossible')); r.readAsDataURL(file); }); const u = await fetch('/api/minisite', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'upload', code, pin, fileName: file.name, fileBase64: b64, contentType: file.type || 'application/octet-stream' }) }); const uj = await u.json().catch(() => ({})); if (!u.ok) throw new Error(uj.error || 'Envoi impossible'); url = uj.url; }
      const r = await fetch('/api/minisite', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'contribute', code, pin, author, kind, text: kind === 'text' ? text : cap, url, momentId: moment, personName: person, placeText: place, vis, capsule }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Envoi impossible'); localStorage.setItem('lma:guest', author.trim()); setOk(true);
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  const [capsule, setCapsule] = useState('');
  if (ok) return <div style={{ fontFamily: SERIF, fontSize: '1.8rem', lineHeight: 1.3 }}>Merci {author.split(' ')[0]} ! Votre contribution est envoyée aux mariés : ils la valident avant qu’elle soit conservée ou partagée.<div style={{ marginTop: 18 }}><button style={btn(false, false)} onClick={() => { setOk(false); setText(''); setFile(null); setConsent(false); setCap(''); }}>Ajouter une autre contribution</button></div></div>;
  return (
    <form onSubmit={send} style={{ maxWidth: 640, display: 'grid', gap: 14 }}>
      <div role="tablist" aria-label="Type de contribution" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{KS.map(([k, l]) => <button type="button" role="tab" aria-selected={kind === k} key={k} onClick={() => { setKind(k); setFile(null); setErr(''); }} style={{ ...btn(false, kind === k), padding: '.6rem 1.1rem', fontSize: '.95rem' }}>{l}</button>)}</div>
      {kind === 'text' && <textarea style={f} rows={4} maxLength={1200} placeholder="Votre message, avec vos mots…" value={text} onChange={(e) => setText(e.target.value)} aria-label="Votre message" />}
      {(kind === 'photo' || kind === 'video') && <label style={{ ...f, cursor: 'pointer', textAlign: 'center' }}>{file ? file.name : kind === 'photo' ? 'Choisir une photographie' : 'Choisir une vidéo (3 Mo maximum)'}<input type="file" hidden accept={kind === 'photo' ? 'image/*' : 'video/*'} onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ''; if (x) pick(x); }} /></label>}
      {kind === 'drawing' && (file ? <div style={f}>Dessin prêt <button type="button" onClick={() => setFile(null)} style={{ marginLeft: 12, textDecoration: 'underline', background: 'none', border: 0, color: 'inherit' }}>Refaire</button></div> : <div style={{ background: '#fbf9f6', color: '#17151f', borderRadius: 18, padding: 14 }}><DrawPad onDone={setFile} /></div>)}
      {kind === 'audio' && (file ? <div style={f}>Enregistrement prêt <button type="button" onClick={() => setFile(null)} style={{ marginLeft: 12, textDecoration: 'underline', background: 'none', border: 0, color: 'inherit' }}>Refaire</button></div> : <div style={{ background: '#fbf9f6', color: '#17151f', borderRadius: 18, padding: 14, display: 'grid', gap: 10 }}><VoiceRecorder onDone={setFile} /><label style={{ cursor: 'pointer', textDecoration: 'underline', fontSize: '.92rem' }}>ou choisir un fichier audio<input type="file" hidden accept="audio/*" onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ''; if (x) pick(x); }} /></label></div>)}
      {kind !== 'text' && <input style={f} placeholder="Légende (facultatif)" value={cap} onChange={(e) => setCap(e.target.value)} maxLength={140} aria-label="Légende" />}
      <input style={f} placeholder="Votre nom" value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={80} aria-label="Votre nom" />
      {moments.length > 0 && <label style={{ display: 'grid', gap: 6 }}>Moment concerné<select style={f} value={moment} onChange={(e) => setMoment(e.target.value)} aria-label="Moment concerné"><option value="">Un moment de la journée</option>{moments.map((m) => <option key={m.id} value={m.id} style={{ color: '#17151f' }}>{m.title}</option>)}</select></label>}
      <div className="grid sm:grid-cols-2 gap-3"><input style={f} placeholder="Personne concernée (facultatif)" value={person} onChange={(e) => setPerson(e.target.value)} maxLength={80} aria-label="Personne concernée" /><input style={f} placeholder="Lieu (facultatif)" value={place} onChange={(e) => setPlace(e.target.value)} maxLength={100} aria-label="Lieu" /></div>
      <label style={{ display: 'grid', gap: 6 }}>Qui pourra le voir ?<select style={f} value={vis} onChange={(e) => setVis(e.target.value)} aria-label="Visibilité"><option value="private" style={{ color: '#17151f' }}>Privé · les mariés seulement</option><option value="shared" style={{ color: '#17151f' }}>Partagé · affiché ici après validation des mariés</option><option value="family" style={{ color: '#17151f' }}>Familial · mémoire familiale des mariés</option></select></label>
      <label style={{ display: 'grid', gap: 6 }}>À découvrir…<select style={f} value={capsule} onChange={(e) => setCapsule(e.target.value)} aria-label="Quand découvrir cette contribution"><option value="" style={{ color: '#17151f' }}>{PRE[0][1]}</option>{PRE.slice(1).map(([k, l]) => <option key={k} value={k} style={{ color: '#17151f' }}>{l} (capsule scellée)</option>)}</select></label>
      {kind !== 'text' && <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: '.92rem', lineHeight: 1.4 }}><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: 4 }} />J’ai le droit de partager ce contenu et les personnes qui y figurent sont d’accord.</label>}
      {err && <div role="alert" style={{ color: '#fde68a' }}>{err}</div>}
      <button style={btn(true, false)} disabled={busy}>{busy ? 'Envoi…' : 'Envoyer aux mariés'}</button>
      <p style={{ fontSize: '.85rem', opacity: 0.75 }}>Votre nom et la date d’envoi sont conservés avec votre contribution. Rien n’est publié sans la validation des mariés.</p>
    </form>
  );
}
function RsvpForm({ code, pin }: { code: string; pin?: string }) {
  const [name, setName] = useState(''); const [att, setAtt] = useState<'yes' | 'no' | 'maybe' | ''>(''); const [guests, setGuests] = useState(1); const [diet, setDiet] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ok, setOk] = useState(false);
  const f: React.CSSProperties = { width: '100%', padding: '.9rem 1rem', borderRadius: 14, border: '1.5px solid rgba(23,21,31,.25)', background: '#fff', fontSize: '1.05rem', color: '#17151f', fontFamily: 'inherit' };
  const send = async (e: React.FormEvent) => { e.preventDefault(); setErr(''); if (!name.trim() || !att) { setErr('Indiquez votre nom et votre réponse.'); return; } setBusy(true); try { const r = await fetch('/api/minisite', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'rsvp', code, pin, name, attending: att, guests, diet, message: msg }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Envoi impossible'); setOk(true); } catch (er) { setErr((er as Error).message); } finally { setBusy(false); } };
  if (ok) return <div style={{ fontFamily: SERIF, fontSize: '1.8rem', lineHeight: 1.3 }}>Merci {name.split(' ')[0]} ! Votre réponse a bien été envoyée aux mariés.</div>;
  return (
    <form onSubmit={send} style={{ maxWidth: 560, display: 'grid', gap: 14 }}>
      <input style={f} placeholder="Votre nom" value={name} onChange={(e) => setName(e.target.value)} aria-label="Votre nom" maxLength={80} />
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Votre réponse">{([['yes', 'Avec joie'], ['maybe', 'Peut-être'], ['no', 'Je ne pourrai pas']] as const).map(([k, l]) => <button type="button" key={k} role="radio" aria-checked={att === k} onClick={() => setAtt(k)} style={{ ...btn(false, att === k), padding: '.8rem .4rem', fontSize: '.95rem' }}>{l}</button>)}</div>
      {att === 'yes' && <label style={{ display: 'flex', alignItems: 'center', gap: 12 }}>Nombre de personnes<select style={{ ...f, width: 90 }} value={guests} onChange={(e) => setGuests(+e.target.value)} aria-label="Nombre de personnes">{Array.from({ length: 8 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>}
      <input style={f} placeholder="Régime alimentaire, allergies (facultatif)" value={diet} onChange={(e) => setDiet(e.target.value)} aria-label="Régime alimentaire" maxLength={150} />
      <textarea style={f} rows={3} placeholder="Un mot pour les mariés (facultatif)" value={msg} onChange={(e) => setMsg(e.target.value)} aria-label="Message" maxLength={380} />
      {err && <div role="alert" style={{ color: '#b45309' }}>{err}</div>}
      <button style={btn(false, true)} disabled={busy}>{busy ? 'Envoi…' : 'Envoyer ma réponse'}</button>
      <p style={{ fontSize: '.85rem', opacity: 0.65 }}>Votre réponse n’est visible que par les mariés. Aucune autre donnée n’est collectée.</p>
    </form>
  );
}

export default function MiniSiteViewer({ code }: { code: string }) {
  const [snap, setSnap] = useState<SiteSnap | null>(null); const [shared, setShared] = useState<Shared[]>([]); const [err, setErr] = useState(''); const [needPin, setNeedPin] = useState(false); const [pin, setPin] = useState(() => sessionStorage.getItem(`site:${code}`) || ''); const [busy, setBusy] = useState(true);
  const load = (p: string) => { setBusy(true); setErr(''); fetch(`/api/minisite?code=${encodeURIComponent(code)}${p ? `&pin=${encodeURIComponent(p)}` : ''}`).then(async (r) => { const j = await r.json().catch(() => ({})); if (r.ok) { setSnap(j.snapshot); setShared(j.shared || []); setNeedPin(false); if (p) sessionStorage.setItem(`site:${code}`, p); document.title = `${j.snapshot.names[0]} & ${j.snapshot.names[1]} — Le Monde Aime`; } else if (j.needPin) { setNeedPin(true); setSnap(null); if (p) setErr(j.error || 'Code incorrect.'); } else setErr(j.error || 'Mini-site indisponible.'); }).catch(() => setErr('Connexion impossible.')).finally(() => setBusy(false)); };
  useEffect(() => { const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow'; document.head.appendChild(m); load(pin); return () => m.remove(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const wrap = (c: React.ReactNode) => <div style={{ minHeight: '100vh', background: 'linear-gradient(rgba(24,10,18,.6), rgba(24,10,18,.82)), url(/dream/floral.jpg) center/cover', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}><div style={{ maxWidth: 420 }}>{c}</div></div>;
  if (snap) return <SiteView snap={snap} rsvp={{ code, pin: pin || undefined }} shared={shared} />;
  if (busy) return wrap(<div style={{ letterSpacing: '.4em', textTransform: 'uppercase', fontSize: '.8rem' }}>Chargement…</div>);
  if (needPin) return wrap(<form onSubmit={(e) => { e.preventDefault(); load(pin); }} style={{ display: 'grid', gap: 14 }}><div style={{ fontFamily: SERIF, fontSize: '2.2rem', lineHeight: 1.1 }}>Un monde sur invitation</div><p style={{ opacity: 0.9 }}>Entrez le code d’accès reçu des mariés.</p><input value={pin} onChange={(e) => setPin(e.target.value)} aria-label="Code d’accès" autoFocus style={{ padding: '.9rem', borderRadius: 14, border: 0, textAlign: 'center', fontSize: '1.2rem', letterSpacing: '.2em' }} />{err && <div role="alert" style={{ color: '#fde68a' }}>{err}</div>}<button style={btn(true, true)}>Entrer</button></form>);
  return wrap(<div style={{ display: 'grid', gap: 12 }}><div style={{ fontFamily: SERIF, fontSize: '2.2rem', lineHeight: 1.1 }}>{err || 'Mini-site indisponible'}</div><a href="/" style={{ textDecoration: 'underline' }}>Découvrir LE MONDE AIME</a></div>);
}
