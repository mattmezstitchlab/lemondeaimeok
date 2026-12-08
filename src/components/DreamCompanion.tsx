import { useMemo, useState } from 'react';
import { ArrowRight, Check, MapPin, Music2, Play, Search, Sparkles, Users, X } from 'lucide-react';
import { useApp, wedDefaults } from '../lib/store';
import { useDream } from './DreamCommon';
import { geocodeAddress, type Addr } from '../lib/worldmap';
import { CATS } from '../lib/worldseed';
import { dayStart, fmtTime, zoned, parts } from '../lib/tz';
import { uid, type Person, type Track, type Venue } from '../lib/types';
import { detectSource } from '../lib/soundtrack';

type Step = 'date' | 'place' | 'music' | 'people' | 'journey';
const IDEAS = [
  { id: 'cer', title: 'Cérémonie', h: 15, m: 0, dur: 45, color: '#f9a8d4' }, { id: 'cok', title: 'Cocktail & vin d’honneur', h: 16, m: 0, dur: 90, color: '#fcd34d' },
  { id: 'din', title: 'Dîner', h: 19, m: 30, dur: 90, color: '#fdba74' }, { id: 'bal', title: 'Soirée dansante', h: 21, m: 30, dur: 150, color: '#c4b5fd' },
];

export default function Companion() {
  const A = useApp.getState; const { st, data, W, dream, loc } = useDream(); const osm = st.integrations?.osm !== false;
  const [val, setVal] = useState(''); const [val2, setVal2] = useState(''); const [res, setRes] = useState<Addr[] | null>(null); const [pick, setPick] = useState<Addr | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const [rel, setRel] = useState<'family1' | 'family2' | 'witness' | 'guest'>('family1'); const [sel, setSel] = useState<string[]>(IDEAS.map((i) => i.id)); const [dateV, setDateV] = useState('');
  const moms = useMemo(() => Object.values(data.moments).filter((m) => m.universe === 'wedding' && m.owner === 'me' && (m.ring || 'moments') === 'moments'), [data.moments]);
  const guests = useMemo(() => Object.values(data.people).filter((p) => p.universe === 'wedding' && ['guest', 'family', 'witness'].includes(p.kind || '')), [data.people]);
  if (!W || !dream) return null;
  const asked = dream.asked; const done = (k: Step, v: 'done' | 'skip' = 'done') => { A().updateDream({ asked: { ...A().settings.wedding?.dream?.asked, ...asked, [k]: v } }); setVal(''); setVal2(''); setRes(null); setPick(null); setErr(''); };
  const order: Step[] = [!dream.dateKnown && 'date', !W.venues.length && 'place', !W.music?.tracks.length && 'music', guests.length < 1 && 'people', 'journey'].filter(Boolean) as Step[];
  const step = order.find((k) => !asked[k]) as Step | undefined; const n1 = W.names[0], n2 = W.names[1];
  const firstName = (s: string) => s.trim().split(/\s+/)[0];

  const q: Record<Step, string> = { date: 'Quelle est la date de votre mariage ?', place: 'Où imaginez-vous votre mariage ?', music: 'Quelle musique représente votre histoire ?', people: 'Qui souhaitez-vous retrouver ce jour-là ?', journey: 'Voulez-vous découvrir votre future journée ?' };
  const search = async () => { if (val.trim().length < 3) return; setBusy(true); setErr(''); try { setRes(await geocodeAddress(val.trim())); } catch { setErr('Recherche d’adresse indisponible pour le moment.'); } finally { setBusy(false); } };
  const savePlace = (a?: Addr) => {
    const name = val.trim() || a?.name.split(',')[0] || ''; if (!name) { setErr('Indiquez un lieu.'); return; }
    if (a) { const v: Venue = { id: uid(), name, kind: 'Lieu de réception', cat: 'estate', lat: +a.lat.toFixed(6), lng: +a.lng.toFixed(6), address: a.name.split(',').slice(0, 4).join(',').trim(), capacity: 0, color: CATS.estate.color }; A().setSettings({ wedding: { ...W, venues: [...W.venues, v], dream: { ...dream, place: name, poster: { ...dream.poster, placeText: dream.poster.placeText || name }, asked: { ...asked, place: 'done' } } } }); }
    else A().updateDream({ place: name, poster: { ...dream.poster, placeText: dream.poster.placeText || name }, asked: { ...asked, place: 'done' } });
    A().toast(a ? `« ${name} » rejoint la carte de votre mariage.` : `« ${name} » enregistré dans votre mariage (sans position sur la carte).`); setVal(''); setVal2(''); setRes(null); setPick(null);
  };
  const saveMusic = () => {
    if (!val.trim()) { setErr('Donnez le titre d’un morceau.'); return; } const url = val2.trim(); if (url && !/^https:\/\//i.test(url)) { setErr('Collez un lien complet commençant par https://'); return; }
    const t: Track = { id: uid(), title: val.trim(), artist: '—', src: url ? detectSource(url) : 'none', url: url || undefined, by: 'couple', status: 'requested' };
    A().setSettings({ wedding: { ...W, music: { tracks: [...(W.music?.tracks || []), t], playlists: W.music?.playlists || [], lib: W.music?.lib || [] }, dream: { ...dream, asked: { ...asked, music: 'done' } } } }); A().toast(`« ${t.title} » rejoint SOUNDTRACK.`); setVal(''); setVal2(''); setErr('');
  };
  const savePeople = () => {
    const names = val.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean).slice(0, 40); if (!names.length) { setErr('Indiquez au moins un prénom.'); return; }
    const kind = rel === 'witness' ? 'witness' : rel === 'guest' ? 'guest' : 'family'; const group = rel === 'family1' ? 'fam-camille' : rel === 'family2' ? 'fam-gabriel' : 'amis'; const role = { family1: `Famille de ${n1}`, family2: `Famille de ${n2}`, witness: 'Témoin', guest: 'Invité·e' }[rel];
    const cols = ['#a5b4fc', '#fda4af', '#86efac', '#fcd34d', '#7dd3fc'];
    names.forEach((nm, i) => A().upsertPerson({ id: `wp_${uid().slice(0, 8)}`, name: nm, kind, group, role, color: cols[i % cols.length], rsvp: 'pending', universe: 'wedding', visible: true } as Person));
    A().updateDream({ asked: { ...asked, people: 'done' } }); A().toast(`${names.length} personne${names.length > 1 ? 's' : ''} rejoint${names.length > 1 ? 'nent' : ''} THE CASTING.`); setVal(''); setErr('');
  };
  const saveDate = () => {
    if (!dateV) { setErr('Choisissez une date.'); return; } const [y, m, d] = dateV.split('-').map(Number); const old = dayStart(W.date, st.tz); const nd = zoned(y, m, d, 14, 0, 0, st.tz); const delta = dayStart(nd, st.tz) - old;
    const shift = Object.values(data.moments).filter((x) => x.universe === 'wedding' && !x.isDemo);
    A().commit('Date du mariage', (dd) => ({ ...dd, moments: Object.fromEntries(Object.entries(dd.moments).map(([k, mm]) => [k, mm.universe === 'wedding' && !mm.isDemo ? { ...mm, start: mm.start + delta, end: mm.end + delta } : mm])) }));
    A().setSettings({ wedding: { ...W, date: nd, dream: { ...dream, dateKnown: true, poster: { ...dream.poster, dateText: undefined }, asked: { ...asked, date: 'done' } } } }); useApp.setState({ focus: nd, follow: false });
    A().toast(`Date enregistrée${shift.length ? ` : ${shift.length} moment${shift.length > 1 ? 's' : ''} déplacé${shift.length > 1 ? 's' : ''} avec elle` : ''}. Le compte à rebours suit.`); setDateV('');
  };
  const saveJourney = () => {
    const chosen = IDEAS.filter((i) => sel.includes(i.id)); if (!chosen.length) { setErr('Cochez au moins un moment, ou passez.'); return; }
    const p0 = parts(W.date, st.tz); const venue = W.venues[0]?.id;
    chosen.forEach((i) => A().createMoment({ ...wedDefaults(st), title: i.title, start: zoned(p0.y, p0.m, p0.d, i.h, i.m, 0, st.tz), end: zoned(p0.y, p0.m, p0.d, i.h, i.m + i.dur, 0, st.tz), venueId: venue, location: W.venues[0]?.name || '', attend: ['all'], color: i.color, important: i.id === 'cer' }, `Moment : ${i.title}`));
    A().updateDream({ asked: { ...asked, journey: 'done' } }); A().toast('Vos moments rejoignent le cadran, la journée, la bande-annonce et PREVIEW.'); setErr('');
  };
  const body = () => {
    if (step === 'date') return (<><input type="date" className="field text-[1.1rem]" value={dateV} onChange={(e) => setDateV(e.target.value)} aria-label="Date du mariage" style={{ colorScheme: 'light' }} />{dateV && <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>Nous mettrons à jour : le compte à rebours, le cadran{moms.length ? ` et ${moms.length} moment(s)` : ''}.</p>}<Actions ok="Valider la date" onOk={saveDate} onSkip={() => done('date', 'skip')} /></>);
    if (step === 'place') return (<><div className="flex gap-2"><input className="field text-[1.1rem]" placeholder="Un lieu, une ville, un domaine…" value={val} onChange={(e) => { setVal(e.target.value); setPick(null); }} onKeyDown={(e) => e.key === 'Enter' && osm && void search()} aria-label="Lieu du mariage" />{osm && <button className="btn-solid !px-4" disabled={busy} onClick={() => void search()} aria-label="Chercher"><Search size={17} /></button>}</div>
      {res && (res.length === 0 ? <p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>Aucun résultat : vous pouvez enregistrer le lieu sans position.</p> : <div className="space-y-1">{res.map((r, i) => <button key={i} className="w-full text-left text-[0.92rem] rounded-xl px-3 py-2" style={{ background: pick === r ? 'var(--fg)' : 'var(--glass-2)', color: pick === r ? 'var(--ink)' : 'var(--fg)' }} onClick={() => { setPick(r); if (!val.trim()) setVal(r.name.split(',')[0]); }}>{r.name}</button>)}</div>)}
      {pick && <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>Nous ajouterons « {val.trim() || pick.name.split(',')[0]} » à THE WORLD (avec sa position) pour votre mariage.</p>}
      {!osm && <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>La recherche d’adresse n’est pas activée (Réglages › Intégrations) : le lieu sera enregistré sans position.</p>}{err && <p className="text-[0.92rem]" style={{ color: '#b45309' }}>{err}</p>}
      <div className="flex flex-wrap gap-2"><button className="btn-solid" onClick={() => savePlace(pick || undefined)} disabled={!val.trim() && !pick}>{pick ? 'Ajouter ce lieu' : 'Enregistrer sans position'}</button><button className="btn-ghost" onClick={() => done('place', 'skip')}>Pas encore</button></div></>);
    if (step === 'music') return (<><input className="field text-[1.1rem]" placeholder="Titre du morceau" value={val} onChange={(e) => setVal(e.target.value)} aria-label="Titre du morceau" /><input className="field" placeholder="Lien YouTube, Spotify, Apple Music ou Deezer (facultatif)" value={val2} onChange={(e) => setVal2(e.target.value)} inputMode="url" aria-label="Lien" />{err && <p className="text-[0.92rem]" style={{ color: '#b45309' }}>{err}</p>}<p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>Le morceau est ajouté comme « demande des mariés » dans SOUNDTRACK ; aucune plateforme n’est connectée.</p><Actions ok="Ajouter à ma bande originale" onOk={saveMusic} onSkip={() => done('music', 'skip')} /></>);
    if (step === 'people') return (<><textarea className="field text-[1.05rem]" rows={3} placeholder="Des prénoms, séparés par des virgules ou des retours à la ligne" value={val} onChange={(e) => setVal(e.target.value)} aria-label="Prénoms" /><div className="flex flex-wrap gap-1.5">{([['family1', `Famille de ${firstName(n1)}`], ['family2', `Famille de ${firstName(n2)}`], ['witness', 'Témoins'], ['guest', 'Amis']] as const).map(([k, l]) => <button key={k} className={`chip ${rel === k ? 'chip-on' : ''}`} onClick={() => setRel(k)} aria-pressed={rel === k}>{l}</button>)}</div>{err && <p className="text-[0.92rem]" style={{ color: '#b45309' }}>{err}</p>}<p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>Ils rejoignent THE CASTING avec la réponse « en attente » : vous pourrez ajouter leur portrait ensuite.</p><Actions ok="Ajouter au casting" onOk={savePeople} onSkip={() => done('people', 'skip')} /></>);
    return moms.length ? (<><p className="text-[1.05rem] leading-snug">Votre journée compte {moms.length} moment{moms.length > 1 ? 's' : ''} : vous pouvez la parcourir sur le cadran, du lever du soleil à la nuit.</p><div className="flex flex-wrap gap-2"><button className="btn-solid" onClick={() => { done('journey'); A().setPanel(null); useApp.setState({ focus: W.date, follow: false, zoomTarget: 3 }); }}><Play size={15} className="inline mr-1.5 -mt-0.5" />Découvrir ma journée</button><button className="btn-ghost" onClick={() => done('journey', 'skip')}>Plus tard</button></div></>) : (<>
      <p className="text-[1rem] leading-snug">Votre programme est encore vierge. Voici une trame classique à adapter : ce sont des idées, pas votre histoire. Cochez ce que vous voulez poser.</p>
      <div className="space-y-1.5">{IDEAS.map((i) => { const on = sel.includes(i.id); return <button key={i.id} onClick={() => setSel(on ? sel.filter((x) => x !== i.id) : [...sel, i.id])} aria-pressed={on} className="w-full flex items-center gap-3 rounded-2xl px-3.5 py-3 text-left" style={{ background: on ? 'var(--fg)' : 'var(--glass-2)', color: on ? 'var(--ink)' : 'var(--fg)' }}><span className="serif text-[1.4rem] tabular-nums w-16 shrink-0">{fmtTime(zoned(2000, 1, 1, i.h, i.m, 0, 'UTC'), 'UTC')}</span><span className="flex-1">{i.title}</span>{on && <Check size={17} />}</button>; })}</div>{err && <p className="text-[0.92rem]" style={{ color: '#b45309' }}>{err}</p>}<Actions ok="Poser ces moments" onOk={saveJourney} onSkip={() => done('journey', 'skip')} skip="Je préfère les créer moi-même" /></>);
  };
  return (
    <div className="space-y-5" aria-label="Assistant créatif">
      <div className="flex items-center gap-2.5"><Sparkles size={20} style={{ color: 'var(--glow)' }} /><span className="text-[0.85rem] tracking-[.2em] uppercase font-semibold">Assistant créatif</span><span className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>· {Object.keys(asked).length}/{5} questions</span></div>
      {step ? <>
        <h3 className="serif leading-tight" style={{ fontSize: 'clamp(1.7rem, 4.6vw, 2.6rem)' }}>{q[step]}</h3>
        <div className="space-y-3 max-w-2xl">{body()}</div>
        <p className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>Rien n’est écrit sans votre validation. L’assistant propose des idées mais n’invente jamais votre histoire.</p>
      </> : <div className="space-y-3"><h3 className="serif leading-tight" style={{ fontSize: 'clamp(1.7rem, 4.6vw, 2.6rem)' }}>Votre monde prend forme.</h3><p className="text-[1.05rem] max-w-xl" style={{ color: 'var(--dim)' }}>Chaque information ajoutée enrichit les données communes du mariage : programme, cadran, personnes et lieux.</p><button className="btn-ghost" onClick={() => A().updateDream({ asked: {} })}>Revoir les questions</button></div>}
      <span className="hidden">{loc.name}</span>
    </div>
  );
}
function Actions({ ok, onOk, onSkip, skip = 'Passer' }: { ok: string; onOk: () => void; onSkip: () => void; skip?: string }) {
  return <div className="flex flex-wrap gap-2"><button className="btn-solid inline-flex items-center gap-2" onClick={onOk}>{ok}<ArrowRight size={15} /></button><button className="btn-ghost" onClick={onSkip}>{skip}</button></div>;
}
export { MapPin, Music2, Users, X };
