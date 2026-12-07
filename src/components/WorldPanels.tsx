import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Camera, Car, Check, Clock, ExternalLink, LocateFixed, MapPin, Navigation, Plus, Radar as RadarIcon, Route as RouteIcon, Search, Send, ShieldCheck, Sparkles, Trash2, Users, X } from 'lucide-react';
import { useApp, wedDefaults } from '../lib/store';
import { Avatar, SimBadge } from './Wedding';
import { CAT_IDS, CATS } from '../lib/worldseed';
import { CAT_ICON } from './WorldMap';
import { PlanPanel } from './WorldPlan';
import { POS_COLOR, POS_LABEL, ago, counts, departures, incompatibilities, legEnds, mapPeople, momentsAt, modeOf, nextFor, personPos, ridersOf, worldAnswer, type AskCtx, type PosState, type Shared, type WFocus } from '../lib/world';
import { MODES, bearing, cachedRoute, cardinal, distM, externalRoute, fmtDist, geocodeAddress, modeLabel, osmLink, routeBetween, type Addr, type Route } from '../lib/worldmap';
import { answer, personaOf, ROLES, sceneAt, type Persona, type PData, type Role, type View } from '../lib/preview';
import { dur, fmtShort, fmtTime, fromInput, toInput } from '../lib/tz';
import { uid, type Data, type Moment, type Person, type Settings, type TransportMode, type Venue, type VenueCat, type WeddingCfg } from '../lib/types';
import { uploadFile } from '../lib/upload';
import supabase from '../lib/supabase';

export interface Me { lat: number; lng: number; acc: number | null; at: number }
export type Drawer = null | 'places' | 'people' | 'trips' | 'radar' | 'plans' | 'rides' | 'assistant' | 'position';
export interface WC {
  st: Settings; data: Data; P: PData; W?: WeddingCfg; wed: boolean; persona: Persona; view: View; role: Role; setRole: (r: Role) => void; subj: string | null; setSubj: (s: string | null) => void;
  t: number; sim: boolean; now: number; wctx: AskCtx; me: Me | null; locate: () => void; locBusy: boolean; locErr: string; routing: boolean; osm: boolean; online: boolean; rv: number; bumpRoutes: () => void;
  places: Venue[]; setPlaces: (v: Venue[]) => void; selVenue: string | null; selPerson: string | null; selLeg: string | null; sel: (p: { venue?: string | null; person?: string | null; leg?: string | null }) => void;
  flyVenue: (id: string) => void; flyPoint: (lat: number, lng: number, z?: number) => void; jump: (t: number) => void; close: () => void; open: (d: Drawer) => void; applyFocus: (f: WFocus) => void;
  startPick: (cb: (lat: number, lng: number) => void) => void; allMoments: Moment[]; shared: Shared[]; spaces: { code: string; name: string }[]; setExtra: (r: { pts: [number, number][]; label: string } | null) => void; planFocus?: { planId?: string; zoneId?: string };
}
const Pill = ({ c, children }: { c: string; children: React.ReactNode }) => <span className="inline-flex items-center gap-1.5 text-[0.82rem] font-medium rounded-full px-2.5 py-0.5" style={{ background: `color-mix(in srgb, ${c} 18%, transparent)`, color: c }}><span className="w-1.5 h-1.5 rounded-full" style={{ background: c }} />{children}</span>;
const Note = ({ children }: { children: React.ReactNode }) => <p className="text-[0.86rem]" style={{ color: 'var(--dim)' }}>{children}</p>;
const Lbl = ({ children }: { children: React.ReactNode }) => <span className="lbl">{children}</span>;
const first = (n: string) => n.split(' ')[0];

