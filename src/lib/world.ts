/* THE WORLD — logique pure : temps × lieux × personnes. Une position prévue n'est jamais présentée comme une position réelle. */
import type { Data, Link, Moment, Person, Settings, TransportMode, Venue, Zone } from './types';
import { buildPData, personaOf, sceneAt, subjectsFor, viewFor, type Persona, type PData, type View } from './preview';
import { bearing, cachedRoute, cardinal, distM, fmtDist, lerp, modeLabel, along, type Route } from './worldmap';
import { dayStart, fmtTime, dur } from './tz';
import { newMoment } from './types';

export type PosState = 'real' | 'old' | 'planned' | 'confirmed' | 'unknown';
export const POS_LABEL: Record<PosState, string> = { real: 'Position réelle partagée', old: 'Position ancienne', planned: 'Lieu prévu', confirmed: 'Arrivée confirmée à la main', unknown: 'Position inconnue' };
export const POS_COLOR: Record<PosState, string> = { real: '#4ade80', old: '#fbbf24', planned: '#e2e8f0', confirmed: '#60a5fa', unknown: '#94a3b8' };
export const FRESH_MS = 3 * 60000;

export interface Shared { key: string; name: string; color: string; castId?: string; lat: number; lng: number; acc?: number | null; at: number; until: number; self: boolean; space: string; spaceName: string }
export interface PersonPos { id: string; person?: Person; name: string; color: string; photo?: string; state: PosState; lat?: number; lng?: number; venueId?: string; at?: number; moment?: Moment; leg?: Moment; progress?: number; note: string; acc?: number | null; shared?: Shared }
export interface WCtx { P: PData; persona: Persona; view: View; t: number; sim: boolean; checkins: Record<string, number>; shared: Shared[]; moments: Moment[]; now: number }

/* ---------------- données du monde (mariage ou vie) ---------------- */
export function worldP(data: Data, st: Settings, ts: number): PData | null {
  if (st.universe === 'wedding') return buildPData(data, st);
  const places = st.places || []; const d0 = dayStart(ts, st.tz);
  const moments = Object.values(data.moments).filter((m) => m.owner === 'me' && (m.universe || 'life') === 'life' && m.start >= d0 && m.start < d0 + 30 * 36e5).sort((a, b) => a.start - b.start);
  return { names: ['', ''], date: d0, tz: st.tz, hour12: st.hour12, place: places[0]?.name || '', demo: false, loc: { name: places[0]?.name || '', lat: places[0]?.lat ?? 46.6, lng: places[0]?.lng ?? 2.4 }, venues: places, groups: [], people: Object.values(data.people).filter((p) => (p.universe || 'life') === 'life'), moments, equipment: [] };
}
export const placesOf = (st: Settings): Venue[] => (st.universe === 'wedding' ? st.wedding?.venues || [] : st.places || []);

/* ---------------- déplacements ---------------- */
export function modeOf(m: Moment): TransportMode {
  if (m.mode) return m.mode; const T = m.title.toLowerCase();
  if (/navette/.test(T)) return 'shuttle'; if (/taxi/.test(T)) return 'taxi'; if (/marche|à pied/.test(T)) return 'walk'; if (/train/.test(T)) return 'train'; if (/avion|vol /.test(T)) return 'plane'; if (/covoitur/.test(T)) return 'carpool'; return 'car';
}
export function ridersOf(m: Moment, people: Person[]): string[] {
  if (m.riders?.length) return m.riders; const T = m.title.toLowerCase(); const guests = people.filter((p) => ['guest', 'family', 'witness'].includes(p.kind || '') && p.rsvp !== 'declined');
  if (/mari[ée]s/.test(T)) return people.filter((p) => p.kind === 'couple').map((p) => p.id);
  if (/navette 1/.test(T)) return guests.filter((p) => p.group === 'fam-camille').map((p) => p.id);
  if (/navette 2/.test(T)) return guests.filter((p) => p.group === 'fam-gabriel').map((p) => p.id);
  if (/navette retour/.test(T)) return guests.map((p) => p.id);
  return [];
}
export const legEnds = (m: Moment, V: Venue[]) => ({ a: V.find((v) => v.id === m.fromVenue), b: V.find((v) => v.id === m.toVenue) });
/** Géométrie d'une étape : itinéraire calculé si disponible, sinon ligne droite (prévue). */
export function legPath(m: Moment, V: Venue[], routed: boolean): { pts: [number, number][]; computed: Route | null } | null {
  const { a, b } = legEnds(m, V); if (!a || !b) return null;
  const r = routed ? cachedRoute(a, b, modeOf(m)) : null;
  return r ? { pts: r.pts, computed: r } : { pts: [[a.lat, a.lng], [b.lat, b.lng]], computed: null };
}

