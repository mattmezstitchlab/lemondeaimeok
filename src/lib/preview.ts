/* PREVIEW — logique pure. Aucune donnée propre : tout vient du programme enregistré (moteur existant). */
import type { Change, Conflict, Data, Equip, Moment, Person, Proposal, Settings, Venue } from './types';
import { newMoment } from './types';
import { applyChanges, chain, findConflicts, travelMinutes } from './engine';
import { dayTimes, phaseAt, sunPos, type DayTimes, type PhaseId, type SceneId } from './astro';
import { dayLength, dayStart, fmtTime } from './tz';

export interface PData {
  names: [string, string]; date: number; tz: string; hour12: boolean; place: string; demo: boolean;
  loc: { name: string; lat: number; lng: number }; venues: Venue[]; groups: { id: string; name: string; color: string }[];
  people: Person[]; moments: Moment[]; equipment: Equip[]; music?: import('./types').SoundLib; replay?: { lived: Record<string, { start: number; end: number }> };
}
const WIN = 30 * 36e5;
const RINGS = ['moments', 'providers', 'travel', 'soundtrack'];

/**
 * Le passé réel, quand il existe.
 *
 * Deux sources, dans cet ordre — la seconde étant la seule preuve :
 *  1. `lived` saisi (Jour J · « ça s'est passé comme prévu / décalé / autrement ») ;
 *  2. le jour même, un moment déjà terminé est réputé vécu à son horaire prévu.
 *
 * Hors du jour J, rien n'est déduit : un moment passé sans `lived` n'entre pas
 * dans le replay. C'est la règle de la grammaire temporelle — on n'affirme pas
 * ce qu'on n'a pas observé.
 *
 * Renvoie `undefined` quand il n'y a aucun vécu : le replay reste alors
 * inaccessible, plutôt que d'afficher une coquille vide.
 */
export function replayAt(data: Data, st: Settings, now: number): PData['replay'] {
  const W = st.wedding; if (!W) return undefined;
  const d0 = dayStart(W.date, st.tz), d1 = d0 + 864e5;
  const isWeddingDay = now >= d0 && now < d1;
  const lived: Record<string, { start: number; end: number }> = {};
  for (const m of Object.values(data.moments)) {
    if (m.owner !== 'me' || (m.isDemo ?? false) || !RINGS.includes(m.ring || 'moments')) continue;
    if (m.lived) { lived[m.id] = { start: m.lived.start, end: m.lived.end }; continue; }
    if (isWeddingDay && m.end <= now && !m.simulated) lived[m.id] = { start: m.start, end: m.end };
  }
  return Object.keys(lived).length ? { lived } : undefined;
}

export function buildPData(data: Data, st: Settings): PData | null {
  const W = st.wedding; if (!W || st.universe !== 'wedding') return null;
  const d0 = dayStart(W.date, st.tz);
  const moments = Object.values(data.moments).filter((m) => m.universe === 'wedding' && m.owner === 'me' && m.start >= d0 && m.start < d0 + WIN && RINGS.includes(m.ring || 'moments')).sort((a, b) => a.start - b.start || a.end - b.end);
  const prog = moments.filter((m) => (m.ring || 'moments') === 'moments');
  const cer = moments.find((m) => m.id === 'wm_laique') || prog.filter((m) => m.venueId && m.attend?.includes('all')).sort((a, b) => b.end - b.start - (a.end - a.start))[0];
  const venue = W.venues.find((v) => v.id === cer?.venueId) || W.venues[0];
  return {
    names: W.names, date: W.date, tz: st.tz, hour12: st.hour12, place: venue?.name || '', demo: moments.some((m) => m.isDemo),
    loc: { name: venue?.name || '', lat: venue?.lat ?? 46, lng: venue?.lng ?? 2.5 }, venues: W.venues, groups: W.groups, equipment: W.equipment,
    people: Object.values(data.people).filter((p) => p.universe === 'wedding'), moments, music: W.music,
    // Le passé réel, quand il existe. On ne liste que les moments confirmés :
    // un moment sans `lived` reste « prévu », jamais « vécu » par déduction.
    // (Le jour même, tout moment terminé compte comme vécu — cf. `replayAt`.)
    replay: replayAt(data, st, Date.now()),
  };
}