/* ================================================================ LIEUX */
function VenueDetail({ c, v }: { c: WC; v: Venue }) {
  const A = useApp.getState; const [busy, setBusy] = useState(false); const ph = useRef<HTMLInputElement>(null); const [q, setQ] = useState(''); const [res, setRes] = useState<Addr[] | null>(null); const [sb, setSb] = useState(false); const [rt, setRt] = useState<Route | null | 'none'>(null); const [rb, setRb] = useState(false);
  const upd = (patch: Partial<Venue>) => c.setPlaces(c.places.map((x) => (x.id === v.id ? { ...x, ...patch } : x)));
  const moms = useMemo(() => momentsAt(v.id, c.allMoments), [c.allMoments, v.id]); const T = (x: number) => fmtTime(x, c.st.tz, c.st.hour12);
  const upPhoto = async (f: File) => { setBusy(true); try { const r = await uploadFile(f, A().workspace); upd({ photo: r.url }); } catch (e) { A().toast((e as Error).message, { essential: true }); } finally { setBusy(false); } };
  const search = async () => { if (q.trim().length < 3) return; setSb(true); try { setRes(await geocodeAddress(q.trim())); } catch { A().toast('Recherche d’adresse indisponible pour le moment.', { essential: true }); } finally { setSb(false); } };
  const mode: TransportMode = c.me && distM(c.me, v) < 1800 ? 'walk' : 'car';
  const calc = async () => { if (!c.me) return; setRb(true); try { const r = await routeBetween(c.me, v, mode); setRt(r || 'none'); c.setExtra(r ? { pts: r.pts, label: `${modeLabel(mode)} · ${r.min} min` } : null); c.bumpRoutes(); } catch { A().toast('Service d’itinéraires indisponible.', { essential: true }); } finally { setRb(false); } };
  const next = moms.find((m) => m.start > c.t && (m.ring || 'moments') !== 'travel') || moms.find((m) => m.end > c.t);
  return (
    <div className="space-y-4">
      {v.photo ? <div className="relative"><img src={v.photo} alt={v.name} className="w-full h-44 object-cover rounded-2xl" /><button className="absolute top-2 right-2 w-9 h-9 rounded-full bg-black/60 flex items-center justify-center" aria-label="Retirer la photo" onClick={() => upd({ photo: undefined })}><X size={16} /></button></div> : null}
      <div className="flex items-start gap-3"><span className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: v.color, color: '#111' }}>{(() => { const I = CAT_ICON[v.cat || 'other']; return <I size={24} />; })()}</span>
        <div className="min-w-0 flex-1"><div className="kicker">{CATS[v.cat || 'other'].fr}</div><h3 className="serif text-[1.45rem] leading-tight">{v.name}</h3><div className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>{v.address || 'Adresse non renseignée'}</div></div></div>
      {next && <div className="card !p-3.5"><div className="lbl !mb-0.5">Prochain moment ici</div><div className="text-[1.02rem] font-semibold leading-snug">{next.title}</div><div className="text-[0.9rem] tabular-nums" style={{ color: 'var(--dim)' }}>{fmtShort(next.start, c.st.tz)} · {T(next.start)}–{T(next.end)}</div></div>}
      <div className="flex flex-wrap gap-2">
        <button className="btn-solid" onClick={() => c.flyVenue(v.id)}><MapPin size={15} className="inline mr-1.5 -mt-0.5" />Voir sur la carte</button>
        <a className="btn-ghost inline-flex items-center gap-1.5" href={externalRoute(c.me, v, mode)} target="_blank" rel="noreferrer"><Navigation size={15} />Itinéraire<ExternalLink size={12} /></a>
        <a className="btn-ghost inline-flex items-center gap-1.5" href={osmLink(v)} target="_blank" rel="noreferrer">OpenStreetMap<ExternalLink size={12} /></a>
      </div>
      {c.me ? (c.routing ? <div className="card !p-3.5 space-y-2"><div className="flex items-center gap-2"><div className="lbl !mb-0 flex-1">Depuis votre position</div><button className="btn-ghost !py-1.5" disabled={rb} onClick={() => void calc()}>{rb ? 'Calcul…' : 'Calculer l’itinéraire'}</button></div><div className="text-[0.95rem]">{fmtDist(distM(c.me, v))} à vol d’oiseau · direction {cardinal(bearing(c.me, v))}{rt && rt !== 'none' ? <> · <b>{modeLabel(mode)} : {rt.min} min, {rt.km.toFixed(1).replace('.', ',')} km</b></> : ''}</div>{rt === 'none' && <Note>Aucun itinéraire trouvé pour ce mode.</Note>}{rt && rt !== 'none' && <Note>Calculé par {rt.service}.</Note>}</div>
        : <Note>Distance à vol d’oiseau : {fmtDist(distM(c.me, v))}. Durées et itinéraires : activez le service dans Réglages › Intégrations.</Note>) : <Note>Votre position n’est pas connue : touchez « Ma position » sur la carte pour obtenir une distance réelle.</Note>}
      <div className="card !p-4 space-y-3">
        <div className="lbl">Informations</div>
        <div className="grid grid-cols-1 gap-3">
          <label className="block"><Lbl>Nom</Lbl><input className="field" defaultValue={v.name} key={v.id + v.name} onBlur={(e) => e.target.value.trim() && e.target.value !== v.name && upd({ name: e.target.value.trim() })} /></label>
          <label className="block"><Lbl>Catégorie</Lbl><select className="field" value={v.cat || 'other'} onChange={(e) => upd({ cat: e.target.value as VenueCat, color: CATS[e.target.value as VenueCat].color })}>{CAT_IDS.map((k) => <option key={k} value={k}>{CATS[k].fr}</option>)}</select></label>
          <label className="block"><Lbl>Adresse</Lbl><input className="field" defaultValue={v.address} key={v.id + v.address} onBlur={(e) => e.target.value !== v.address && upd({ address: e.target.value })} /></label>
          {c.osm && <div className="space-y-2"><div className="flex gap-2"><input className="field" placeholder="Rechercher cette adresse sur OpenStreetMap…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void search()} /><button className="btn-solid !px-3.5" disabled={sb} onClick={() => void search()} aria-label="Rechercher"><Search size={16} /></button></div>{res && (res.length === 0 ? <Note>Aucun résultat.</Note> : <div className="space-y-1">{res.map((r, i) => <button key={i} className="w-full text-left text-[0.88rem] rounded-xl px-3 py-2 hover:bg-white/10" onClick={() => { upd({ lat: +r.lat.toFixed(6), lng: +r.lng.toFixed(6), address: r.name.split(',').slice(0, 4).join(',').trim() }); setRes(null); setQ(''); c.flyPoint(r.lat, r.lng, 16.5); }}>{r.name}</button>)}</div>)}</div>}
          <div className="grid grid-cols-2 gap-2"><label className="block"><Lbl>Latitude</Lbl><input className="field tabular-nums" inputMode="decimal" defaultValue={v.lat} key={v.id + v.lat} onBlur={(e) => { const n = parseFloat(e.target.value.replace(',', '.')); if (Number.isFinite(n) && Math.abs(n) <= 90) upd({ lat: n }); }} /></label><label className="block"><Lbl>Longitude</Lbl><input className="field tabular-nums" inputMode="decimal" defaultValue={v.lng} key={v.id + v.lng} onBlur={(e) => { const n = parseFloat(e.target.value.replace(',', '.')); if (Number.isFinite(n) && Math.abs(n) <= 180) upd({ lng: n }); }} /></label></div>
          <button className="btn-ghost" onClick={() => c.startPick((la, ln) => { upd({ lat: +la.toFixed(6), lng: +ln.toFixed(6) }); A().toast('Position du lieu mise à jour.'); })}><MapPin size={15} className="inline mr-1.5 -mt-0.5" />Placer sur la carte</button>
          <label className="block"><Lbl>Horaires</Lbl><input className="field" defaultValue={v.hours || ''} key={v.id + (v.hours || '')} placeholder="Ex. : 08:00 – 02:30" onBlur={(e) => e.target.value !== (v.hours || '') && upd({ hours: e.target.value })} /></label>
          <label className="block"><Lbl>Informations pratiques</Lbl><textarea className="field" rows={3} defaultValue={v.info || ''} key={v.id + (v.info || '')} placeholder="Accès, code, stationnement, contact sur place…" onBlur={(e) => e.target.value !== (v.info || '') && upd({ info: e.target.value })} /></label>
          {c.wed && <label className="block"><Lbl>Capacité</Lbl><input className="field" inputMode="numeric" defaultValue={v.capacity || ''} key={v.id + v.capacity} onBlur={(e) => { const n = parseInt(e.target.value, 10); upd({ capacity: Number.isFinite(n) && n >= 0 ? n : 0 }); }} /></label>}
          <button className="btn-ghost" disabled={busy} onClick={() => ph.current?.click()}><Camera size={15} className="inline mr-1.5 -mt-0.5" />{busy ? 'Envoi…' : v.photo ? 'Remplacer la photographie' : 'Ajouter une photographie (facultatif)'}</button>
          <input ref={ph} type="file" hidden accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upPhoto(f); }} />
        </div>
      </div>
      {c.wed && <button className="btn-ghost w-full" onClick={() => { c.applyFocus({ view: 'plans', venueId: v.id, planId: v.planId }); }}>{v.planId ? 'Ouvrir le plan intérieur' : 'Créer un plan intérieur'}</button>}
      <div className="card !p-4 space-y-1.5"><div className="lbl">Moments associés ({moms.length})</div>{moms.length === 0 && <Note>Aucun moment n’est lié à ce lieu. Associez-le depuis la fiche d’un moment.</Note>}
        {moms.slice(0, 14).map((m) => <button key={m.id} onClick={() => c.jump(m.start)} className="w-full flex gap-3 text-left text-[0.95rem] hover:underline underline-offset-4"><span className="tabular-nums w-[7.4rem] shrink-0" style={{ color: 'var(--dim)' }}>{fmtShort(m.start, c.st.tz)} {T(m.start)}</span><span className="truncate flex-1">{m.title}{m.toVenue === v.id ? ' (arrivée)' : m.fromVenue === v.id ? ' (départ)' : ''}</span></button>)}</div>
      <button className="btn-ghost w-full" style={{ color: '#f9a8d4' }} onClick={() => { c.setPlaces(c.places.filter((x) => x.id !== v.id)); c.sel({ venue: null }); A().toast(`« ${v.name} » supprimé de la liste des lieux.`); }}><Trash2 size={15} className="inline mr-1.5 -mt-0.5" />Supprimer ce lieu</button>
    </div>
  );
}
function AddVenue({ c, done }: { c: WC; done: () => void }) {
  const [name, setName] = useState(''); const [cat, setCat] = useState<VenueCat>('meeting'); const [addr, setAddr] = useState(''); const [pt, setPt] = useState<{ lat: number; lng: number } | null>(null); const [res, setRes] = useState<Addr[] | null>(null); const [busy, setBusy] = useState(false);
  const search = async () => { if (addr.trim().length < 3) return; setBusy(true); try { setRes(await geocodeAddress(addr.trim())); } catch { useApp.getState().toast('Recherche d’adresse indisponible.', { essential: true }); } finally { setBusy(false); } };
  const save = () => { if (!name.trim()) { useApp.getState().toast('Donnez un nom au lieu.', { essential: true }); return; } if (!pt) { useApp.getState().toast('Indiquez sa position : recherche d’adresse ou clic sur la carte.', { essential: true }); return; } const v: Venue = { id: uid(), name: name.trim(), kind: CATS[cat].fr, cat, lat: +pt.lat.toFixed(6), lng: +pt.lng.toFixed(6), address: addr.trim(), capacity: 0, color: CATS[cat].color }; c.setPlaces([...c.places, v]); c.sel({ venue: v.id }); c.flyVenue(v.id); done(); };
  return (
    <div className="space-y-3">
      <input className="field" placeholder="Nom du lieu" value={name} onChange={(e) => setName(e.target.value)} />
      <select className="field" value={cat} onChange={(e) => setCat(e.target.value as VenueCat)} aria-label="Catégorie">{CAT_IDS.map((k) => <option key={k} value={k}>{CATS[k].fr}</option>)}</select>
      <input className="field" placeholder="Adresse" value={addr} onChange={(e) => setAddr(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && c.osm && void search()} />
      {c.osm ? <button className="btn-ghost w-full" disabled={busy} onClick={() => void search()}><Search size={15} className="inline mr-1.5 -mt-0.5" />{busy ? 'Recherche…' : 'Trouver l’adresse sur OpenStreetMap'}</button> : <Note>La recherche d’adresse n’est pas activée (Réglages › Intégrations). Placez le lieu sur la carte.</Note>}
      {res && (res.length === 0 ? <Note>Aucun résultat.</Note> : res.map((r, i) => <button key={i} className="w-full text-left text-[0.88rem] rounded-xl px-3 py-2 hover:bg-white/10" onClick={() => { setPt({ lat: r.lat, lng: r.lng }); setAddr(r.name.split(',').slice(0, 4).join(',').trim()); setRes(null); c.flyPoint(r.lat, r.lng, 16.5); }}>{r.name}</button>))}
      <button className="btn-ghost w-full" onClick={() => c.startPick((la, ln) => { setPt({ lat: la, lng: ln }); useApp.getState().toast('Position choisie.'); })}><MapPin size={15} className="inline mr-1.5 -mt-0.5" />Placer sur la carte</button>
      <p className="text-[0.9rem]" style={{ color: pt ? '#86efac' : 'var(--dim)' }}>{pt ? `Position : ${pt.lat.toFixed(5)}, ${pt.lng.toFixed(5)}` : 'Position non définie.'}</p>
      <button className="btn-solid w-full !py-3.5" onClick={save}>Ajouter le lieu</button>
    </div>
  );
}
export function PlacesPanel({ c }: { c: WC }) {
  const [mode, setMode] = useState<'list' | 'add'>('list'); const [q, setQ] = useState(''); const [cat, setCat] = useState<VenueCat | ''>('');
  const v = c.places.find((x) => x.id === c.selVenue);
  const cats = [...new Set(c.places.map((x) => x.cat || 'other'))] as VenueCat[];
  const list = c.places.filter((x) => (!cat || (x.cat || 'other') === cat) && (!q || `${x.name} ${x.address} ${x.kind}`.toLowerCase().includes(q.toLowerCase())));
  if (mode === 'add') return <div className="space-y-3"><button className="chip" onClick={() => setMode('list')}>← Retour aux lieux</button><AddVenue c={c} done={() => setMode('list')} /></div>;
  if (v) return <div className="space-y-3"><button className="chip" onClick={() => c.sel({ venue: null })}>← Tous les lieux</button><VenueDetail c={c} v={v} /></div>;
  return (
    <div className="space-y-3">
      <div className="flex gap-2"><div className="relative flex-1"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--dim)' }} /><input className="field !pl-10" placeholder="Rechercher un lieu…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un lieu" /></div><button className="btn-solid !px-4" onClick={() => setMode('add')}><Plus size={16} className="inline mr-1 -mt-0.5" />Lieu</button></div>
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1"><button className={`chip shrink-0 ${!cat ? 'chip-on' : ''}`} onClick={() => setCat('')}>Tous · {c.places.length}</button>{cats.map((k) => <button key={k} className={`chip shrink-0 ${cat === k ? 'chip-on' : ''}`} onClick={() => setCat(cat === k ? '' : k)}>{CATS[k].fr}</button>)}</div>
      {c.places.length === 0 && <div className="card text-center space-y-2"><MapPin size={28} className="mx-auto" style={{ color: 'var(--glow)' }} /><p>Aucun lieu enregistré. Ajoutez vos adresses : elles seront consultables hors connexion.</p></div>}
      <div className="space-y-1.5">{list.map((x) => { const I = CAT_ICON[x.cat || 'other']; const n = momentsAt(x.id, c.allMoments).length;
        return <button key={x.id} onClick={() => { c.sel({ venue: x.id }); c.flyVenue(x.id); }} className="w-full card card-hover !p-3 flex items-center gap-3 text-left"><span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: x.color, color: '#111' }}><I size={20} /></span><div className="min-w-0 flex-1"><div className="text-[1rem] font-semibold truncate">{x.name}</div><div className="text-[0.84rem] truncate" style={{ color: 'var(--dim)' }}>{CATS[x.cat || 'other'].fr} · {x.address || 'adresse non renseignée'}</div></div>{n > 0 && <span className="badge shrink-0">{n} moment{n > 1 ? 's' : ''}</span>}</button>; })}</div>
      <Note>Adresses, horaires et informations pratiques sont enregistrés sur l’appareil : ils restent consultables hors connexion.</Note>
    </div>
  );
}