/* ---------------- qui est où (prévu) ---------------- */
const isGuestish = (p: Person) => ['guest', 'family', 'witness'].includes(p.kind || '');
function includes(m: Moment, p: Person, people: Person[]): boolean {
  const ring = m.ring || 'moments';
  if (ring === 'providers' || ring === 'soundtrack') return m.participants.some((q) => q.personId === p.id) || (ring === 'providers' && !!m.resources?.includes(p.id));
  if (ring === 'travel') return ridersOf(m, people).includes(p.id) || m.participants.some((q) => q.personId === p.id);
  if (p.kind === 'couple') return ring === 'moments' && (!!m.resources?.includes(p.id) || !!m.important || !m.attend?.length);
  if (p.kind === 'provider') return false;
  return isGuestish(p) && p.rsvp !== 'declined' && !!m.attend && (m.attend.includes('all') || (!!p.group && m.attend.includes(p.group)));
}
const active = (view: View, t: number) => view.visible.filter((m) => m.start <= t && t < m.end).sort((a, b) => b.start - a.start);
export function plannedFor(P: PData, view: View, t: number, p: Person): { venueId?: string; moment: Moment; leg?: boolean } | null {
  const act = active(view, t);
  const trav = act.find((m) => m.ring === 'travel' && includes(m, p, P.people)); if (trav) return { moment: trav, leg: true };
  const hit = act.find((m) => m.venueId && includes(m, p, P.people)); if (hit) return { venueId: hit.venueId, moment: hit };
  return null;
}
export function nextFor(P: PData, view: View, t: number, p: Person): Moment | null {
  return view.visible.filter((m) => m.start > t && (m.ring || 'moments') !== 'travel' && includes(m, p, P.people)).sort((a, b) => a.start - b.start)[0] || null;
}
export const ago = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return s < 45 ? `il y a ${s} s` : s < 3600 ? `il y a ${Math.round(s / 60)} min` : `il y a ${Math.round(s / 3600)} h`; };

export function personPos(c: WCtx, p: Person): PersonPos {
  const V = c.P.venues; const base = { id: p.id, person: p, name: p.name, color: p.color, photo: p.photo };
  const sh = c.shared.find((s) => s.castId === p.id && !s.self) || c.shared.find((s) => s.castId === p.id);
  if (sh) { const age = c.now - sh.at; const real = age <= FRESH_MS; return { ...base, state: real ? 'real' : 'old', lat: sh.lat, lng: sh.lng, at: sh.at, acc: sh.acc, shared: sh, note: real ? `Partagée volontairement (${sh.spaceName}) · ${ago(age)}` : `Dernière position connue ${ago(age)} · peut avoir changé` }; }
  const pl = plannedFor(c.P, c.view, c.t, p);
  if (pl?.leg) {
    const m = pl.moment; const { a, b } = legEnds(m, V); if (a && b) {
      const prog = Math.max(0, Math.min(1, (c.t - m.start) / Math.max(1, m.end - m.start)));
      const path = legPath(m, V, true); const pos = path ? along(path.pts, prog) : lerp(a, b, prog);
      return { ...base, state: 'planned', lat: pos.lat, lng: pos.lng, moment: m, leg: m, progress: prog, note: `Trajet prévu · ${m.title} · ${modeLabel(modeOf(m))} (position estimée sur le trajet, pas un GPS)` };
    }
  }
  if (pl?.venueId) {
    const v = V.find((x) => x.id === pl.venueId);
    if (v) {
      const ck = c.checkins[p.id];
      if (ck && ck <= c.t + 60000) return { ...base, state: 'confirmed', lat: v.lat, lng: v.lng, venueId: v.id, at: ck, moment: pl.moment, note: `Arrivée confirmée à ${fmtTime(ck, c.P.tz, c.P.hour12)} (déclarée à la main, pas un GPS)` };
      return { ...base, state: 'planned', lat: v.lat, lng: v.lng, venueId: v.id, moment: pl.moment, note: `Lieu prévu selon le programme : ${v.name}. Ce n’est pas une localisation réelle.` };
    }
  }
  return { ...base, state: 'unknown', note: 'Aucune position partagée et aucun lieu prévu à cette heure dans cette perspective.' };
}
/** Marqueurs : personnes clefs d'abord (portraits), invités anonymes ensuite, plafonné par lieu. */
export function mapPeople(c: WCtx, cap = 8): PersonPos[] {
  const out: PersonPos[] = []; const per: Record<string, number> = {};
  const rank = (p: Person) => ({ couple: 0, witness: 1, family: 2, provider: 3, guest: 4 })[p.kind || 'guest'] * 2 + (p.photo ? 0 : 1);
  for (const p of [...c.P.people].sort((a, b) => rank(a) - rank(b))) {
    const pp = personPos(c, p); if (pp.state === 'unknown' || pp.lat == null) continue;
    const key = pp.state === 'real' || pp.state === 'old' ? `s${p.id}` : pp.venueId || pp.leg?.id || 'x'; per[key] = (per[key] || 0) + 1;
    if (per[key] > cap && pp.state !== 'real' && pp.state !== 'old') continue; out.push(pp);
  }
  for (const s of c.shared) if (!s.castId || !c.P.people.some((p) => p.id === s.castId)) { const age = c.now - s.at; out.push({ id: `sh_${s.key}`, name: s.self ? `${s.name} (vous)` : s.name, color: s.color, state: age <= FRESH_MS ? 'real' : 'old', lat: s.lat, lng: s.lng, at: s.at, acc: s.acc, shared: s, note: `Partagée volontairement (${s.spaceName}) · ${ago(age)}` }); }
  return out;
}
export function counts(c: WCtx): Record<PosState, number> {
  const r: Record<PosState, number> = { real: 0, old: 0, planned: 0, confirmed: 0, unknown: 0 };
  for (const p of c.P.people) r[personPos(c, p).state]++; return r;
}

