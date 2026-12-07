/* Construit marqueurs et trajets d'une carte à l'instant t — commun au centre du cadran, à THE WORLD et à PREVIEW. */
import type { Venue } from './types';
import type { MMarker, MRoute } from '../components/WorldMap';
import { legEnds, legPath, mapPeople, modeOf, POS_LABEL, type WCtx } from './world';
import { along, lerp, type Route } from './worldmap';
import { sunPos, skyColors } from './astro';

export interface SceneOpts { allVenues: boolean; selVenue?: string | null; selPerson?: string | null; routed: boolean; sim: boolean; me?: { lat: number; lng: number; acc?: number | null } | null; cap?: number; dimOthers?: boolean; showPeople?: boolean; selLeg?: string | null }
export interface MapScene { markers: MMarker[]; routes: MRoute[]; focus: { lat: number; lng: number }[]; focusKey: string; night: number; gold: number; elev: number; activeVenues: Set<string> }
const first = (n: string) => n.split(' ')[0];

export function mapScene(c: WCtx, o: SceneOpts): MapScene {
  const V = c.P.venues; const act = c.view.visible.filter((m) => m.start <= c.t && c.t < m.end); const rel = new Set<string>(); const focus: { lat: number; lng: number }[] = [];
  for (const m of act) if (m.venueId) rel.add(m.venueId);
  const legsNow = act.filter((m) => m.ring === 'travel');
  const near = c.view.visible.filter((m) => m.ring === 'travel' && m.end > c.t - 20 * 60000 && m.start < c.t + 90 * 60000);
  for (const l of near) { if (l.fromVenue) rel.add(l.fromVenue); if (l.toVenue) rel.add(l.toVenue); }
  const nxt = c.view.scenes.find((m) => m.venueId && m.start > c.t && (m.ring || 'moments') === 'moments');
  if (nxt?.venueId && !rel.size) rel.add(nxt.venueId); else if (nxt?.venueId && !act.some((m) => m.venueId)) rel.add(nxt.venueId);
  const markers: MMarker[] = [];
  for (const v of V) {
    const shown = o.allVenues || rel.has(v.id) || o.selVenue === v.id; if (!shown) continue;
    markers.push({ id: `v:${v.id}`, kind: 'venue', lat: v.lat, lng: v.lng, label: v.name, color: v.color, cat: v.cat || 'other', selected: o.selVenue === v.id, dim: !!o.dimOthers && !rel.has(v.id) && o.selVenue !== v.id });
  }
  for (const id of rel) { const v = V.find((x) => x.id === id); if (v) focus.push({ lat: v.lat, lng: v.lng }); }
  const routes: MRoute[] = [];
  for (const l of near) {
    const isNow = legsNow.some((x) => x.id === l.id); const lp = legPath(l, V, o.routed); if (!lp) continue; const mode = modeOf(l);
    const col = isNow ? '#ffffff' : l.color || '#5eead4'; const prog = Math.max(0, Math.min(1, (c.t - l.start) / Math.max(1, l.end - l.start)));
    routes.push({ id: `r:${l.id}`, pts: lp.pts, kind: lp.computed ? 'computed' : 'planned', color: col, flow: isNow && o.sim, strong: isNow || o.selLeg === l.id, label: l.title, dot: isNow && o.sim ? { ...along(lp.pts, prog), color: '#5eead4' } : undefined });
    void mode; if (isNow) lp.pts.forEach(([la, ln]) => focus.push({ lat: la, lng: ln }));
  }
  if (o.selLeg && !near.some((l) => l.id === o.selLeg)) { const l = c.view.visible.find((m) => m.id === o.selLeg); const lp = l && legPath(l, V, o.routed); if (l && lp) { routes.push({ id: `r:${l.id}`, pts: lp.pts, kind: lp.computed ? 'computed' : 'planned', color: '#fff', strong: true, label: l.title }); lp.pts.forEach(([la, ln]) => focus.push({ lat: la, lng: ln })); const { a, b } = legEnds(l, V); [a, b].forEach((v) => v && !markers.some((m) => m.id === `v:${v.id}`) && markers.push({ id: `v:${v.id}`, kind: 'venue', lat: v.lat, lng: v.lng, label: v.name, color: v.color, cat: v.cat || 'other' })); } }
  if (o.showPeople !== false) {
    for (const p of mapPeople(c, o.cap ?? 6)) if (p.lat != null && p.lng != null) {
      markers.push({ id: `p:${p.id}`, kind: 'person', lat: p.lat, lng: p.lng, label: p.person?.kind === 'provider' ? p.person.company || first(p.name) : first(p.name), sub: POS_LABEL[p.state], color: p.color, photo: p.photo, initial: p.name[0]?.toUpperCase(), state: p.state, selected: o.selPerson === p.id, z: p.state === 'real' ? 5 : 0, acc: p.acc });
      if (p.state === 'real') focus.push({ lat: p.lat, lng: p.lng });
    }
  }
  if (o.me) markers.push({ id: 'me', kind: 'me', lat: o.me.lat, lng: o.me.lng, label: 'Vous', color: '#3b82f6', acc: o.me.acc });
  const ref = focus[0] || V[0] || { lat: c.P.loc.lat, lng: c.P.loc.lng }; const elev = sunPos(c.t, ref.lat, ref.lng).elev; const sky = skyColors(elev);
  const focusKey = `${[...rel].sort().join('|')}#${legsNow.map((l) => l.id).join(',')}`;
  return { markers, routes, focus, focusKey, night: sky.night, gold: Math.max(0, 1 - Math.abs(elev - 1.5) / 9), elev, activeVenues: rel };
}
export const routeLabel = (r: Route | null | undefined) => (r ? `${r.min} min · ${r.km.toFixed(1).replace('.', ',')} km` : '');
export const venueById = (V: Venue[], id?: string | null) => V.find((v) => v.id === id);
export { lerp };