/* ================================================================ PERSONNES */
function Fiche({ c, p }: { c: WC; p: Person }) {
  const A = useApp.getState; const pp = personPos(c.wctx, p); const nx = nextFor(c.P, c.view, c.t, p); const nv = c.P.venues.find((v) => v.id === nx?.venueId); const T = (x: number) => fmtTime(x, c.st.tz, c.st.hour12);
  const ck = c.W?.live?.checkins?.[p.id]; const org = c.persona.role === 'couple' || c.persona.role === 'coordinator'; const self = c.persona.subject?.id === p.id;
  const R: Record<string, { l: string; col: string }> = { accepted: { l: 'Participation confirmée', col: '#86efac' }, pending: { l: 'Réponse en attente', col: '#fcd34d' }, declined: { l: 'Ne participe pas', col: '#fda4af' } };
  const toggleCk = () => A().setLive((l) => { const m = { ...l.checkins }; if (ck) delete m[p.id]; else m[p.id] = c.t; return { ...l, checkins: m }; });
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4"><div className="rounded-full p-1" style={{ background: `conic-gradient(${POS_COLOR[pp.state]}, #7c5cff, ${POS_COLOR[pp.state]})` }}><Avatar p={p} size={84} ring="transparent" /></div><div className="min-w-0"><h3 className="serif text-[1.5rem] leading-tight">{p.name}</h3><div className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>{p.kind === 'provider' ? `${p.trade || ''} · ${p.company || ''}` : p.role}</div>{p.rsvp && p.kind !== 'provider' && <div className="mt-1.5"><Pill c={R[p.rsvp].col}>{R[p.rsvp].l}</Pill></div>}</div></div>
      <div className="card !p-4 space-y-2"><div className="lbl">Position</div><Pill c={POS_COLOR[pp.state]}>{POS_LABEL[pp.state]}</Pill><p className="text-[0.95rem] leading-snug">{pp.note}</p>
        {pp.state === 'real' || pp.state === 'old' ? <Note>Visible parce que cette personne a choisi de partager sa position avec l’espace « {pp.shared?.spaceName} ». Elle peut l’arrêter à tout moment.</Note> : pp.state === 'planned' ? <Note>Position déduite du programme : elle n’indique pas où se trouve réellement la personne.</Note> : null}</div>
      <div className="card !p-4 space-y-1.5"><div className="lbl">Prochain rendez-vous</div>{nx ? <><div className="text-[1.02rem] font-semibold leading-snug">{nx.title}</div><div className="text-[0.9rem] tabular-nums" style={{ color: 'var(--dim)' }}>{T(nx.start)}–{T(nx.end)}{nv ? ` · ${nv.name}` : ''}</div><button className="btn-ghost !py-1.5 mt-1" onClick={() => c.jump(nx.start)}>Aller à cette heure</button></> : <Note>Aucun rendez-vous à venir dans cette perspective.</Note>}</div>
      {p.group && c.W && <Note>Groupe : {c.W.groups.find((g) => g.id === p.group)?.name}{p.table && (org || self) ? ` · table ${p.table}` : ''}.</Note>}
      <div className="flex flex-wrap gap-2">
        {pp.lat != null && <button className="btn-solid" onClick={() => c.flyPoint(pp.lat as number, pp.lng as number, 16.5)}><MapPin size={15} className="inline mr-1.5 -mt-0.5" />Voir sur la carte</button>}
        {org && p.kind !== 'couple' && <button className="btn-ghost" onClick={toggleCk}>{ck ? 'Annuler l’arrivée' : 'Confirmer l’arrivée (à la main)'}</button>}
        <button className="btn-ghost" onClick={() => { c.close(); A().openProfile(p.id); }}>Profil complet</button>
      </div>
      <Note>Coordonnées (téléphone, e-mail) : jamais affichées ici. Fiche limitée aux informations autorisées dans la perspective « {c.persona.label} ».</Note>
    </div>
  );
}
export function PeoplePanel({ c }: { c: WC }) {
  const [q, setQ] = useState(''); const [f, setF] = useState<PosState | ''>(''); const [more, setMore] = useState(60);
  const cnt = useMemo(() => counts(c.wctx), [c.wctx.t, c.wctx.shared, c.wctx.checkins, c.P.people, c.view, c.rv]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = useMemo(() => { const order: Record<PosState, number> = { real: 0, old: 1, confirmed: 2, planned: 3, unknown: 4 }; const kind: Record<string, number> = { couple: 0, witness: 1, family: 2, provider: 3, guest: 4 };
    return c.P.people.map((p) => personPos(c.wctx, p)).filter((r) => (!f || r.state === f) && (!q || r.name.toLowerCase().includes(q.toLowerCase()) || (r.person?.company || '').toLowerCase().includes(q.toLowerCase()))).sort((a, b) => order[a.state] - order[b.state] || (kind[a.person?.kind || 'guest'] - kind[b.person?.kind || 'guest']) || a.name.localeCompare(b.name, 'fr')); }, [c.wctx, c.P.people, f, q, c.rv]); // eslint-disable-line react-hooks/exhaustive-deps
  const p = c.P.people.find((x) => x.id === c.selPerson);
  const sh = c.shared.filter((s) => !c.P.people.some((x) => x.id === s.castId));
  if (p) return <div className="space-y-3"><button className="chip" onClick={() => c.sel({ person: null })}>← Toutes les personnes</button><Fiche c={c} p={p} /></div>;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">{(['real', 'old', 'confirmed', 'planned', 'unknown'] as PosState[]).map((k) => <button key={k} onClick={() => setF(f === k ? '' : k)} aria-pressed={f === k} className={`chip inline-flex items-center gap-1.5 ${f === k ? 'chip-on' : ''}`}><i className="w-2.5 h-2.5 rounded-full" style={{ background: POS_COLOR[k] }} />{POS_LABEL[k].replace('Position réelle partagée', 'Réelle').replace('Position ancienne', 'Ancienne').replace('Arrivée confirmée à la main', 'Confirmée').replace('Position inconnue', 'Inconnue').replace('Lieu prévu', 'Prévue')} · {cnt[k]}</button>)}</div>
      <div className="relative"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--dim)' }} /><input className="field !pl-10" placeholder="Rechercher une personne…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher une personne" /></div>
      <div className="rounded-2xl px-3.5 py-2.5 text-[0.88rem] leading-snug flex gap-2.5" style={{ background: 'var(--glass-2)' }}><ShieldCheck size={17} className="shrink-0 mt-0.5" style={{ color: '#86efac' }} /><span>La position <b>réelle</b> n’apparaît que si la personne la partage volontairement. Un <b>lieu prévu</b> vient du programme, jamais d’un GPS.</span></div>
      {sh.length > 0 && <div className="space-y-1.5"><Lbl>Membres qui partagent leur position</Lbl>{sh.map((s) => <div key={s.key} className="card !p-3 flex items-center gap-3"><span className="w-10 h-10 rounded-full flex items-center justify-center font-semibold" style={{ background: s.color, color: '#111' }}>{s.name[0]}</span><div className="flex-1 min-w-0"><div className="font-semibold truncate">{s.self ? `${s.name} (vous)` : s.name}</div><div className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>{s.spaceName} · {ago(c.now - s.at)}</div></div><button className="btn-ghost !py-1.5" onClick={() => c.flyPoint(s.lat, s.lng, 16.5)}>Voir</button></div>)}</div>}
      <div className="space-y-1.5">{rows.slice(0, more).map((r) => <button key={r.id} onClick={() => { c.sel({ person: r.id }); if (r.lat != null) c.flyPoint(r.lat, r.lng as number, 16); }} className="w-full card card-hover !p-2.5 flex items-center gap-3 text-left"><Avatar p={r} size={44} ring={POS_COLOR[r.state]} /><div className="min-w-0 flex-1"><div className="text-[0.98rem] font-semibold truncate">{r.name}</div><div className="text-[0.82rem] truncate" style={{ color: 'var(--dim)' }}>{r.person?.kind === 'provider' ? r.person.trade : r.person?.role}</div></div><span className="text-[0.76rem] font-medium shrink-0 text-right max-w-[7rem] leading-tight" style={{ color: POS_COLOR[r.state] }}>{POS_LABEL[r.state].replace('Position réelle partagée', 'Réelle').replace('Arrivée confirmée à la main', 'Arrivée confirmée')}</span></button>)}</div>
      {rows.length > more && <button className="btn-ghost w-full" onClick={() => setMore(more + 60)}>Voir plus ({rows.length - more})</button>}
      {rows.length === 0 && <Note>Aucune personne pour ces filtres.</Note>}
    </div>
  );
}