/* ---------------- logistique ---------------- */
export interface Departure { to: Moment; from?: Moment; fromV?: Venue; toV: Venue; dur: number | null; src: 'program' | 'route' | null; depart: number | null; mode: TransportMode; leg?: Moment; early: boolean }
export const BUFFER = 5 * 60000;
export function departures(P: PData, view: View, mode: TransportMode = 'car', role?: string): Departure[] {
  const cp = P.people.find((p) => p.kind === 'couple');
  const sc = view.scenes.filter((m) => m.venueId && ((m.ring || 'moments') === 'moments' || m.ring === 'providers') && (role !== 'couple' || !cp || (m.ring === 'providers' ? false : includes(m, cp, P.people)))).sort((a, b) => a.start - b.start); const out: Departure[] = [];
  const V = P.venues;
  for (let i = 0; i < sc.length; i++) {
    const to = sc[i]; const toV = V.find((v) => v.id === to.venueId); if (!toV) continue;
    const from = [...sc.slice(0, i)].reverse().find((m) => m.venueId && m.venueId !== to.venueId && m.start < to.start); const fromV = from ? V.find((v) => v.id === from.venueId) : undefined;
    if (!from || !fromV || from.venueId === to.venueId) continue;
    const leg = view.visible.find((m) => m.ring === 'travel' && m.toVenue === to.venueId && m.fromVenue === from.venueId && m.end <= to.start + 40 * 60000 && m.start >= from.start - 30 * 60000)
      || view.visible.find((m) => m.ring === 'travel' && m.toVenue === to.venueId && m.end <= to.start + 40 * 60000 && m.end > to.start - 3 * 36e5);
    let d: number | null = null, src: Departure['src'] = null;
    const cm = leg ? modeOf(leg) : mode; const r = cachedRoute(fromV, toV, cm);
    if (r) { d = r.min * 60000; src = 'route'; } else if (leg) { d = leg.end - leg.start; src = 'program'; }
    const depart = d != null ? to.start - d - BUFFER : null;
    out.push({ to, from, fromV, toV, dur: d, src, depart, mode: cm, leg, early: depart != null && from.end > depart + 60000 });
  }
  return out;
}
export interface Issue { id: string; text: string; momentId: string; at: number }
export function incompatibilities(P: PData, view: View, links: Link[] = []): Issue[] {
  const out: Issue[] = []; const T = (x: number) => fmtTime(x, P.tz, P.hour12); const V = P.venues; const prog = view.visible.filter((m) => (m.ring || 'moments') === 'moments' && m.venueId);
  for (const l of view.visible.filter((m) => m.ring === 'travel' && m.toVenue)) {
    const linked = links.filter((k) => k.from === l.id).map((k) => ({ m: view.visible.find((x) => x.id === k.to), gap: (k.minGap || 0) * 60000 })).filter((x): x is { m: Moment; gap: number } => !!x.m);
    const riders = ridersOf(l, P.people).map((id) => P.people.find((p) => p.id === id)).filter((p): p is Person => !!p);
    const nx = linked.length ? undefined : prog.filter((m) => m.venueId === l.toVenue && m.start >= l.start - 5 * 60000 && riders.some((p) => includes(m, p, P.people))).sort((a, b) => a.start - b.start)[0];
    for (const x of linked) if (l.end + x.gap > x.m.start) out.push({ id: `a${l.id}${x.m.id}`, momentId: l.id, at: l.end, text: `« ${l.title} » arrive à ${T(l.end)}${x.gap ? ` (marge requise ${Math.round(x.gap / 60000)} min)` : ''}, trop tard pour « ${x.m.title} » (${T(x.m.start)}).` });
    if (nx && l.end > nx.start) out.push({ id: `a${l.id}`, momentId: l.id, at: l.end, text: `« ${l.title} » arrive à ${T(l.end)}, après le début de « ${nx.title} » (${T(nx.start)}).` });
    const pv = prog.filter((m) => m.venueId === l.fromVenue && m.end > l.start + 60000 && m.start < l.start).sort((a, b) => b.start - a.start)[0];
    if (pv) out.push({ id: `d${l.id}`, momentId: l.id, at: l.start, text: `« ${l.title} » part à ${T(l.start)}, avant la fin de « ${pv.title} » (${T(pv.end)}).` });
    const { a, b } = legEnds(l, V); if (a && b) { const r = cachedRoute(a, b, modeOf(l)); if (r && r.min * 60000 > (l.end - l.start) * 1.2 + 120000) out.push({ id: `r${l.id}`, momentId: l.id, at: l.start, text: `Durée calculée de « ${l.title} » : ${r.min} min, contre ${Math.round((l.end - l.start) / 60000)} min prévues.` }); }
  }
  return out.sort((a, b) => a.at - b.at);
}