/* ---------------- version partagée : liste blanche ---------------- */
export interface Snap {
  v: 1; names: [string, string]; date: number; tz: string; hour12: boolean; demo: boolean; place: string; loc: { name: string; lat: number; lng: number };
  venues: { id: string; name: string; kind: string; address: string; lat: number; lng: number; color: string; photo?: string; capacity: number }[];
  groups: { id: string; name: string; color: string }[]; equipment: { id: string; name: string }[];
  people: { id: string; name: string; color: string; kind: Person['kind']; group?: string; photo?: string; role?: string }[];
  moments: { id: string; title: string; description: string; start: number; end: number; ring: string; color?: string; venueId?: string; fromVenue?: string; toVenue?: string; simulated?: boolean; status: string; attend: string[]; equipIds: string[]; participants: string[]; resources: string[]; music: string; photos: string[] }[];
  sharedAt: number;
}
const short = (n: string) => { const p = n.trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : n; };
export function toSnap(P: PData): Snap {
  const ids = new Set(P.people.map((p) => p.id));
  return {
    v: 1, names: P.names, date: P.date, tz: P.tz, hour12: P.hour12, demo: P.demo, place: P.place, loc: P.loc,
    venues: P.venues.map((v) => ({ id: v.id, name: v.name, kind: v.kind, address: v.address, lat: v.lat, lng: v.lng, color: v.color, photo: v.photo, capacity: v.capacity })),
    groups: P.groups, equipment: P.equipment.map((e) => ({ id: e.id, name: e.name })),
    people: P.people.map((p) => ({ id: p.id, name: p.kind === 'provider' ? p.company || p.name : p.kind === 'couple' ? p.name.split(' ')[0] : short(p.name), color: p.color, kind: p.kind, group: p.group, photo: p.photo, role: p.kind === 'provider' ? p.trade : p.role })),
    moments: P.moments.map((m) => ({
      id: m.id, title: m.title, description: m.ring === 'moments' ? m.description : '', start: m.start, end: m.end, ring: m.ring || 'moments', color: m.color, venueId: m.venueId, fromVenue: m.fromVenue, toVenue: m.toVenue, simulated: m.simulated, status: m.status,
      attend: m.attend || [], equipIds: m.equipIds || [], participants: m.participants.map((p) => p.personId).filter((id) => ids.has(id)), resources: (m.resources || []).filter((id) => ids.has(id)), music: m.music?.title || '', photos: m.media.filter((x) => x.kind === 'photo' && x.url).map((x) => x.url as string).slice(0, 3),
    })),
    sharedAt: Date.now(),
  };
}
export function fromSnap(s: Snap): PData {
  const people: Person[] = s.people.map((p) => ({ id: p.id, name: p.name, color: p.color, kind: p.kind, group: p.group, photo: p.photo, role: p.role, trade: p.kind === 'provider' ? p.role : undefined, company: p.kind === 'provider' ? p.name : undefined, universe: 'wedding', rsvp: 'accepted' }));
  const moments = s.moments.map((m) => newMoment({
    id: m.id, owner: 'me', universe: 'wedding', title: m.title, description: m.description, start: m.start, end: m.end, ring: m.ring as Moment['ring'], color: m.color, venueId: m.venueId || undefined, fromVenue: m.fromVenue || undefined, toVenue: m.toVenue || undefined,
    simulated: m.simulated, status: m.status === 'tentative' ? 'tentative' : 'confirmed', attend: m.attend.length ? m.attend : undefined, equipIds: m.equipIds, resources: m.resources, isDemo: s.demo,
    participants: m.participants.map((id) => ({ personId: id, perm: 'read' as const, rsvp: 'accepted' as const })), music: m.music ? { title: m.music } : undefined,
    media: m.photos.map((url, i) => ({ id: `${m.id}_p${i}`, kind: 'photo' as const, url, ts: 0 })),
  }));
  return { names: s.names, date: s.date, tz: s.tz, hour12: s.hour12, place: s.place, demo: s.demo, loc: s.loc, groups: s.groups, equipment: s.equipment.map((e) => ({ id: e.id, name: e.name, qty: 1, color: '#a5b4fc' })), people, moments, venues: s.venues.map((v) => ({ ...v, notes: '' })) };
}

/* ---------------- perspectives ---------------- */
export type Role = 'couple' | 'guest' | 'witness' | 'parent' | 'photographer' | 'musician' | 'caterer' | 'coordinator';
export interface Flags { tasks: boolean; equip: boolean; providers: boolean; travel: boolean; budget: boolean; conflicts: boolean }
export const ROLES: { id: Role; label: string; hint: string }[] = [
  { id: 'couple', label: 'Les mariés', hint: 'Tout le programme, les prestataires et le budget.' },
  { id: 'guest', label: 'Un invité', hint: 'Les moments auxquels il est convié, rien de plus.' },
  { id: 'witness', label: 'Un témoin', hint: 'Le programme des mariés, les tâches et les trajets.' },
  { id: 'parent', label: 'Un parent', hint: 'Les moments de sa famille, avec les mariés.' },
  { id: 'photographer', label: 'Un photographe', hint: 'Ses interventions, la lumière et les lieux.' },
  { id: 'musician', label: 'Un musicien', hint: 'Son installation, ses sets et son matériel.' },
  { id: 'caterer', label: 'Un traiteur', hint: 'Sa livraison, sa mise en place et son service.' },
  { id: 'coordinator', label: 'Un coordinateur', hint: 'Tout le déroulé opérationnel, sans le budget.' },
];
const FLAGS: Record<Role, Flags> = {
  couple: { tasks: true, equip: true, providers: true, travel: true, budget: true, conflicts: true },
  coordinator: { tasks: true, equip: true, providers: true, travel: true, budget: false, conflicts: true },
  witness: { tasks: true, equip: false, providers: false, travel: true, budget: false, conflicts: false },
  parent: { tasks: false, equip: false, providers: false, travel: false, budget: false, conflicts: false },
  guest: { tasks: false, equip: false, providers: false, travel: false, budget: false, conflicts: false },
  photographer: { tasks: true, equip: true, providers: false, travel: false, budget: false, conflicts: false },
  musician: { tasks: true, equip: true, providers: false, travel: false, budget: false, conflicts: false },
  caterer: { tasks: true, equip: true, providers: false, travel: false, budget: false, conflicts: false },
};
const TRADE: Partial<Record<Role, RegExp>> = { photographer: /photo|vid[eé]o/i, musician: /dj|musique|sono|chant|saxo|guitar|musicien|groupe|violon|piano|quatuor|orchestre/i, caterer: /traiteur/i };
export const isProviderRole = (r: Role) => !!TRADE[r];
const attends = (m: Moment, g?: Person) => !!m.attend && (m.attend.includes('all') || (!!g?.group && m.attend.includes(g.group)));