/* ================================================================ TRAJETS */
export function TripsPanel({ c }: { c: WC }) {
  const A = useApp.getState; const T = (x: number) => fmtTime(x, c.st.tz, c.st.hour12); const V = c.P.venues;
  const deps = useMemo(() => departures(c.P, c.view, 'car', c.persona.role), [c.P, c.view, c.persona.role, c.rv]); // eslint-disable-line react-hooks/exhaustive-deps
  const iss = useMemo(() => incompatibilities(c.P, c.view, Object.values(c.data.links)), [c.P, c.view, c.data.links, c.rv]); // eslint-disable-line react-hooks/exhaustive-deps
  const legs = c.view.visible.filter((m) => m.ring === 'travel').sort((a, b) => a.start - b.start);
  const [busy, setBusy] = useState<string | null>(null); const [form, setForm] = useState(false); const [nf, setNf] = useState({ from: V[0]?.id || '', to: V[1]?.id || '', mode: 'car' as TransportMode, start: toInput(c.t, c.st.tz), min: '30' });
  const calc = async (m: Moment) => { const { a, b } = legEnds(m, V); if (!a || !b) return; setBusy(m.id); try { const r = await routeBetween(a, b, modeOf(m)); c.bumpRoutes(); if (!r) A().toast('Aucun itinéraire pour ce mode de transport.', { essential: true }); } catch { A().toast('Service d’itinéraires indisponible.', { essential: true }); } finally { setBusy(null); } };
  const setMode = (m: Moment, mode: TransportMode) => A().updateMoment(m.id, { mode }, `Transport : ${modeLabel(mode)}`);
  const apply = (m: Moment, min: number) => A().requestMove(m.id, undefined, m.start, m.start + min * 60000);
  const create = () => { const s = fromInput(nf.start, c.st.tz); const d = parseInt(nf.min, 10); const a = V.find((v) => v.id === nf.from), b = V.find((v) => v.id === nf.to); if (!a || !b || a.id === b.id || s == null || !(d > 0)) { A().toast('Choisissez deux lieux différents, une heure et une durée.', { essential: true }); return; }
    A().createMoment({ ...wedDefaults(c.st), title: `${modeLabel(nf.mode)} : ${a.name} → ${b.name}`, ring: c.wed ? 'travel' : undefined, kind: 'travel', category: 'moment', mode: nf.mode, fromVenue: a.id, toVenue: b.id, start: s, end: s + d * 60000, location: `${a.name} → ${b.name}`, color: '#5eead4', resources: c.wed ? [`veh_${uid().slice(0, 6)}`] : undefined }, 'Nouveau déplacement'); setForm(false); A().toast('Déplacement ajouté : visible sur le cadran, la journée et la carte.'); };
  return (
    <div className="space-y-4">
      {!c.routing ? <div className="card !p-4 space-y-2"><div className="flex items-center gap-2"><RouteIcon size={18} style={{ color: '#fcd34d' }} /><b>Itinéraires non connectés</b></div><p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>Sans service d’itinéraires, HORS LOGE ne calcule aucune route ni aucune durée : les trajets affichés utilisent les durées du programme (simulées ou saisies).</p><button className="btn-solid" onClick={() => A().setSettings({ integrations: { weather: true, ...c.st.integrations, routing: true } })}>Activer les itinéraires (OpenStreetMap)</button><Note>Envoie les coordonnées de départ et d’arrivée à routing.openstreetmap.de. Modifiable dans Réglages › Intégrations.</Note></div>
        : <div className="rounded-2xl px-3.5 py-2.5 text-[0.88rem] flex items-center gap-2.5" style={{ background: 'color-mix(in srgb, #4ade80 14%, transparent)' }}><Check size={17} style={{ color: '#86efac' }} />Itinéraires réels : OpenStreetMap · FOSSGIS (voiture, marche). Train, avion : durée à saisir.</div>}
      {iss.length > 0 && <div className="space-y-1.5"><Lbl>Déplacements incompatibles avec vos horaires</Lbl>{iss.map((i) => <button key={i.id} onClick={() => c.sel({ leg: i.momentId })} className="w-full text-left rounded-2xl px-3.5 py-2.5 flex gap-2.5 text-[0.92rem] leading-snug" style={{ background: 'color-mix(in srgb, #fbbf24 12%, transparent)' }}><AlertTriangle size={17} className="shrink-0 mt-0.5" style={{ color: '#fcd34d' }} />{i.text}</button>)}</div>}
      <div className="space-y-2"><Lbl>Heures de départ recommandées ({c.persona.label})</Lbl>
        {deps.length === 0 && <Note>Aucun changement de lieu dans cette perspective.</Note>}
        {deps.map((d) => <div key={d.to.id} className="card !p-3.5 space-y-1.5" style={d.early ? { boxShadow: 'inset 0 0 0 1.5px #fbbf24' } : undefined}>
          <div className="flex items-center gap-2"><div className="min-w-0 flex-1"><div className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>{d.fromV?.name} <ArrowRight size={11} className="inline -mt-0.5" /> {d.toV.name}</div><div className="text-[1rem] font-semibold leading-snug">{d.to.title} · {T(d.to.start)}</div></div>
            <div className="text-right shrink-0">{d.depart != null ? <><div className="serif text-[1.5rem] leading-none tabular-nums">{T(d.depart)}</div><div className="text-[0.76rem]" style={{ color: 'var(--dim)' }}>départ conseillé</div></> : <div className="text-[0.8rem] max-w-[7rem]" style={{ color: 'var(--dim)' }}>durée non calculée</div>}</div></div>
          {d.dur != null && <div className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>{Math.round(d.dur / 60000)} min en {modeLabel(d.mode).toLowerCase()} · {d.src === 'route' ? 'durée calculée (OpenStreetMap)' : 'trajet prévu au programme, durée simulée'} · marge de 5 min</div>}
          {d.early && <div className="text-[0.84rem]" style={{ color: '#fcd34d' }}>Ce départ est avant la fin de « {d.from?.title} » ({T((d.from as Moment).end)}).</div>}
        </div>)}</div>
      <div className="space-y-2"><div className="flex items-center gap-2"><Lbl>Déplacements ({legs.length})</Lbl><button className="chip ml-auto" onClick={() => setForm(!form)}><Plus size={13} className="inline mr-1 -mt-0.5" />Ajouter</button></div>
        {form && <div className="card !p-4 space-y-2.5"><div className="grid grid-cols-2 gap-2"><select className="field" value={nf.from} onChange={(e) => setNf({ ...nf, from: e.target.value })} aria-label="Départ">{V.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select><select className="field" value={nf.to} onChange={(e) => setNf({ ...nf, to: e.target.value })} aria-label="Arrivée">{V.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></div>
          <div className="flex flex-wrap gap-1.5">{MODES.map((m) => <button key={m.id} className={`chip ${nf.mode === m.id ? 'chip-on' : ''}`} onClick={() => setNf({ ...nf, mode: m.id })}>{m.fr}</button>)}</div>
          <div className="grid grid-cols-2 gap-2"><input type="datetime-local" className="field" style={{ colorScheme: 'dark' }} value={nf.start} onChange={(e) => setNf({ ...nf, start: e.target.value })} /><input className="field" inputMode="numeric" value={nf.min} onChange={(e) => setNf({ ...nf, min: e.target.value })} aria-label="Durée en minutes" placeholder="min" /></div>
          {c.routing && (() => { const a = V.find((v) => v.id === nf.from), b = V.find((v) => v.id === nf.to); const r = a && b ? cachedRoute(a, b, nf.mode) : undefined; return <div className="flex items-center gap-2 text-[0.9rem]"><button className="btn-ghost !py-1.5" onClick={async () => { if (a && b) { try { const x = await routeBetween(a, b, nf.mode); c.bumpRoutes(); if (x) setNf((s) => ({ ...s, min: String(x.min) })); else A().toast('Aucun itinéraire pour ce mode.', { essential: true }); } catch { A().toast('Service indisponible.', { essential: true }); } } }}>Calculer la durée</button>{r && <span style={{ color: 'var(--dim)' }}>{r.min} min · {r.km.toFixed(1)} km</span>}</div>; })()}
          <button className="btn-solid w-full" onClick={create}>Ajouter le déplacement</button></div>}
        {legs.map((m) => { const { a, b } = legEnds(m, V); const md = modeOf(m); const r = a && b ? cachedRoute(a, b, md) : undefined; const riders = ridersOf(m, c.P.people).map((id) => c.P.people.find((p) => p.id === id)).filter((p): p is Person => !!p).sort((x, y) => Number(!!y.photo) - Number(!!x.photo)); const on = c.selLeg === m.id; const routable = MODES.find((x) => x.id === md)?.routable;
          return <div key={m.id} className="card !p-3.5 space-y-2.5" style={on ? { boxShadow: 'inset 0 0 0 2px #fff' } : undefined}>
            <button className="text-left w-full" onClick={() => { c.sel({ leg: on ? null : m.id }); c.jump(m.start); }}><div className="text-[1rem] font-semibold leading-snug">{m.title}</div><div className="text-[0.88rem] tabular-nums" style={{ color: 'var(--dim)' }}>{T(m.start)} → {T(m.end)} · {Math.round((m.end - m.start) / 60000)} min · {m.simulated ? 'durée simulée' : 'durée saisie'}</div></button>
            <div className="flex flex-wrap gap-1.5">{MODES.map((x) => <button key={x.id} className={`chip !py-1 !text-[0.8rem] ${md === x.id ? 'chip-on' : ''}`} onClick={() => setMode(m, x.id)} aria-pressed={md === x.id}>{x.fr}</button>)}</div>
            {riders.length > 0 && <div className="flex items-center gap-2"><div className="flex -space-x-2">{riders.slice(0, 7).map((p) => <Avatar key={p.id} p={p} size={28} ring="var(--bg)" />)}</div><span className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>{riders.length} personne{riders.length > 1 ? 's' : ''}</span></div>}
            {c.routing && routable && <div className="flex items-center gap-2 flex-wrap"><button className="btn-ghost !py-1.5" disabled={busy === m.id} onClick={() => void calc(m)}>{busy === m.id ? 'Calcul…' : r ? 'Recalculer' : 'Calculer l’itinéraire'}</button>{r && <><span className="text-[0.88rem]"><b>{r.min} min</b> · {r.km.toFixed(1).replace('.', ',')} km</span>{Math.abs(r.min - (m.end - m.start) / 60000) >= 2 && <button className="chip" onClick={() => apply(m, r.min)}>Appliquer {r.min} min</button>}</>}</div>}
            {c.routing && !routable && <Note>{modeLabel(md)} : aucun service de calcul connecté, saisissez la durée.</Note>}
            {a && b && <a className="inline-flex items-center gap-1.5 text-[0.86rem] underline underline-offset-4" href={externalRoute(a, b, md)} target="_blank" rel="noreferrer">Ouvrir l’itinéraire dans Google Maps<ExternalLink size={12} /></a>}
          </div>; })}</div>
    </div>
  );
}

/* ================================================================ RADAR */
const RANGES = [100, 300, 1000, 3000, 10000, 30000, 100000, 300000];
export function RadarPanel({ c }: { c: WC }) {
  const [rng, setRng] = useState<'auto' | number>('auto'); const [sel, setSel] = useState<string | null>(null); const [rb, setRb] = useState(false); const [info, setInfo] = useState('');
  const T = (x: number) => fmtTime(x, c.st.tz, c.st.hour12);
  const items = useMemo(() => {
    const out: { id: string; kind: 'venue' | 'person'; name: string; lat: number; lng: number; color: string; photo?: string; v?: Venue; pp?: ReturnType<typeof personPos>; initial: string }[] = [];
    for (const v of c.places) out.push({ id: `v:${v.id}`, kind: 'venue', name: v.name, lat: v.lat, lng: v.lng, color: v.color, v, initial: v.name[0] });
    for (const p of mapPeople(c.wctx, 0)) if ((p.state === 'real' || p.state === 'old') && p.lat != null && !p.shared?.self) out.push({ id: `p:${p.id}`, kind: 'person', name: p.name, lat: p.lat, lng: p.lng as number, color: p.color, photo: p.photo, pp: p, initial: p.name[0] });
    return out;
  }, [c.places, c.wctx, c.rv]); // eslint-disable-line react-hooks/exhaustive-deps
  const ranked = useMemo(() => (c.me ? items.map((i) => ({ ...i, d: distM(c.me as Me, i), b: bearing(c.me as Me, i) })).sort((a, b) => a.d - b.d) : []), [items, c.me]);
  const range = rng === 'auto' ? RANGES.find((r) => r >= (ranked[Math.min(2, ranked.length - 1)]?.d || 0) * 1.15) || RANGES[RANGES.length - 1] : rng;
  const cur = ranked.find((r) => r.id === sel);
  const nextAt = (v: Venue) => c.allMoments.filter((m) => m.venueId === v.id && m.start > c.t && (m.ring || 'moments') !== 'travel').sort((a, b) => a.start - b.start)[0];
  const route = async (v: Venue) => { if (!c.me) return; setRb(true); setInfo(''); try { const mode: TransportMode = distM(c.me, v) < 1800 ? 'walk' : 'car'; const r = await routeBetween(c.me, v, mode); if (r) { c.setExtra({ pts: r.pts, label: `${modeLabel(mode)} · ${r.min} min` }); setInfo(`${modeLabel(mode)} : ${r.min} min, ${r.km.toFixed(1).replace('.', ',')} km (${r.service}).`); c.bumpRoutes(); c.open(null); } else setInfo('Aucun itinéraire trouvé.'); } catch { setInfo('Service d’itinéraires indisponible.'); } finally { setRb(false); } };
  const R = 170; const where = () => c.applyFocus({ view: 'map' });
  return (
    <div className="space-y-4">
      <button className="btn-solid w-full !py-3.5 !text-[1.05rem]" onClick={() => document.dispatchEvent(new CustomEvent('world:wherenow'))}><Navigation size={18} className="inline mr-2 -mt-0.5" />Où dois-je aller maintenant ?</button>
      {!c.me ? <div className="card text-center space-y-3 py-6"><RadarIcon size={34} className="mx-auto" style={{ color: 'var(--glow)' }} /><p className="text-[1rem]">Le radar a besoin de votre position <b>réelle</b>. Elle reste sur votre appareil, rien n’est envoyé sans que vous ne partagiez.</p><button className="btn-solid" disabled={c.locBusy} onClick={c.locate}><LocateFixed size={16} className="inline mr-1.5 -mt-0.5" />{c.locBusy ? 'Localisation…' : 'Autoriser ma position'}</button>{c.locErr && <p className="text-[0.9rem]" style={{ color: '#fcd34d' }}>{c.locErr}</p>}<Note>Sans position, aucune distance ni direction n’est affichée : elles ne sont jamais inventées.</Note></div> : <>
        <div className="flex flex-wrap items-center gap-1.5"><span className="text-[0.82rem]" style={{ color: 'var(--dim)' }}>Portée</span>{(['auto', ...RANGES] as const).map((r) => <button key={r} className={`chip !py-1 !text-[0.8rem] ${rng === r ? 'chip-on' : ''}`} onClick={() => setRng(r)}>{r === 'auto' ? 'Auto' : fmtDist(r)}</button>)}</div>
        <div className="mx-auto w-full max-w-[420px]"><svg viewBox="-200 -200 400 400" className="w-full h-auto" role="group" aria-label="Radar : lieux et personnes autour de vous, nord en haut">
          <defs><radialGradient id="rdg"><stop offset="0" stopColor="#7c5cff" stopOpacity=".28" /><stop offset="1" stopColor="#3b82f6" stopOpacity=".04" /></radialGradient></defs>
          <circle r={R + 22} fill="url(#rdg)" stroke="rgba(255,255,255,.3)" strokeWidth="1.5" />
          {[1 / 3, 2 / 3, 1].map((k) => <g key={k}><circle r={R * k} fill="none" stroke="rgba(255,255,255,.22)" strokeDasharray={k < 1 ? '2 6' : undefined} /><text x={4} y={-R * k + 13} fontSize="11" fill="rgba(255,255,255,.7)">{fmtDist(range * k)}</text></g>)}
          <line x1={-R - 22} y1={0} x2={R + 22} y2={0} stroke="rgba(255,255,255,.16)" /><line x1={0} y1={-R - 22} x2={0} y2={R + 22} stroke="rgba(255,255,255,.16)" />
          {[['N', 0, -R - 12], ['E', R + 13, 0], ['S', 0, R + 17], ['O', -R - 13, 0]].map(([l, x, y]) => <text key={l as string} x={x as number} y={y as number} textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="700" fill="#fff">{l}</text>)}
          {ranked.map((i) => { const r = Math.min(i.d / range, 1.04) * R; const a = (i.b * Math.PI) / 180; const x = Math.sin(a) * r, y = -Math.cos(a) * r; const out = i.d > range; const on = sel === i.id;
            return <g key={i.id} transform={`translate(${x} ${y})`} onClick={() => setSel(on ? null : i.id)} style={{ cursor: 'pointer' }} opacity={out ? 0.4 : 1} role="button" tabIndex={0} aria-label={`${i.name}, ${fmtDist(i.d)}, ${cardinal(i.b)}`} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSel(on ? null : i.id)}>
              {i.kind === 'venue' ? <><circle r={on ? 13 : 9.5} fill={i.color} stroke="#fff" strokeWidth={on ? 3 : 2} /></> : <><circle r={on ? 17 : 13} fill="rgba(74,222,128,.25)" /><clipPath id={`rc${i.id.replace(/[^a-z0-9]/gi, '')}`}><circle r="11" /></clipPath>{i.photo ? <image href={i.photo} x="-11" y="-11" width="22" height="22" clipPath={`url(#rc${i.id.replace(/[^a-z0-9]/gi, '')})`} preserveAspectRatio="xMidYMid slice" /> : <circle r="11" fill={i.color} />}<circle r="11" fill="none" stroke={POS_COLOR[i.pp?.state || 'real']} strokeWidth="2.6" /></>}
            </g>; })}
          <circle r="7" fill="#3b82f6" stroke="#fff" strokeWidth="3" /><text y={-14} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">Vous</text>
        </svg></div>
        <Note>Nord en haut · position relevée {ago(c.now - c.me.at)}{c.me.acc ? ` ± ${Math.round(c.me.acc)} m` : ''} · {ranked.length} lieu{ranked.length > 1 ? 'x' : ''} et personne{ranked.length > 1 ? 's' : ''} autorisée{ranked.length > 1 ? 's' : ''}.</Note>
        <div className="flex gap-2"><button className="btn-ghost flex-1" disabled={c.locBusy} onClick={c.locate}><LocateFixed size={15} className="inline mr-1.5 -mt-0.5" />Actualiser ma position</button></div>
        {cur ? <div className="card !p-4 space-y-2">
          <div className="flex items-center gap-3">{cur.kind === 'person' ? <Avatar p={{ name: cur.name, photo: cur.photo, color: cur.color }} size={48} ring={POS_COLOR[cur.pp?.state || 'real']} /> : <span className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: cur.color, color: '#111' }}>{(() => { const I = CAT_ICON[cur.v?.cat || 'other']; return <I size={22} />; })()}</span>}<div className="min-w-0 flex-1"><div className="text-[1.08rem] font-semibold leading-snug">{cur.name}</div><div className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>{cur.kind === 'venue' ? CATS[cur.v?.cat || 'other'].fr : POS_LABEL[cur.pp?.state || 'real']}</div></div><button className="opacity-60 hover:opacity-100" onClick={() => setSel(null)} aria-label="Fermer"><X size={17} /></button></div>
          <div className="grid grid-cols-2 gap-2"><div className="card !p-3"><div className="serif text-[1.5rem] leading-none tabular-nums">{fmtDist(cur.d)}</div><div className="text-[0.76rem]" style={{ color: 'var(--dim)' }}>à vol d’oiseau</div></div><div className="card !p-3"><div className="serif text-[1.5rem] leading-none">{cardinal(cur.b)}</div><div className="text-[0.76rem]" style={{ color: 'var(--dim)' }}>{Math.round(cur.b)}° depuis le nord</div></div></div>
          {cur.kind === 'venue' && cur.v && (() => { const n = nextAt(cur.v); return <div className="text-[0.92rem] leading-snug space-y-1">{n ? <div><b>Prochain rendez-vous :</b> {n.title}, {T(n.start)}</div> : <div style={{ color: 'var(--dim)' }}>Aucun rendez-vous à venir ici.</div>}{cur.v.hours && <div><b>Horaires :</b> {cur.v.hours}</div>}{cur.v.info && <div style={{ color: 'var(--dim)' }}>{cur.v.info}</div>}<div style={{ color: 'var(--dim)' }}>Dernière actualisation : lieu enregistré, pas de donnée en direct.</div></div>; })()}
          {cur.kind === 'person' && cur.pp && (() => { const nx = cur.pp.person ? nextFor(c.P, c.view, c.t, cur.pp.person) : null; return <div className="text-[0.92rem] leading-snug space-y-1"><div><b>Dernière actualisation :</b> {ago(c.now - (cur.pp.at || 0))}</div>{nx && <div><b>Prochain rendez-vous :</b> {nx.title}, {T(nx.start)}</div>}{cur.pp.person?.role && <div style={{ color: 'var(--dim)' }}>{cur.pp.person.role}</div>}</div>; })()}
          <div className="flex flex-wrap gap-2">
            <button className="btn-solid" onClick={() => { c.flyPoint(cur.lat, cur.lng, 16); c.open(null); }}>Voir sur la carte</button>
            {cur.kind === 'venue' && cur.v && (c.routing ? <button className="btn-ghost" disabled={rb} onClick={() => void route(cur.v as Venue)}>{rb ? 'Calcul…' : 'Itinéraire'}</button> : null)}
            {cur.kind === 'venue' && <a className="btn-ghost inline-flex items-center gap-1.5" href={externalRoute(c.me, cur, 'car')} target="_blank" rel="noreferrer">Google Maps<ExternalLink size={12} /></a>}
            {cur.kind === 'venue' && cur.v && <button className="btn-ghost" onClick={() => { c.sel({ venue: cur.v?.id }); c.open('places'); }}>Fiche du lieu</button>}
            {cur.kind === 'person' && cur.pp?.person && <button className="btn-ghost" onClick={() => { c.sel({ person: cur.pp?.id }); c.open('people'); }}>Fiche</button>}
          </div>
          {info && <Note>{info}</Note>}
          {cur.kind === 'venue' && !c.routing && <Note>Durée et itinéraire : activez le service dans Réglages › Intégrations.</Note>}
        </div> : <div className="space-y-1.5"><Lbl>Du plus proche au plus lointain</Lbl>{ranked.slice(0, 12).map((i) => <button key={i.id} onClick={() => setSel(i.id)} className="w-full card card-hover !p-2.5 flex items-center gap-3 text-left"><span className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 overflow-hidden" style={{ background: i.color, color: '#111' }}>{i.photo ? <img src={i.photo} alt="" className="w-full h-full object-cover" /> : i.kind === 'venue' ? (() => { const I = CAT_ICON[i.v?.cat || 'other']; return <I size={18} />; })() : i.initial}</span><span className="flex-1 min-w-0 truncate text-[0.96rem]">{i.name}</span><span className="text-[0.84rem] tabular-nums shrink-0" style={{ color: 'var(--dim)' }}>{fmtDist(i.d)} · {cardinal(i.b)}</span></button>)}</div>}
      </>}
      <button className="hidden" onClick={where} aria-hidden tabIndex={-1} />
    </div>
  );
}

/* ================================================================ COVOITURAGE */
interface Ride { id: string; driver: string; mine: boolean; seats: number; left: number; from: string; to: string; toVenue: string; departAt: number; note: string; requests: { id: string; rider: string; mine: boolean; seats: number; status: string; note: string }[]; pending: number }
async function api(body: Record<string, unknown>) {
  const tk = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;
  const r = await fetch('/api/ride', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: `Bearer ${tk}` } : {}) }, body: JSON.stringify({ workspace: useApp.getState().workspace, ...body }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`); return j as { rides: Ride[] };
}
export function RidesPanel({ c }: { c: WC }) {
  const A = useApp.getState; const [code, setCode] = useState(c.spaces[0]?.code || ''); const [rides, setRides] = useState<Ride[] | null>(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [form, setForm] = useState(false);
  const [f, setF] = useState({ seats: '3', from: '', to: c.P.venues.find((v) => v.id === 'v_domaine')?.id || c.P.venues[0]?.id || '', at: toInput(c.t, c.st.tz), note: '' });
  const load = async () => { if (!code) return; try { setRides((await api({ action: 'list', code })).rides); setErr(''); } catch (e) { setErr((e as Error).message); } };
  useEffect(() => { void load(); const id = setInterval(() => void load(), 12000); return () => clearInterval(id); }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (body: Record<string, unknown>, ok?: string) => { setBusy(true); try { setRides((await api({ code, ...body })).rides); setErr(''); if (ok) A().toast(ok); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); } };
  const T = (x: number) => `${fmtShort(x, c.st.tz)} · ${fmtTime(x, c.st.tz, c.st.hour12)}`;
  if (!c.spaces.length) return <div className="card text-center space-y-3 py-6"><Car size={32} className="mx-auto" style={{ color: 'var(--glow)' }} /><p>Le covoiturage se propose entre membres d’un <b>espace partagé</b>. Créez-en un ou rejoignez celui de vos proches.</p><button className="btn-solid" onClick={() => { c.close(); A().setPanel('spaces'); }}>Ouvrir les espaces partagés</button></div>;
  const venue = c.P.venues.find((v) => v.id === f.to);
  return (
    <div className="space-y-4">
      <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>Proposez des places libres dans votre véhicule ou demandez-en une. <b style={{ color: 'var(--fg)' }}>Acceptation mutuelle</b> : le trajet n’est confirmé que lorsque le conducteur accepte la demande.</p>
      {c.spaces.length > 1 && <select className="field" value={code} onChange={(e) => { setCode(e.target.value); setRides(null); }} aria-label="Espace">{c.spaces.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</select>}
      <button className="btn-solid w-full" onClick={() => setForm(!form)}><Plus size={16} className="inline mr-1.5 -mt-0.5" />Proposer des places dans mon véhicule</button>
      {form && <div className="card !p-4 space-y-2.5">
        <div className="grid grid-cols-[6rem_1fr] gap-2"><label className="block"><Lbl>Places</Lbl><input className="field" inputMode="numeric" value={f.seats} onChange={(e) => setF({ ...f, seats: e.target.value })} /></label><label className="block"><Lbl>Départ (ville ou quartier)</Lbl><input className="field" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} placeholder="Ex. : Lyon 3ᵉ" /></label></div>
        <label className="block"><Lbl>Destination</Lbl><select className="field" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })}>{c.P.venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
        <label className="block"><Lbl>Heure de départ</Lbl><input type="datetime-local" className="field" style={{ colorScheme: 'dark' }} value={f.at} onChange={(e) => setF({ ...f, at: e.target.value })} /></label>
        <input className="field" placeholder="Message (facultatif)" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={160} />
        <button className="btn-solid w-full" disabled={busy} onClick={async () => { const at = fromInput(f.at, c.st.tz); if (at == null) return; await act({ action: 'offer', seats: +f.seats, fromLabel: f.from, toLabel: venue?.name || '', toVenue: f.to, departAt: at, note: f.note }, 'Proposition publiée dans l’espace.'); setForm(false); }}>Publier</button>
        <Note>Seuls la ville ou le quartier de départ et votre prénom sont partagés avec les membres de l’espace. Aucune adresse exacte.</Note>
      </div>}
      {err && <p className="text-[0.92rem]" style={{ color: '#fcd34d' }}>{err}</p>}
      {rides === null && !err && <Note>Chargement…</Note>}
      {rides && rides.length === 0 && <Note>Aucune proposition pour l’instant.</Note>}
      {rides?.map((r) => { const myReq = r.requests.find((q) => q.mine); return (
        <div key={r.id} className="card !p-4 space-y-2.5">
          <div className="flex items-start gap-3"><span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: 'color-mix(in srgb, #5eead4 22%, transparent)' }}><Car size={22} style={{ color: '#5eead4' }} /></span><div className="min-w-0 flex-1"><div className="text-[1.02rem] font-semibold leading-snug">{r.mine ? 'Votre véhicule' : r.driver} · {T(r.departAt)}</div><div className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>{r.from} <ArrowRight size={11} className="inline -mt-0.5" /> {r.to}</div></div><div className="text-right shrink-0"><div className="serif text-[1.4rem] leading-none">{r.left}</div><div className="text-[0.74rem]" style={{ color: 'var(--dim)' }}>libre{r.left > 1 ? 's' : ''} / {r.seats}</div></div></div>
          {r.note && <p className="text-[0.9rem]">{r.note}</p>}
          {r.mine ? <div className="space-y-2">{r.requests.length === 0 && <Note>Aucune demande pour l’instant.</Note>}{r.requests.map((q) => <div key={q.id} className="flex items-center gap-2 text-[0.92rem]"><span className="flex-1">{q.rider} · {q.seats} place{q.seats > 1 ? 's' : ''}{q.note ? ` · « ${q.note} »` : ''}</span>{q.status === 'pending' ? <><button className="btn-solid !py-1.5 !px-3" disabled={busy} onClick={() => void act({ action: 'respond', reqId: q.id, accept: true }, 'Demande acceptée : la place est confirmée.')}>Accepter</button><button className="btn-ghost !py-1.5 !px-3" disabled={busy} onClick={() => void act({ action: 'respond', reqId: q.id, accept: false })}>Refuser</button></> : <Pill c="#86efac">Confirmé</Pill>}</div>)}<button className="btn-ghost w-full" style={{ color: '#f9a8d4' }} disabled={busy} onClick={() => void act({ action: 'close', rideId: r.id }, 'Proposition retirée.')}>Retirer cette proposition</button></div>
            : myReq ? <div className="flex items-center gap-2"><Pill c={myReq.status === 'accepted' ? '#86efac' : '#fcd34d'}>{myReq.status === 'accepted' ? 'Place confirmée par le conducteur' : 'En attente de l’acceptation du conducteur'}</Pill><button className="btn-ghost !py-1.5 ml-auto" disabled={busy} onClick={() => void act({ action: 'cancel', reqId: myReq.id }, 'Demande annulée.')}>Annuler</button></div>
              : <button className="btn-solid w-full" disabled={busy || r.left < 1} onClick={() => void act({ action: 'request', rideId: r.id, seats: 1 }, 'Demande envoyée au conducteur.')}>{r.left < 1 ? 'Complet' : 'Demander une place'}</button>}
        </div>); })}
      <Note>Les covoiturages sont réels entre membres de l’espace ; aucun conducteur n’est inventé. Aucun message n’est envoyé en dehors de l’application.</Note>
    </div>
  );
}

/* ================================================================ ASSISTANT */
interface Msg { from: 'me' | 'ai'; text: string; focus?: WFocus }
export function AssistantPanel({ c }: { c: WC }) {
  const [msgs, setMsgs] = useState<Msg[]>([]); const [q, setQ] = useState(''); const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs]);
  const ask = (text: string) => {
    const s = text.trim(); if (!s) return; let r = worldAnswer(s, c.wctx) as { text: string; focus?: WFocus } | null;
    if (!r) { const a = answer(s, { P: c.P, t: c.t, persona: c.persona, st: sceneAt(c.view, c.t), v: c.view, conflicts: [], weather: 'clear' }); r = { text: a.text, focus: a.act?.kind === 'jump' ? { t: a.act.t } : undefined }; }
    setMsgs((m) => [...m, { from: 'me', text: s }, { from: 'ai', text: r.text, focus: r.focus }]); setQ(''); if (r.focus) c.applyFocus(r.focus);
  };
  const sugg = c.wed ? ['Où sont les mariés ?', 'Où dois-je aller maintenant ?', 'À quelle heure dois-je partir ?', 'Où se trouve ma table ?', 'Où dois-je installer mon matériel ?', 'Quelle navette dois-je prendre ?'] : ['Où dois-je aller maintenant ?', 'À quelle heure dois-je partir ?', 'Ouvre le radar'];
  return (
    <div className="space-y-3">
      <div className="card !p-3.5 text-[0.95rem] leading-snug">Je réponds à partir de vos lieux, de votre programme et des positions partagées avec vous. Je n’ouvre que ce que votre perspective autorise ({c.persona.label}) et je ne révèle jamais une position privée.</div>
      <div className="space-y-2">{msgs.map((m, i) => <div key={i} className={`flex ${m.from === 'me' ? 'justify-end' : ''}`}><div className="rounded-2xl px-3.5 py-2.5 max-w-[90%] text-[0.97rem] leading-snug" style={{ background: m.from === 'me' ? 'color-mix(in srgb, var(--accent) 45%, transparent)' : 'var(--glass-2)' }}>{m.text}{m.focus && <div className="mt-2"><button className="chip" onClick={() => c.applyFocus(m.focus as WFocus)}>{m.focus.view === 'plans' ? 'Ouvrir le plan' : m.focus.view === 'trips' ? 'Ouvrir les trajets' : m.focus.view === 'radar' ? 'Ouvrir le radar' : m.focus.view === 'rides' ? 'Ouvrir le covoiturage' : m.focus.t != null && !m.focus.venueId ? 'Aller à cette heure' : 'Voir sur la carte'}</button></div>}</div></div>)}<div ref={end} /></div>
      <div className="flex flex-wrap gap-1.5">{sugg.map((s) => <button key={s} className="chip !text-[0.85rem]" onClick={() => ask(s)}>{s}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex gap-2"><input className="field" placeholder="Posez une question…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Question à l’assistant" /><button className="btn-solid !px-4" aria-label="Envoyer"><Send size={17} /></button></form>
      <Note>Règles locales, sans intelligence artificielle ni service externe. Pas de commande vocale : aucun service de reconnaissance vocale n’est connecté.</Note>
    </div>
  );
}

/* ================================================================ PARTAGE DE POSITION */
export function PositionPanel({ c }: { c: WC }) {
  const A = useApp.getState; const share = useApp((s) => s.share); const [codes, setCodes] = useState<string[]>([]); const [ms, setMs] = useState(3600000); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const castId = c.st.castId;
  const info = useApp((s) => s.spaceInfo);
  const cast = c.P.people.filter((p) => p.kind !== 'guest' || p.photo).sort((a, b) => Number(!!b.photo) - Number(!!a.photo));
  const start = async () => { setBusy(true); setErr(''); const e = await A().startShare(codes, ms); setBusy(false); if (e) setErr(e); else A().toast('Partage de position activé : vous pouvez l’arrêter à tout moment.', { essential: true }); };
  const left = share ? Math.max(0, share.until - c.now) : 0;
  return (
    <div className="space-y-4">
      <div className="rounded-2xl px-4 py-3 flex gap-3 items-start" style={{ background: 'color-mix(in srgb, #4ade80 12%, transparent)' }}><ShieldCheck size={20} className="shrink-0 mt-0.5" style={{ color: '#86efac' }} /><p className="text-[0.92rem] leading-snug"><b>Désactivé par défaut.</b> Votre position réelle n’est partagée que si vous l’activez ici, pour une durée limitée, uniquement avec les membres des espaces que vous cochez. Vous pouvez l’arrêter à tout moment.</p></div>
      {share ? <div className="card !p-4 space-y-3">
        <div className="flex items-center gap-2"><span className="relative flex w-3 h-3"><span className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping" style={{ background: '#4ade80' }} /><span className="relative inline-flex rounded-full w-3 h-3" style={{ background: '#4ade80' }} /></span><b className="text-[1.05rem]">Partage actif</b><span className="ml-auto text-[0.9rem] tabular-nums" style={{ color: 'var(--dim)' }}>encore {Math.ceil(left / 60000)} min</span></div>
        <p className="text-[0.92rem]">Visible par : {share.codes.map((k) => c.spaces.find((s) => s.code === k)?.name).filter(Boolean).join(', ')}.</p>
        <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>Dernier relevé : {share.last ? `${ago(c.now - share.last.at)}${share.last.acc ? ` · ± ${Math.round(share.last.acc)} m` : ''}` : '—'}. Mise à jour toutes les 15 s tant que l’application reste ouverte.</p>
        <button className="btn-solid w-full !bg-[#be3b4a]" onClick={() => void A().stopShare()}>Arrêter le partage maintenant</button>
      </div> : <>
        <div className="card !p-4 space-y-3">
          <div className="lbl">Avec qui ?</div>
          {c.spaces.length === 0 ? <div className="space-y-2"><Note>Le partage se fait au sein d’un espace partagé (membres que vous avez invités ou rejoints).</Note><button className="btn-ghost" onClick={() => { c.close(); A().setPanel('spaces'); }}>Créer ou rejoindre un espace</button></div>
            : c.spaces.map((s) => { const n = info[s.code]?.members.length || 0; const on = codes.includes(s.code); return <button key={s.code} className={`w-full chip !rounded-2xl !py-2.5 text-left flex items-center gap-2 ${on ? 'chip-on' : ''}`} aria-pressed={on} onClick={() => setCodes(on ? codes.filter((x) => x !== s.code) : [...codes, s.code])}><span className="flex-1">{s.name}</span><span className="text-[0.8rem] opacity-80">{n} membre{n > 1 ? 's' : ''}</span>{on && <Check size={15} />}</button>; })}
          <div className="lbl pt-1">Pendant combien de temps ?</div>
          <div className="flex gap-1.5">{[[15 * 60000, '15 min'], [3600000, '1 heure'], [4 * 3600000, '4 heures']].map(([v, l]) => <button key={l as string} className={`chip flex-1 ${ms === v ? 'chip-on' : ''}`} onClick={() => setMs(v as number)}>{l}</button>)}</div>
          <div className="lbl pt-1">Mon portrait</div>
          <select className="field" value={castId || ''} onChange={(e) => A().setCastId(e.target.value || undefined)} aria-label="Je suis"><option value="">Initiale seulement</option>{cast.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.kind === 'provider' ? p.trade : p.role}</option>)}</select>
          <Note>Le portrait choisi (galerie des profils) s’affiche à la place de votre initiale chez les membres qui ont les mêmes profils.</Note>
        </div>
        <button className="btn-solid w-full !py-3.5" disabled={busy || !codes.length} onClick={() => void start()}>{busy ? 'Localisation…' : 'Partager ma position'}</button>
        {err && <p className="text-[0.92rem]" style={{ color: '#fcd34d' }}>{err}</p>}
      </>}
      <Note>La position vient du GPS de votre appareil via votre navigateur, avec votre autorisation. Elle est arrêtée à l’expiration, à l’arrêt manuel et à la fermeture de l’application. Rien n’est simulé : si le GPS est indisponible, aucune position n’est affichée.</Note>
    </div>
  );
}

/* ================================================================ PLANS */
export function PlansPanel({ c }: { c: WC }) {
  if (!c.W) return <div className="card text-center"><p>Les plans intérieurs sont disponibles dans le mode Mariage.</p></div>;
  const venue = c.places.find((v) => v.id === c.selVenue) || c.places.find((v) => v.planId);
  return <PlanPanel key={`${c.planFocus?.planId}${c.planFocus?.zoneId}${c.persona.subject?.id}`} W={c.W} venue={venue} persona={c.persona} people={c.P.people} scene={c.view.visible} owner jump={c.jump} tz={c.st.tz} h12={c.st.hour12} initial={c.planFocus} />;
}
export { Users, Sparkles, Clock, personaOf, ROLES, SimBadge };