/* ---------------- scène courante, prochain lieu ---------------- */
export function nextPlace(c: WCtx, me?: { lat: number; lng: number } | null): { moment: Moment; venue: Venue; now: boolean } | null {
  const V = c.P.venues; const cur = c.view.scenes.find((m) => m.venueId && m.start <= c.t && c.t < m.end && (m.ring || 'moments') === 'moments');
  const nx = c.view.scenes.find((m) => m.venueId && m.start > c.t && (m.ring || 'moments') === 'moments');
  const cv = cur && V.find((v) => v.id === cur.venueId);
  /* en cours : on y est attendu, sauf si la position réelle montre qu'on y est déjà */
  const there = !!(me && cv && distM(me, cv) < 250);
  const pick = cur && !there ? cur : nx || cur; if (!pick) return null; const v = V.find((x) => x.id === pick.venueId); return v ? { moment: pick, venue: v, now: pick === cur } : null;
}
export const momentsAt = (venueId: string, all: Moment[]) => all.filter((m) => m.universe !== undefined || true).filter((m) => m.venueId === venueId || m.fromVenue === venueId || m.toVenue === venueId).sort((a, b) => a.start - b.start);

/* ---------------- plans : retrouver sa table, sa zone ---------------- */
export function tableZone(zones: Zone[], table: number): Zone | undefined { return zones.find((z) => z.type === 'tables' && z.table === table); }
export function zonesFor(zones: Zone[], momentIds: string[]): Zone[] { return zones.filter((z) => z.momentIds.some((id) => momentIds.includes(id))); }