export function subjectsFor(role: Role, P: PData): Person[] {
  const ph = (a: Person, b: Person) => Number(!!b.photo) - Number(!!a.photo);
  if (role === 'guest') return P.people.filter((p) => p.kind === 'guest' && p.rsvp !== 'declined').sort(ph).slice(0, 14);
  if (role === 'witness') return P.people.filter((p) => p.kind === 'witness');
  if (role === 'parent') return P.people.filter((p) => p.kind === 'family');
  const re = TRADE[role]; if (re) return P.people.filter((p) => p.kind === 'provider' && re.test(`${p.trade || ''} ${p.role || ''}`));
  if (role === 'coordinator') return P.people.filter((p) => p.kind === 'provider' && /coordination/i.test(`${p.trade || ''} ${p.role || ''}`));
  return [];
}
export interface Persona { role: Role; subject: Person | null; label: string; flags: Flags }
export function personaOf(role: Role, subjectId: string | null, P: PData): Persona {
  const list = subjectsFor(role, P); const subject = list.find((p) => p.id === subjectId) || list[0] || null;
  const first = subject ? subject.name.split(' ')[0] : '';
  const label = role === 'couple' ? `${P.names[0]} & ${P.names[1]}` : role === 'guest' ? `${first} · invité·e` : role === 'witness' ? `${first} · témoin` : role === 'parent' ? `${first} · parent` : subject ? `${subject.company || subject.name} · ${subject.trade || ROLES.find((r) => r.id === role)?.label}` : ROLES.find((r) => r.id === role)?.label || '';
  return { role, subject, label, flags: FLAGS[role] };
}
export interface View { scenes: Moment[]; visible: Moment[]; own: Set<string>; travel: Moment[]; context: Moment[] }
export function viewFor(p: Persona, P: PData): View {
  const prog = P.moments.filter((m) => (m.ring || 'moments') === 'moments'); const prov = P.moments.filter((m) => m.ring === 'providers'); const trav = P.moments.filter((m) => m.ring === 'travel'); const snd = P.moments.filter((m) => m.ring === 'soundtrack');
  const s = p.subject; const own = new Set<string>();
  if (isProviderRole(p.role) && s) {
    const mine = [...prov, ...trav, ...snd].filter((m) => m.participants.some((q) => q.personId === s.id) || m.resources?.includes(s.id)).sort((a, b) => a.start - b.start);
    mine.forEach((m) => own.add(m.id));
    return { scenes: mine, visible: [...prog, ...mine].sort((a, b) => a.start - b.start), own, travel: [], context: prog };
  }
  if (p.role === 'guest' || p.role === 'parent') { const sc = prog.filter((m) => attends(m, s || undefined)); sc.forEach((m) => own.add(m.id)); return { scenes: sc, visible: sc, own, travel: [], context: [] }; }
  if (p.role === 'witness') return { scenes: prog, visible: [...prog, ...trav], own, travel: trav, context: [] };
  if (p.role === 'coordinator') return { scenes: prog, visible: P.moments, own, travel: trav, context: [] };
  return { scenes: prog, visible: P.moments, own, travel: trav, context: [] };
}