/* ---------------- assistant WORLD (règles, aucun service d'IA) ---------------- */
export interface WFocus { venueId?: string; personId?: string; view?: 'map' | 'places' | 'people' | 'trips' | 'radar' | 'plans' | 'rides' | 'position' | 'assistant'; planId?: string; zoneId?: string; legId?: string; t?: number }
export interface WAns { text: string; focus?: WFocus }
export interface AskCtx extends WCtx { me: { lat: number; lng: number; at: number } | null; routing: boolean }
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function worldAnswer(q: string, c: AskCtx): WAns | null {
  const n = fold(q); const T = (x: number) => fmtTime(x, c.P.tz, c.P.hour12); const V = c.P.venues; const sub = c.persona.subject; const mins = (ms: number) => Math.max(1, Math.round(ms / 60000));
  if (/ou (sont|est|se trouvent|se trouve).*(marie|camille|gabriel|couple)|ou (est|sont) (camille|gabriel|les maries)/.test(n)) {
    const who = /camille/.test(n) ? c.P.people.filter((p) => p.name.startsWith('Camille')) : /gabriel/.test(n) ? c.P.people.filter((p) => p.name.startsWith('Gabriel')) : c.P.people.filter((p) => p.kind === 'couple');
    if (!who.length) return { text: 'Aucun couple n’est enregistré dans cet univers.' };
    const ps = who.map((p) => personPos(c, p)); const lines = ps.map((p) => {
      const nm = p.name.split(' ')[0];
      if (p.state === 'real' || p.state === 'old') { const near = V.map((v) => ({ v, d: distM(v, p as { lat: number; lng: number }) })).sort((a, b) => a.d - b.d)[0]; return `${nm} : ${POS_LABEL[p.state].toLowerCase()} ${ago(c.now - (p.at || 0))}${near && near.d < 800 ? `, à ${fmtDist(near.d)} de ${near.v.name}` : ''}.`; }
      if (p.state === 'confirmed') return `${nm} : ${POS_LABEL.confirmed.toLowerCase()} à ${T(p.at || c.t)}, ${V.find((v) => v.id === p.venueId)?.name}.`;
      if (p.state === 'planned') return `${nm} : lieu prévu selon le programme — ${p.leg ? p.leg.title : V.find((v) => v.id === p.venueId)?.name} (pas une position réelle).`;
      return `${nm} : position inconnue à cette heure dans cette perspective.`;
    });
    const first = ps.find((p) => p.venueId); return { text: lines.join(' '), focus: { personId: who[0].id, venueId: first?.venueId, view: 'map' } };
  }
  if (/ou (dois|vais).*(aller|maintenant)|prochain lieu|ou aller|ou je dois aller/.test(n)) {
    const np = nextPlace(c, c.me); if (!np) return { text: 'Rien ne vous attend ailleurs : plus de lieu prévu dans votre programme.' };
    const parts = [`${np.now ? 'Vous êtes attendu·e' : 'Votre prochain lieu'} : ${np.venue.name} — « ${np.moment.title} » à ${T(np.moment.start)}${np.moment.start > c.t ? ` (dans ${mins(np.moment.start - c.t)} min)` : ''}.`];
    if (c.me) parts.push(`Vous en êtes à ${fmtDist(distM(c.me, np.venue))} à vol d’oiseau, direction ${cardinal(bearing(c.me, np.venue))}.`); else parts.push('Votre position n’est pas connue : autorisez-la dans le radar pour obtenir la distance.');
    return { text: parts.join(' '), focus: { venueId: np.venue.id, view: 'map' } };
  }
  if (/(heure|quand).*(partir|depart)|dois.*partir|a quelle heure partir/.test(n)) {
    const nx = departures(c.P, c.view, 'car', c.persona.role).find((d) => d.to.start > c.t); if (!nx) return { text: 'Aucun déplacement à prévoir dans votre programme.' };
    if (nx.depart == null) return { text: `Pour rejoindre « ${nx.to.title} » (${T(nx.to.start)}), aucune durée de trajet n’est enregistrée. ${c.routing ? 'Ouvrez les trajets pour la calculer.' : 'Activez les itinéraires dans Réglages › Intégrations pour la calculer.'}`, focus: { view: 'trips', venueId: nx.toV.id } };
    return { text: `Départ recommandé à ${T(nx.depart)} depuis ${nx.fromV?.name} pour arriver à ${nx.toV.name} avant ${T(nx.to.start)} (${mins(nx.dur as number)} min, ${nx.src === 'route' ? 'durée calculée par un service d’itinéraires' : 'trajet prévu au programme, durée simulée'}, marge de 5 min).${nx.early ? ` Attention : cela vous fait quitter « ${nx.from?.title} » avant sa fin.` : ''}`, focus: { view: 'trips', legId: nx.leg?.id, venueId: nx.toV.id } };
  }
  if (/ma table|quelle table|ou est ma table|ou se trouve ma table|trouver.*table/.test(n)) {
    const plans = Object.values(c.P.venues.find((v) => v.planId)?.planId ? {} : {});
    void plans; const guest = sub && ['guest', 'family', 'witness'].includes(sub.kind || '') ? sub : null;
    const named = c.P.people.find((p) => isGuestish(p) && p.name.split(' ').some((w) => w.length > 2 && n.includes(fold(w))) && p.table);
    const who = named || guest; if (!who) return { text: 'Choisissez d’abord un invité (point de vue) ou donnez son nom : « où est la table de Sophie ? ».', focus: { view: 'plans' } };
    if (!who.table) return { text: `${who.name.split(' ')[0]} n’a pas encore de table attribuée.`, focus: { view: 'plans' } };
    const pv = c.P.venues.find((v) => v.planId); const nobody = c.persona.role !== 'couple' && c.persona.role !== 'coordinator' && who !== guest;
    if (nobody) return { text: 'Vous ne pouvez consulter que votre propre table dans cette perspective.' };
    return { text: `${who === guest ? 'Votre' : `La`} table${who === guest ? '' : ` de ${who.name.split(' ')[0]}`} : n° ${who.table}. Je l’ouvre sur le plan du lieu (plan intérieur, distinct de la carte GPS).`, focus: { view: 'plans', planId: pv?.planId, zoneId: `z_t${who.table}`, venueId: pv?.id } };
  }
  if (/install|mon materiel|ma zone|ou mettre|ou poser/.test(n)) {
    if (!sub || sub.kind !== 'provider') return { text: 'Choisissez un point de vue prestataire (photographe, musicien, traiteur…) pour retrouver votre zone d’installation.', focus: { view: 'plans' } };
    const mine = c.view.scenes.filter((m) => m.start >= c.t - 3 * 36e5 || true).sort((a, b) => a.start - b.start); const pv = c.P.venues.find((v) => v.planId);
    return { text: `${sub.company || sub.name} : ${mine.slice(0, 3).map((m) => `${T(m.start)} « ${m.title} »`).join(' · ')}. Les zones concernées sont mises en évidence sur le plan.`, focus: { view: 'plans', planId: pv?.planId, venueId: pv?.id } };
  }
  if (/navette/.test(n)) {
    const legs = c.view.visible.filter((m) => m.ring === 'travel' && modeOf(m) === 'shuttle').sort((a, b) => a.start - b.start); if (!legs.length) return { text: 'Aucune navette n’est visible dans cette perspective.' };
    const mine = sub ? legs.filter((m) => ridersOf(m, c.P.people).includes(sub.id)) : []; const pick = (mine.length ? mine : legs).find((m) => m.end > c.t) || (mine.length ? mine : legs)[0];
    const { a, b } = legEnds(pick, c.P.venues);
    return { text: `${mine.length ? 'Votre navette' : 'Navette'} : « ${pick.title} », départ ${T(pick.start)} de ${a?.name || '—'} vers ${b?.name || '—'}, arrivée prévue ${T(pick.end)} (durée simulée).${mine.length ? '' : ' Choisissez votre point de vue pour voir celle qui vous concerne.'}`, focus: { view: 'trips', legId: pick.id } };
  }
  if (/radar|autour de moi|a proximite|pres de moi/.test(n)) return { text: c.me ? 'J’ouvre le radar.' : 'J’ouvre le radar. Il a besoin de votre position (réelle) : autorisez-la, sinon aucune distance n’est affichée.', focus: { view: 'radar' } };
  if (/covoitur|place.*voiture|proposer.*place/.test(n)) return { text: 'Les covoiturages se proposent entre membres d’un espace partagé, avec acceptation mutuelle.', focus: { view: 'rides' } };
  const toks = n.split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !/quel|quelle|adresse|situe|trouve|lieu|heure|moment/.test(w));
  if (/adresse|ou est|ou se trouve|situe|lieu de/.test(n) && toks.length) { const v = V.find((x) => toks.some((w) => fold(x.name + ' ' + x.kind).includes(w.replace(/s$/, '')))); if (v) return { text: `${v.name} : ${v.address}${v.hours ? ` · ${v.hours}` : ''}.`, focus: { venueId: v.id, view: 'map' } }; }
  return null;
}

/* helpers d'initialisation pour le monde */
export { personaOf, subjectsFor, viewFor, sceneAt, newMoment, dur, along, lerp };