/* ---------------- scènes ---------------- */
export interface SceneState { kind: 'before' | 'scene' | 'travel' | 'gap' | 'after' | 'empty'; main?: Moment; also: Moment[]; next?: Moment; prev?: Moment }
export function sceneAt(v: View, t: number): SceneState {
  const sc = v.scenes; if (!sc.length) return { kind: 'empty', also: [] };
  const act = sc.filter((m) => m.start <= t && t < m.end).sort((a, b) => b.start - a.start);
  const next = sc.find((m) => m.start > t); const prev = [...sc].reverse().find((m) => m.end <= t);
  if (act.length) return { kind: 'scene', main: act[0], also: act.slice(1), next, prev };
  const tr = v.travel.find((m) => m.start <= t && t < m.end);
  if (tr) return { kind: 'travel', main: tr, also: [], next, prev };
  if (t < sc[0].start) return { kind: 'before', also: [], next: sc[0] };
  if (!next) return { kind: 'after', also: [], prev };
  return { kind: 'gap', also: [], next, prev };
}
export function span(v: View, P: PData): [number, number] {
  const all = v.visible.length ? v.visible : P.moments; if (!all.length) { const d = dayStart(P.date, P.tz); return [d + 8 * 36e5, d + 20 * 36e5]; }
  const s = Math.min(...v.scenes.concat(v.scenes.length ? [] : all).map((m) => m.start)) - 60 * 60000;
  const e = Math.max(...(v.scenes.length ? v.scenes : all).map((m) => m.end)) + 60 * 60000;
  return [s, Math.max(e, s + 4 * 36e5)];
}
export function scenePeople(P: PData, p: Persona, st: SceneState, t: number, v: View): Person[] {
  const out: Person[] = []; const add = (x?: Person) => { if (x && !out.some((o) => o.id === x.id)) out.push(x); };
  const couple = P.people.filter((x) => x.kind === 'couple'); const ids = new Set(couple.map((c) => c.id)); const m = st.main;
  add(p.subject || undefined);
  if (m && (m.resources?.some((r) => ids.has(r)) || m.attend?.length || m.ring === 'moments')) couple.forEach(add);
  if (m?.attend) {
    const near = P.people.filter((x) => x.kind === 'witness' || x.kind === 'family');
    if (m.attend.includes('all')) near.forEach(add); else for (const g of m.attend) { near.filter((x) => x.group === g).forEach(add); P.people.filter((x) => x.kind === 'guest' && x.group === g && x.photo).slice(0, 3).forEach(add); }
  }
  if (p.flags.providers) v.visible.filter((x) => (x.ring === 'providers' || x.ring === 'soundtrack') && x.start <= t && t < x.end).forEach((x) => x.participants.forEach((q) => add(P.people.find((y) => y.id === q.personId))));
  return out.sort((a, b) => Number(!!b.photo) - Number(!!a.photo)).slice(0, 10);
}
export const guestCount = (P: PData, m: Moment) => (m.attend ? P.people.filter((x) => (x.kind === 'guest' || x.kind === 'family' || x.kind === 'witness') && x.rsvp !== 'declined' && (m.attend!.includes('all') || (!!x.group && m.attend!.includes(x.group)))).length : 0);

/* ---------------- lumière ---------------- */
export interface LightWin { id: 'blueAm' | 'goldenAm' | 'goldenPm' | 'blue'; label: string; from: number; to: number; color: string }
export function lightOf(P: PData): { wins: LightWin[]; times: DayTimes } {
  const d0 = dayStart(P.date, P.tz); const times = dayTimes(d0, dayLength(d0, P.tz), P.loc.lat, P.loc.lng); const w: LightWin[] = [];
  if (times.dawn && times.sunrise) w.push({ id: 'blueAm', label: 'Heure bleue du matin', from: times.dawn, to: times.sunrise, color: '#7da2ff' });
  if (times.sunrise && times.goldenAmEnd) w.push({ id: 'goldenAm', label: 'Heure dorée du matin', from: times.sunrise, to: times.goldenAmEnd, color: '#fbbf24' });
  if (times.goldenPmStart && times.sunset) w.push({ id: 'goldenPm', label: 'Heure dorée du soir', from: times.goldenPmStart, to: times.sunset, color: '#fb923c' });
  if (times.sunset && times.dusk) w.push({ id: 'blue', label: 'Heure bleue du soir', from: times.sunset, to: times.dusk, color: '#818cf8' });
  return { wins: w, times };
}
export const elevAt = (P: PData, t: number) => sunPos(t, P.loc.lat, P.loc.lng).elev;
export function lightQuality(e: number) {
  if (e < -6) return 'nuit : lumière artificielle'; if (e < 0) return 'heure bleue, très douce'; if (e < 6) return 'lumière rasante dorée'; if (e < 20) return 'belle lumière basse';
  if (e < 45) return 'lumière douce'; return 'soleil haut : ombres dures, cherchez l’ombre';
}
export const PHASE_ADJ: Record<PhaseId, string> = { night: 'nocturne', dawn: 'd’aube', goldenAm: 'dorée', morning: 'matinale', noon: 'éclatante', afternoon: 'd’après-midi', goldenPm: 'dorée du soir', dusk: 'de crépuscule' };
const PHOTO = /photo|first look|vin d.honneur|couple|groupe/i;
export interface Advice { id: string; text: string; start?: number; end?: number }
export function photoAdvice(P: PData, vis: Moment[]): Advice[] {
  const { wins, times } = lightOf(P); const out: Advice[] = []; const T = (x: number) => fmtTime(x, P.tz, P.hour12);
  for (const m of vis.filter((x) => (x.ring || 'moments') === 'moments' && PHOTO.test(x.title))) {
    const e = elevAt(P, (m.start + m.end) / 2);
    out.push({ id: `m${m.id}`, text: `« ${m.title} » (${T(m.start)}–${T(m.end)}) : soleil à ${Math.round(e)}°, ${lightQuality(e)}.` });
  }
  const gp = wins.find((w) => w.id === 'goldenPm');
  if (gp) {
    const s = Math.max(gp.from, gp.to - 90 * 60000), e = Math.min(gp.to, s + 40 * 60000); const clash = vis.filter((m) => (m.ring || 'moments') === 'moments' && m.start < e && m.end > s);
    out.push({ id: 'gp', text: `Heure dorée du soir : ${T(gp.from)}–${T(gp.to)}. Créneau de 40 min possible à ${T(s)}${clash.length ? `, il recouvre « ${clash[0].title} »` : ', libre dans votre programme'}.`, start: s, end: e });
  }
  const ga = wins.find((w) => w.id === 'goldenAm'); if (ga) out.push({ id: 'ga', text: `Heure dorée du matin : ${T(ga.from)}–${T(ga.to)}${vis.some((m) => m.start < ga.to && m.end > ga.from) ? '.' : ' : avant le début de votre programme.'}` });
  if (times.polar) out.push({ id: 'pol', text: times.polar === 'day' ? 'Soleil de minuit : pas de coucher ce jour-là.' : 'Nuit polaire : pas de lever ce jour-là.' });
  return out;
}

/* ---------------- assistant (règles, aucune IA) ---------------- */
export interface Ctx { P: PData; t: number; persona: Persona; st: SceneState; v: View; conflicts: Conflict[]; draft?: string | null; pending?: string[]; weather: SceneId }
export type Act = { kind: 'world'; focus?: import('./world').WFocus } | { kind: 'jump'; t: number } | { kind: 'speed'; v: number } | { kind: 'play' } | { kind: 'pause' } | { kind: 'light' } | { kind: 'resolve'; conflict: Conflict } | { kind: 'photo'; start: number; end: number } | { kind: 'edit' };
export interface Insight { id: string; text: string; label?: string; act?: Act }
const mins = (ms: number) => Math.max(1, Math.round(ms / 60000));
export function narration(c: Ctx): string {
  const { P, t, st, v } = c; const T = (x: number) => fmtTime(x, P.tz, P.hour12); const e = elevAt(P, t); const ph = phaseAt(e, t, lightOf(P).times.noon);
  if (c.pending?.length) return `Ce changement pourrait modifier : ${c.pending.slice(0, 3).join(', ')}.`;
  if (c.draft) return `Brouillon « ${c.draft} » : cette version n’est pas enregistrée.`;
  if (st.kind === 'before' && st.next) return ph === 'night' ? 'Le calme avant votre journée.' : `Votre journée commence dans une lumière ${PHASE_ADJ[ph]}.`;
  const hit = c.conflicts.find((x) => x.at <= t + 20 * 60000 && (x.end ?? x.at + 15 * 60000) >= t - 10 * 60000);
  if (hit) return `Attention : ${hit.message}`;
  const nextA = v.scenes.find((m) => m.start > t && m.attend?.length && m.start - t <= 90 * 60000 && (!st.main || st.main.id !== m.id));
  if (nextA && c.persona.role !== 'guest' && c.persona.role !== 'parent') return `Vos invités arriveront dans ${mins(nextA.start - t)} min (${nextA.title}, ${T(nextA.start)}).`;
  if (st.main && (PHOTO.test(st.main.title) || c.persona.role === 'photographer')) return 'Voici le moment prévu pour vos photographies.';
  if (ph === 'goldenPm' || ph === 'goldenAm') return 'L’heure dorée est là : la lumière est idéale pour les photos.';
  if (st.kind === 'scene' && st.main) return `${st.main.title} : jusqu’à ${T(st.main.end)}.${st.next ? ` Ensuite, ${st.next.title} à ${T(st.next.start)}.` : ''}`;
  if (st.kind === 'travel' && st.main) return `En route : ${st.main.title}. Trajet simulé, arrivée vers ${T(st.main.end)}.`;
  if (st.kind === 'gap' && st.next) return `Un temps pour respirer. ${st.next.title} dans ${mins(st.next.start - t)} min.`;
  if (st.kind === 'after') return 'La journée s’achève. Elle était à vous.';
  return 'Aucun moment dans cette perspective.';
}
export function insights(c: Ctx): Insight[] {
  const { P, v } = c; const out: Insight[] = []; const T = (x: number) => fmtTime(x, P.tz, P.hour12);
  if (c.persona.flags.conflicts) c.conflicts.slice(0, 4).forEach((x) => out.push({ id: x.id, text: x.message, label: 'Proposer une solution', act: { kind: 'resolve', conflict: x } }));
  if (c.persona.flags.travel) {
    const trav = v.visible.filter((m) => m.ring === 'travel').sort((a, b) => a.start - b.start);
    for (const tr of trav) { const nx = v.scenes.find((m) => m.start >= tr.end - 1 && m.start - tr.end < 10 * 60000 && m.venueId && m.venueId === tr.toVenue); if (nx && nx.start - tr.end < 6 * 60000) out.push({ id: `tm${tr.id}`, text: `Marge de ${mins(Math.max(0, nx.start - tr.end))} min seulement entre « ${tr.title} » et « ${nx.title} » (${T(nx.start)}).`, label: 'Voir le moment', act: { kind: 'jump', t: tr.start } }); }
  }
  if (c.persona.role === 'couple' || c.persona.role === 'coordinator') {
    const gp = photoAdvice(P, v.visible).find((a) => a.id === 'gp'); if (gp?.start && gp.end) out.push({ id: 'gp', text: gp.text, label: 'Proposer ce créneau photo', act: { kind: 'photo', start: gp.start, end: gp.end } });
    const tent = P.moments.filter((m) => m.ring === 'providers' && m.status === 'tentative'); const nTent = new Set(tent.flatMap((m) => m.participants.map((p) => p.personId))).size;
    if (nTent) out.push({ id: 'tent', text: `${nTent} prestataire${nTent > 1 ? 's' : ''} avec une intervention encore provisoire.`, label: 'Modifier', act: { kind: 'edit' } });
  }
  return out;
}
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function answer(q: string, c: Ctx): { text: string; act?: Act } {
  const { P, t, st, v, persona } = c; const n = fold(q); const T = (x: number) => fmtTime(x, P.tz, P.hour12); const L = lightOf(P);
  if (/^(pause|stop|arret)/.test(n)) return { text: 'Lecture en pause.', act: { kind: 'pause' } };
  if (/^(lecture|play|reprend|continu|lance)/.test(n)) return { text: 'C’est reparti.', act: { kind: 'play' } };
  const sp = /x\s?(1|10|60|120)\b/.exec(n); if (sp) return { text: `Vitesse ×${sp[1]}.`, act: { kind: 'speed', v: +sp[1] } };
  if (/couche|lever|leve |leve$|aube|crepuscule|sunset|sunrise/.test(n)) return { text: `Lever du soleil à ${L.times.sunrise ? T(L.times.sunrise) : '—'}, coucher à ${L.times.sunset ? T(L.times.sunset) : '—'}, fin du crépuscule civil à ${L.times.dusk ? T(L.times.dusk) : '—'} (calcul solaire pour ${P.loc.name}).`, act: { kind: 'light' } };
  if (/dore|photo|lumiere/.test(n)) { const a = photoAdvice(P, v.visible); return { text: a.length ? a.map((x) => x.text).join(' ') : 'Aucun calcul de lumière disponible.', act: { kind: 'light' } }; }
  if (/conflit|probleme|souci/.test(n)) return { text: !persona.flags.conflicts ? 'Les conflits ne sont pas visibles dans cette perspective.' : c.conflicts.length ? `${c.conflicts.length} conflit${c.conflicts.length > 1 ? 's' : ''} : ${c.conflicts.slice(0, 3).map((x) => x.message).join(' ')}` : 'Aucun conflit détecté dans votre programme.' };
  if (/budget|cout|prix|combien coute/.test(n)) return { text: persona.flags.budget ? 'Le budget est consultable dans la page Budget (hors du film) : je ne l’affiche pas ici.' : 'Cette information n’est pas disponible dans cette perspective.' };
  if (/jours|reste|compte a rebours/.test(n) && !/moment/.test(n)) { const d = Math.ceil((dayStart(P.date, P.tz) - dayStart(Date.now(), P.tz)) / 864e5); return { text: d > 0 ? `Il reste ${d} jour${d > 1 ? 's' : ''} avant le grand jour.` : d === 0 ? 'C’est aujourd’hui.' : 'Le grand jour est passé.' }; }
  if (/prochain|ensuite|apres/.test(n)) return st.next ? { text: `${st.next.title} à ${T(st.next.start)} (dans ${mins(st.next.start - t)} min).`, act: { kind: 'jump', t: st.next.start } } : { text: 'Il n’y a plus rien au programme.' };
  const toks = n.split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !/quand|quelle|heure|est|cette|votre|avec|pour|dans|vais|sont|moment/.test(w));
  let best: Moment | undefined, bs = 0; for (const m of v.scenes.concat(v.visible)) { const hay = fold(`${m.title} ${m.location} ${m.description}`); const sc = toks.filter((k) => hay.includes(k.replace(/s$/, ''))).length; if (sc > bs) { bs = sc; best = m; } }
  if (best) { const vn = P.venues.find((x) => x.id === best!.venueId); return { text: `« ${best.title} » : ${T(best.start)}–${T(best.end)} (${mins(best.end - best.start)} min)${vn ? `, ${vn.name}` : ''}.`, act: { kind: 'jump', t: best.start } }; }
  if (/invit|present|qui est|monde/.test(n)) { const g = st.main ? guestCount(P, st.main) : 0; return { text: g ? `${g} personnes sont attendues pour « ${st.main!.title} ».` : `${P.people.filter((x) => x.kind === 'guest' && x.rsvp !== 'declined').length} invités sont attendus au total.` }; }
  if (/prestataire|photographe|traiteur|dj|musicien/.test(n)) { const on = v.visible.filter((m) => m.ring === 'providers' && m.start <= t && t < m.end).flatMap((m) => m.participants.map((p) => P.people.find((x) => x.id === p.personId)?.company)).filter(Boolean); return { text: persona.flags.providers ? (on.length ? `En service maintenant : ${[...new Set(on)].join(', ')}.` : 'Aucun prestataire n’intervient à cette heure.') : 'Les prestataires ne sont pas visibles dans cette perspective.' }; }
  if (/lieu|ou /.test(n) && st.main) { const vn = P.venues.find((x) => x.id === st.main!.venueId); return { text: vn ? `${vn.name}, ${vn.address}.` : 'Aucun lieu enregistré pour cette scène.' }; }
  if (/pluie|meteo|temps/.test(n)) return { text: 'La météo du film est simulée : elle n’est jamais une prévision si loin de la date. Changez-la dans « Ciel & lumière », ou testez « Et si… ».', act: { kind: 'light' } };
  return { text: 'Je réponds à partir de votre programme enregistré, sans intelligence artificielle ni service externe. Essayez : « à quelle heure est la cérémonie ? », « quand se couche le soleil ? », « y a-t-il des conflits ? », « ensuite ».' };
}

/* ---------------- Et si… : brouillons ---------------- */
export type WhatIf =
  | { kind: 'rain'; momentId: string; venueId?: string; delay: number; storm?: boolean }
  | { kind: 'delay'; momentId: string; minutes: number; mode: 'prolong' | 'shift' }
  | { kind: 'venue'; momentId: string; venueId: string }
  | { kind: 'late'; providerId: string; minutes: number }
  | { kind: 'cancel'; momentId: string }
  | { kind: 'swap'; fromId: string; toId: string }
  | { kind: 'reschedule'; momentId: string; start: number; durMin: number }
  | { kind: 'traffic'; factor: number };
export interface Draft { id: string; name: string; w: WhatIf; plan: Proposal; wx?: SceneId; notes: string[]; at: number; before: number; after: number }
let DRAFTS: Draft[] = [];
export const getDrafts = () => DRAFTS; export const setDrafts = (d: Draft[]) => { DRAFTS = d; };
export const overlay = (data: Data, plan: Proposal): Data => applyChanges(data, plan.changes);

export function buildDraft(w: WhatIf, data: Data, st: Settings): { name: string; plan: Proposal; wx?: SceneId; notes: string[] } | null {
  const W = st.wedding; if (!W) return null; const V = Object.fromEntries(W.venues.map((x) => [x.id, x])); const M = (id: string) => data.moments[id]; const ms = 60000;
  const nm = (id: string) => M(id)?.title || 'Moment';
  const ok = (name: string, plan: Proposal | null, wx?: SceneId, notes: string[] = []) => (plan ? { name, plan: { ...plan, notes: [...plan.notes, ...notes] }, wx, notes: [...plan.notes, ...notes] } : null);
  switch (w.kind) {
    case 'rain': { const m = M(w.momentId); if (!m) return null; const ops = [{ id: m.id, start: m.start + w.delay * ms, end: m.end + w.delay * ms, venueId: w.venueId }];
      return ok(`${w.storm ? 'Orage' : 'Pluie'} · ${m.title}`, chain(data, st, ops, `${w.storm ? 'Orage' : 'Pluie'} sur « ${m.title} »`), w.storm ? 'storm' : 'rain', [w.venueId ? `Repli : ${V[w.venueId]?.name}, réinstallation ${w.delay} min.` : 'Sans changement de lieu : seul le ciel change.']); }
    case 'delay': { const m = M(w.momentId); if (!m) return null; const ops = w.mode === 'prolong' ? [{ id: m.id, start: m.start, end: m.end + w.minutes * ms }] : [{ id: m.id, start: m.start + w.minutes * ms, end: m.end + w.minutes * ms }];
      return ok(`${w.mode === 'prolong' ? 'Prolongation' : 'Retard'} de ${w.minutes} min · ${m.title}`, chain(data, st, ops, `Retard de ${w.minutes} min`)); }
    case 'reschedule': { const m = M(w.momentId); if (!m) return null; return ok(`Nouvel horaire · ${m.title}`, chain(data, st, [{ id: m.id, start: w.start, end: w.start + w.durMin * ms }], 'Modification des horaires')); }
    case 'venue': {
      const m = M(w.momentId); if (!m || !V[w.venueId]) return null; const ops: { id: string; start: number; end: number; venueId?: string }[] = [{ id: m.id, start: m.start, end: m.end, venueId: w.venueId }];
      const trips = Object.values(data.moments).filter((x) => x.kind === 'travel' && x.universe === 'wedding' && x.toVenue && x.toVenue === m.venueId && x.end <= m.start + 1 && m.start - x.end < 90 * ms);
      const tripIds = new Set<string>(); const notes: string[] = [];
      for (const tr of trips) { const f = V[tr.fromVenue || '']; if (!f) continue; const d = travelMinutes(f, V[w.venueId]) * ms; ops.push({ id: tr.id, start: tr.end - d, end: tr.end }); tripIds.add(tr.id); notes.push(`Trajet recalculé : ${Math.round(d / ms)} min vers ${V[w.venueId].name} (simulé).`); }
      const p = chain(data, st, ops, `Changement de lieu : ${m.title}`);
      if (p) p.changes = p.changes.map((c) => (c.after && tripIds.has(c.id) ? { ...c, after: { ...c.after, toVenue: w.venueId, location: `${V[c.after.fromVenue || '']?.name} → ${V[w.venueId].name}` } } : c.after && c.id === m.id ? { ...c, after: { ...c.after, venueId: w.venueId, location: V[w.venueId].name } } : c));
      return ok(`Nouveau lieu · ${m.title} → ${V[w.venueId].name}`, p, undefined, notes); }
    case 'late': { const list = Object.values(data.moments).filter((x) => x.universe === 'wedding' && x.ring === 'providers' && x.participants.some((q) => q.personId === w.providerId)).sort((a, b) => a.start - b.start); const f = list[0]; if (!f) return null;
      const who = data.people[w.providerId]?.company || 'Prestataire';
      return ok(`Arrivée tardive · ${who} (+${w.minutes} min)`, chain(data, st, [{ id: f.id, start: f.start + w.minutes * ms, end: f.end }], `Arrivée tardive de ${who}`), undefined, ['Aucun message n’est envoyé au prestataire.']); }
    case 'cancel': { const m = M(w.momentId); if (!m) return null; const dep = Object.values(data.links).filter((l) => l.from === m.id || l.to === m.id).map((l) => (l.from === m.id ? `« ${nm(l.to)} » dépend de ce moment` : `Ce moment dépendait de « ${nm(l.from)} »`));
      const ch: Change = { id: m.id, before: m, after: null, tag: 'primary', reason: 'Annulation', checked: true };
      return ok(`Annulation · ${m.title}`, { title: 'Annulation', changes: [ch], notes: [], confirmPeople: [] }, undefined, dep.length ? dep : ['Aucune dépendance renseignée pour ce moment.']); }
    case 'swap': { const A = data.people[w.fromId], B = data.people[w.toId]; if (!A || !B || w.fromId === w.toId) return null;
      const changes: Change[] = Object.values(data.moments).filter((x) => x.universe === 'wedding' && (x.participants.some((q) => q.personId === w.fromId) || x.resources?.includes(w.fromId))).map((x, i) => ({
        id: x.id, before: x, after: { ...x, color: B.color, participants: x.participants.map((q) => (q.personId === w.fromId ? { ...q, personId: w.toId, rsvp: 'pending' as const } : q)), resources: (x.resources || []).map((r) => (r === w.fromId ? w.toId : r)), status: 'tentative' as const, updatedAt: Date.now() },
        tag: i === 0 ? 'primary' : 'cascade', reason: `${A.company || A.name} remplacé·e par ${B.company || B.name}`, checked: true }));
      if (!changes.length) return null; changes.forEach((c, i) => { c.tag = i === 0 ? 'primary' : 'cascade'; });
      return ok(`Prestataire · ${A.company || A.name} → ${B.company || B.name}`, { title: 'Changement de prestataire', changes, notes: [], confirmPeople: [] }, undefined, ['Aucun contrat n’est modifié ni résilié : simple brouillon de planning.', `Le budget de ${A.company || A.name} n’est pas transféré.`]); }
    case 'traffic': {
      const ops = Object.values(data.moments).filter((m) => m.universe === 'wedding' && m.kind === 'travel' && m.fromVenue && m.toVenue && V[m.fromVenue] && V[m.toVenue]).sort((a, b) => a.start - b.start).map((m) => ({ id: m.id, start: m.start, end: m.start + travelMinutes(V[m.fromVenue as string], V[m.toVenue as string], w.factor) * ms, was: m.end })).filter((o) => o.end !== o.was);
      return ok(`Trafic ${w.factor > 1 ? 'dense' : 'fluide'} (×${w.factor})`, ops.length ? chain(data, st, ops, 'Recalcul des trajets') : null, undefined, ['Durées simulées à partir de la distance, sans service de navigation.']); }
  }
}
export function finishDraft(w: WhatIf, base: ReturnType<typeof buildDraft>, data: Data, st: Settings, P: PData): Draft | null {
  if (!base) return null; const d0 = dayStart(P.date, P.tz); const win: [number, number] = [d0, d0 + WIN];
  const hard = (d: Data) => findConflicts(d, st, win[0], win[1]).filter((c) => c.hard).length;
  return { id: Math.random().toString(36).slice(2), name: base.name, w, plan: base.plan, wx: base.wx, notes: base.notes, at: Date.now(), before: hard(data), after: hard(applyChanges(data, base.plan.changes)) };
}
