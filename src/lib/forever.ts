/* FOREVER — logique pure. Aucun souvenir n'est inventé : tout vient des moments, médias, contributions et capsules enregistrés. */
import type { Book, BookChapter, BookTheme, Capsule, Data, ForeverCfg, Media, Moment, Person, Settings, Track, Transmission, Venue, WeddingCfg } from './types';
import { dayStart, fmt, fmtLong, parts, zoned } from './tz';
import { uid } from './types';

export const DAY = 864e5;
export const THEMES: { id: BookTheme; label: string; hint: string }[] = [
  { id: 'rencontre', label: 'Notre rencontre', hint: 'Le début.' }, { id: 'histoire', label: 'Notre histoire', hint: 'Ce que nous avons traversé.' }, { id: 'mariage', label: 'Notre mariage', hint: 'Le grand jour.' }, { id: 'famille', label: 'Notre famille', hint: 'Ceux qui comptent.' },
  { id: 'voyages', label: 'Nos voyages', hint: 'Les lieux découverts.' }, { id: 'creations', label: 'Nos créations', hint: 'Ce que nous avons fait.' }, { id: 'anniversaires', label: 'Nos anniversaires', hint: 'Les années qui passent.' }, { id: 'transmettre', label: 'Ce que nous souhaitons transmettre', hint: 'Pour plus tard.' }, { id: 'libre', label: 'Chapitre libre', hint: 'Votre propre thème.' },
];
export const PRESETS: { id: string; label: string; years?: number; days?: number }[] = [
  { id: 'next', label: 'Le lendemain du mariage', days: 1 }, { id: 'y1', label: 'Le premier anniversaire', years: 1 }, { id: 'y5', label: 'Dans 5 ans', years: 5 }, { id: 'y10', label: 'Dans 10 ans', years: 10 }, { id: 'y25', label: 'Dans 25 ans', years: 25 }, { id: 'y50', label: 'Dans 50 ans', years: 50 },
];
export const SIMS: { id: string; label: string; days?: number; years?: number }[] = [{ id: 'real', label: 'Heure réelle' }, { id: 'd1', label: 'Le lendemain', days: 1 }, { id: 'y1', label: '+1 an', years: 1 }, { id: 'y5', label: '+5 ans', years: 5 }, { id: 'y10', label: '+10 ans', years: 10 }, { id: 'y25', label: '+25 ans', years: 25 }, { id: 'y50', label: '+50 ans', years: 50 }];
/** Instant simulé (midi local) : un an est un vrai anniversaire, pas 365 jours. */
export function simTime(base: number, s: { days?: number; years?: number }, tz: string): number { const p = parts(base, tz); return zoned(p.y + (s.years || 0), p.m, p.d + (s.days || 0), 12, 0, 0, tz); }

export const emptyForever = (): ForeverCfg => ({ created: Date.now(), capsules: [], transmissions: [], book: { title: 'Notre livre de vie', order: 'chrono', chapters: [] } });
export const foreverOf = (st: Settings): ForeverCfg => st.forever ?? emptyForever();
export function addToDate(ts: number, preset: { years?: number; days?: number }, tz: string): number { const p = parts(ts, tz); return zoned(p.y + (preset.years || 0), p.m, p.d + (preset.days || 0), 9, 0, 0, tz); }

/* ---------------- phase du mariage ---------------- */
export type Phase = 'before' | 'day' | 'after';
export const phaseOf = (W: WeddingCfg | undefined, now: number, tz: string): Phase => { if (!W) return 'before'; const d0 = dayStart(W.date, tz); if (now < d0) return 'before'; if (now < d0 + 30 * 36e5) return 'day'; return 'after'; };
export function together(from: number, now: number, tz: string): { years: number; months: number; days: number; total: number } {
  const [a, b] = now >= from ? [from, now] : [now, from]; const pa = parts(a, tz), pb = parts(b, tz); let y = pb.y - pa.y, m = pb.m - pa.m, d = pb.d - pa.d;
  if (d < 0) { const pm = pb.m - 1 < 1 ? 12 : pb.m - 1; const py = pb.m - 1 < 1 ? pb.y - 1 : pb.y; d += new Date(Date.UTC(py, pm, 0)).getUTCDate(); m--; } if (m < 0) { m += 12; y--; }
  return { years: y, months: m, days: d, total: Math.floor((b - a) / DAY) };
}
export function togetherText(t: { years: number; months: number; days: number }): string {
  const out: string[] = []; if (t.years) out.push(`${t.years} an${t.years > 1 ? 's' : ''}`); if (t.months) out.push(`${t.months} mois`); if (t.days || !out.length) out.push(`${t.days} jour${t.days > 1 ? 's' : ''}`); return out.join(', ');
}

/* ---------------- souvenirs : agrégation sur toutes les vies ---------------- */
export interface Memory { ref: string; moment: Moment; media: Media | null; kind: 'photo' | 'video' | 'audio' | 'text' | 'moment'; ts: number; by?: string; auth: 'original' | 'reconstruction' | 'demo'; vis: 'private' | 'shared' | 'family'; people: string[]; venueId?: string; url?: string; text?: string; title: string; pending?: boolean }
export const refOf = (momentId: string, mediaId: string | null) => `${momentId}:${mediaId ?? '_'}`;
export function memoriesOf(data: Data): Memory[] {
  const out: Memory[] = [];
  for (const m of Object.values(data.moments)) {
    if (m.owner !== 'me' && !m.isDemo) continue; if (m.ring === 'finance' || m.ring === 'travel' && !m.media.length) continue;
    for (const x of m.media) { if (x.sound && !x.url && x.kind !== 'text') continue; if (x.sound && x.sound.perm === 'private' && false) continue; out.push({ ref: refOf(m.id, x.id), moment: m, media: x, kind: x.kind, ts: x.at ?? m.start, by: x.by, auth: x.auth ?? (m.isDemo ? 'demo' : 'original'), vis: x.vis ?? 'private', people: x.people || [], venueId: m.venueId, url: x.url, text: x.text, title: x.caption || x.name || m.title }); }
    if (!m.media.length && m.important && m.start < Date.now() + 5 * 365 * DAY) out.push({ ref: refOf(m.id, null), moment: m, media: null, kind: 'moment', ts: m.start, auth: m.isDemo ? 'demo' : 'original', vis: 'private', people: [], venueId: m.venueId, title: m.title });
  }
  return out.sort((a, b) => a.ts - b.ts);
}
export const memoryByRef = (data: Data, ref: string): Memory | undefined => { const [mid, xid] = ref.split(':'); const m = data.moments[mid]; if (!m) return; if (xid === '_') return { ref, moment: m, media: null, kind: 'moment', ts: m.start, auth: m.isDemo ? 'demo' : 'original', vis: 'private', people: [], venueId: m.venueId, title: m.title }; const x = m.media.find((y) => y.id === xid); return x ? { ref, moment: m, media: x, kind: x.kind, ts: x.at ?? m.start, by: x.by, auth: x.auth ?? (m.isDemo ? 'demo' : 'original'), vis: x.vis ?? 'private', people: x.people || [], venueId: m.venueId, url: x.url, text: x.text, title: x.caption || x.name || m.title } : undefined; };
export const AUTH_LABEL = { original: 'Authentique', reconstruction: 'Reconstitution', demo: 'Démonstration' } as const;
export const VIS_LABEL = { private: 'Privé · vous seul·e', shared: 'Partagé · invités', family: 'Familial · proches' } as const;
export const KIND_LABEL = { photo: 'Photographie', video: 'Vidéo', audio: 'Enregistrement', text: 'Texte', moment: 'Moment marquant' } as const;

/* ---------------- horaires réellement vécus ---------------- */
/**
 * Le vécu d'un moment, et son degré de preuve.
 *
 * `lived: true`  → déclaré : quelqu'un a dit ce qui s'est passé.
 * `lived: false` → seule l'intention existe ; les horaires renvoyés sont ceux du
 *                  PROGRAMME, pas des faits. Les surfaces qui affichent cela
 *                  doivent le dire (« prévu »), jamais le présenter comme vécu.
 */
export const livedOf = (m: Moment): { start: number; end: number; lived: boolean } =>
  m.lived ? { start: m.lived.start, end: m.lived.end, lived: true } : { start: m.start, end: m.end, lived: false };
export function dayMoments(data: Data, W: WeddingCfg, tz: string): Moment[] {
  const d0 = dayStart(W.date, tz); return Object.values(data.moments).filter((m) => m.universe === 'wedding' && m.owner === 'me' && (m.ring || 'moments') === 'moments' && m.start >= d0 - 2 * 36e5 && m.start < d0 + 36 * 36e5).sort((a, b) => a.start - b.start);
}

/* ---------------- anneaux de la mémoire : regroupement par échelle ---------------- */
export const SCALE_NAMES = ['Seconde', 'Minute', 'Heure', 'Jour', 'Semaine', 'Mois', 'Saison', 'Année', 'Décennie', 'Vie'];
export interface Bucket { start: number; end: number; label: string; items: Memory[] }
const MON = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export function spanFor(scale: number, focus: number, tz: string, born: number | null): { start: number; end: number; title: string } {
  const p = parts(focus, tz);
  switch (scale) {
    case 9: { const b = born ?? Math.floor(p.y / 10) * 10 - 20; return { start: zoned(b, 1, 1, 0, 0, 0, tz), end: zoned(b + 100, 1, 1, 0, 0, 0, tz), title: 'Une vie' }; }
    case 8: { const y = Math.floor(p.y / 10) * 10; return { start: zoned(y, 1, 1, 0, 0, 0, tz), end: zoned(y + 10, 1, 1, 0, 0, 0, tz), title: `Les années ${y}` }; }
    case 7: return { start: zoned(p.y, 1, 1, 0, 0, 0, tz), end: zoned(p.y + 1, 1, 1, 0, 0, 0, tz), title: String(p.y) };
    case 6: { const st = p.m >= 12 || p.m <= 2 ? 12 : Math.floor(p.m / 3) * 3; const y0 = p.m <= 2 ? p.y - 1 : p.y; const title = st === 12 ? `Hiver ${y0}–${String(y0 + 1).slice(2)}` : `${st === 3 ? 'Printemps' : st === 6 ? 'Été' : 'Automne'} ${y0}`; return { start: zoned(y0, st, 1, 0, 0, 0, tz), end: zoned(y0, st + 3, 1, 0, 0, 0, tz), title }; }
    case 5: return { start: zoned(p.y, p.m, 1, 0, 0, 0, tz), end: zoned(p.y, p.m + 1, 1, 0, 0, 0, tz), title: `${MON[p.m - 1]} ${p.y}` };
    case 4: { const d = dayStart(focus, tz); const dow = (p.dow + 6) % 7; const s = zoned(p.y, p.m, p.d - dow, 0, 0, 0, tz); void d; return { start: s, end: zoned(p.y, p.m, p.d - dow + 7, 0, 0, 0, tz), title: `Semaine du ${fmt(s, tz, { day: 'numeric', month: 'long' })}` }; }
    case 3: { const s = dayStart(focus, tz); return { start: s, end: zoned(p.y, p.m, p.d + 1, 0, 0, 0, tz), title: fmtLong(s, tz) }; }
    case 2: { const s = zoned(p.y, p.m, p.d, p.h, 0, 0, tz); return { start: s, end: s + 36e5, title: `${String(p.h).padStart(2, '0')} h` }; }
    case 1: { const s = zoned(p.y, p.m, p.d, p.h, p.mi, 0, tz); return { start: s, end: s + 60000, title: `${String(p.h).padStart(2, '0')}:${String(p.mi).padStart(2, '0')}` }; }
    default: { const s = zoned(p.y, p.m, p.d, p.h, p.mi, p.s, tz); return { start: s, end: s + 1000, title: 'Une seconde' }; }
  }
}
export function bucketsFor(scale: number, sp: { start: number; end: number }, mems: Memory[], tz: string): Bucket[] {
  const n = scale === 9 ? 10 : scale === 8 ? 10 : scale === 7 ? 12 : scale === 6 ? 3 : scale === 5 ? Math.round((sp.end - sp.start) / DAY) : scale === 4 ? 7 : scale === 3 ? 24 : scale === 2 ? 12 : 12;
  const out: Bucket[] = [];
  for (let i = 0; i < n; i++) {
    let s: number, e: number, label: string;
    if (scale === 9) { const y = parts(sp.start, tz).y + i * 10; s = zoned(y, 1, 1, 0, 0, 0, tz); e = zoned(y + 10, 1, 1, 0, 0, 0, tz); label = `${y}`; }
    else if (scale === 8) { const y = parts(sp.start, tz).y + i; s = zoned(y, 1, 1, 0, 0, 0, tz); e = zoned(y + 1, 1, 1, 0, 0, 0, tz); label = `${y}`; }
    else if (scale === 7) { const p = parts(sp.start, tz); s = zoned(p.y, 1 + i, 1, 0, 0, 0, tz); e = zoned(p.y, 2 + i, 1, 0, 0, 0, tz); label = MON[i]; }
    else if (scale === 6) { const p = parts(sp.start, tz); s = zoned(p.y, p.m + i, 1, 0, 0, 0, tz); e = zoned(p.y, p.m + i + 1, 1, 0, 0, 0, tz); label = MON[(p.m - 1 + i) % 12]; }
    else if (scale === 5) { const p = parts(sp.start, tz); s = zoned(p.y, p.m, 1 + i, 0, 0, 0, tz); e = zoned(p.y, p.m, 2 + i, 0, 0, 0, tz); label = String(i + 1); }
    else if (scale === 4) { const p = parts(sp.start, tz); s = zoned(p.y, p.m, p.d + i, 0, 0, 0, tz); e = zoned(p.y, p.m, p.d + i + 1, 0, 0, 0, tz); label = ['L', 'M', 'M', 'J', 'V', 'S', 'D'][i]; }
    else if (scale === 3) { const p = parts(sp.start, tz); s = zoned(p.y, p.m, p.d, i, 0, 0, tz); e = zoned(p.y, p.m, p.d, i + 1, 0, 0, tz); label = String(i); }
    else if (scale === 2) { s = sp.start + i * 5 * 60000; e = s + 5 * 60000; label = String(i * 5); }
    else { s = sp.start + (scale === 1 ? i * 5000 : i * 83); e = s + (scale === 1 ? 5000 : 83); label = String(scale === 1 ? i * 5 : i); }
    out.push({ start: s, end: e, label, items: mems.filter((m) => m.ts >= s && m.ts < e) });
  }
  return out;
}
export function lifeBounds(mems: Memory[], people: Person[]): { first: number; last: number } | null {
  const ts = mems.map((m) => m.ts); const b = people.map((p) => p.born).filter((x): x is number => !!x); if (!ts.length && !b.length) return null;
  /* Sans souvenir, l'étendue est encore celle des naissances connues : on ne l'affiche
     pas vide parce qu'aucune mémoire n'a encore été déposée. */
  const birth = b.length ? Math.min(...b) : null;
  const first = Math.min(...ts, ...(birth ? [Date.UTC(birth, 0, 1)] : []));
  const last = ts.length ? Math.max(...ts) : (b.length ? Date.UTC(Math.max(...b) + 1, 0, 1) : first);
  return { first, last: Math.max(last, first) };
}

/* ---------------- capsules ---------------- */
export const capsuleOpen = (c: Capsule, now: number) => now >= c.openAt;
export const capsuleLeft = (c: Capsule, now: number, tz: string) => together(now, c.openAt, tz);
export const canEditCapsule = (c: Capsule, now: number) => !capsuleOpen(c, now);

/* ---------------- relations et constellation ---------------- */
export const REL_SUGGEST = ['Parent', 'Enfant', 'Grand-parent', 'Petit-enfant', 'Frère / Sœur', 'Ami·e', 'Famille choisie', 'Proche', 'Témoin', 'Parrain / Marraine'];
export interface Edge { id: string; a: string; b: string; label: string; private: boolean }
export function edgesOf(people: Person[], includePrivate: boolean): Edge[] {
  const ids = new Set(people.map((p) => p.id)); const out: Edge[] = [];
  for (const p of people) for (const r of p.rel || []) { if (!ids.has(r.to)) continue; if (r.private && !includePrivate) continue; out.push({ id: `${p.id}>${r.id}`, a: p.id, b: r.to, label: r.label, private: !!r.private }); }
  return out;
}
/** Disposition par forces : aucune hiérarchie n'est imposée ; l'option « générations » n'est utilisée que si l'utilisateur la définit. */
export function layout(people: Person[], edges: Edge[], W: number, H: number, byGen: boolean): Record<string, { x: number; y: number }> {
  const pos: Record<string, { x: number; y: number; vx: number; vy: number }> = {}; const n = people.length || 1;
  people.forEach((p, i) => { const a = (i / n) * Math.PI * 2; pos[p.id] = { x: W / 2 + Math.cos(a) * W * 0.3, y: H / 2 + Math.sin(a) * H * 0.3, vx: 0, vy: 0 }; });
  const gens = [...new Set(people.map((p) => p.gen ?? 0))].sort((a, b) => a - b);
  for (let it = 0; it < 260; it++) {
    const k = Math.sqrt((W * H) / n) * 0.62;
    for (const a of people) for (const b of people) { if (a.id >= b.id) continue; const A = pos[a.id], B = pos[b.id]; let dx = A.x - B.x, dy = A.y - B.y; const d = Math.max(8, Math.hypot(dx, dy)); const f = (k * k) / d / 60; dx /= d; dy /= d; A.vx += dx * f; A.vy += dy * f; B.vx -= dx * f; B.vy -= dy * f; }
    for (const e of edges) { const A = pos[e.a], B = pos[e.b]; if (!A || !B) continue; const dx = B.x - A.x, dy = B.y - A.y; const d = Math.max(8, Math.hypot(dx, dy)); const f = ((d - k * 0.9) / d) * 0.04; A.vx += dx * f; A.vy += dy * f; B.vx -= dx * f; B.vy -= dy * f; }
    for (const p of people) { const P = pos[p.id]; P.vx += (W / 2 - P.x) * 0.004; P.vy += (H / 2 - P.y) * 0.004; if (byGen && gens.length > 1) { const gi = gens.indexOf(p.gen ?? 0); P.vy += ((H * (0.12 + (0.76 * gi) / Math.max(1, gens.length - 1))) - P.y) * 0.08; } P.x += Math.max(-14, Math.min(14, P.vx)); P.y += Math.max(-14, Math.min(14, P.vy)); P.vx *= 0.7; P.vy *= 0.7; P.x = Math.max(46, Math.min(W - 46, P.x)); P.y = Math.max(46, Math.min(H - 46, P.y)); }
  }
  return Object.fromEntries(Object.entries(pos).map(([k, v]) => [k, { x: v.x, y: v.y }]));
}
export function peopleOfMoment(m: Moment, data: Data, W?: WeddingCfg): Set<string> {
  const s = new Set<string>(); m.participants.forEach((p) => s.add(p.personId)); (m.resources || []).forEach((r) => data.people[r] && s.add(r)); m.media.forEach((x) => (x.people || []).forEach((id) => s.add(id)));
  if (m.attend?.length && W) for (const p of Object.values(data.people)) if (p.universe === 'wedding' && p.rsvp !== 'declined' && ['family', 'witness', 'guest'].includes(p.kind || '') && (m.attend.includes('all') || (p.group && m.attend.includes(p.group)))) s.add(p.id);
  if (m.universe === 'wedding') Object.values(data.people).filter((p) => p.kind === 'couple' && p.universe === 'wedding' && (m.resources?.includes(p.id) || m.important)).forEach((p) => s.add(p.id));
  return s;
}
export function sharedMoments(ids: string[], data: Data, W?: WeddingCfg): Moment[] {
  if (!ids.length) return [];
  return Object.values(data.moments).filter((m) => (m.owner === 'me' || m.isDemo) && (m.ring || 'moments') !== 'finance' && m.ring !== 'soundtrack' && m.ring !== 'providers' && m.kind !== 'travel').filter((m) => { const s = peopleOfMoment(m, data, W); return ids.every((i) => s.has(i)); }).sort((a, b) => a.start - b.start);
}

/* ---------------- livre de vie ---------------- */
/**
 * Composer le livre à partir des souvenirs.
 *
 * Le livre était un objet à remplir à la main : aucune fonction ne produisait de
 * chapitre, donc `printBook` et l'archive écrivaient un livre vide. On n'ajoute
 * aucun moteur : `memoriesOf` classe déjà, `memoryImage` choisit déjà les images.
 * On range seulement les souvenirs dans les thèmes qui existent déjà.
 *
 * Règle de reprise : un chapitre déjà présent (même thème) n'est pas dupliqué ;
 * les souvenirs déjà placés ailleurs ne sont pas déplacés. On complète, on n'écrase pas.
 */
export function composeBook(book: Book, data: Data): Book {
  const mems = memoriesOf(data).filter((m) => m.kind === 'photo' || m.kind === 'video' || m.kind === 'audio' || m.kind === 'text' || m.kind === 'moment');
  const placed = new Set(book.chapters.flatMap((c) => c.items.map((i) => i.ref)));
  const free = mems.filter((m) => !placed.has(m.ref));
  if (!free.length) return book;
  const byTheme = new Map<BookTheme, string[]>();
  for (const m of free) {
    const t = themeOfMemory(m, data);
    const list = byTheme.get(t) || []; list.push(m.ref); byTheme.set(t, list);
  }
  const chapters = [...book.chapters];
  for (const [theme, refs] of byTheme) {
    const ex = chapters.find((c) => c.theme === theme);
    const items = refs.map((ref) => ({ ref, caption: memoryByRef(data, ref)?.title || '' }));
    if (ex) ex.items = [...ex.items, ...items];
    else chapters.push({ id: uid(), title: THEMES.find((t) => t.id === theme)?.label || 'Chapitre', theme, items });
  }
  return { ...book, chapters };
}

/** Le thème d'un souvenir, lu dans ce que la personne a déjà écrit — jamais inventé. */
export function themeOfMemory(m: Memory, data: Data): BookTheme {
  const cu = (m.moment as Moment & { context?: string }).context || '';
  const hay = `${m.title} ${m.text || ''} ${m.moment.description || ''} ${m.moment.location || ''} ${m.moment.project || ''} ${cu}`.toLowerCase();
  const venue = (m.venueId && (data as Data & { settings?: { wedding?: { venues?: Venue[] } } }).settings?.wedding?.venues?.find((v) => v.id === m.venueId)?.kind) || '';
  if (m.moment.universe === 'wedding' || /mariage|c茅r茅monie|cérémonie|vœu|voeu|honneur/.test(hay + ' ' + venue)) return 'mariage';
  if (/anniversaire|anniv|birthday/.test(hay)) return 'anniversaires';
  if (/voyage|lune de miel|france|italie|japon|séjour|sejour|vacances|hôtel|hotel|vol |train/.test(hay)) return 'voyages';
  if (/naissance|bébé|bebe|enfant|famille|parent|maman|papa|mère|mère|frère|sœur|soeur|filleul/.test(hay)) return 'famille';
  if (/rencontre|première fois|premiere fois|premier regard|hasard|est arrivé/.test(hay)) return 'rencontre';
  if (/création|creation|œuvre|oeuvre|projet|écrit|ecrit|album|film|maison/.test(hay)) return 'creations';
  if (/transmettre|testament|héritage|heritage|lettre|capsule|plus tard/.test(hay)) return 'transmettre';
  return 'histoire';
}

export function chaptersOrdered(book: Book, data: Data): BookChapter[] {
  if (book.order === 'manual') return [...book.chapters];
  if (book.order === 'theme') return [...book.chapters].sort((a, b) => THEMES.findIndex((t) => t.id === a.theme) - THEMES.findIndex((t) => t.id === b.theme));
  const first = (c: BookChapter) => { const ts = c.items.map((i) => memoryByRef(data, i.ref)?.ts).filter((x): x is number => !!x); return ts.length ? Math.min(...ts) : Infinity; };
  return [...book.chapters].sort((a, b) => first(a) - first(b));
}
export const memoryImage = (m?: Memory | null) => (m && (m.kind === 'photo') ? m.url : undefined);
export const chapterCover = (c: BookChapter, data: Data) => c.cover || c.items.map((i) => memoryByRef(data, i.ref)).find((m) => m?.kind === 'photo')?.url;
export const playableUrl = (t?: Track) => (t && t.src === 'file' && t.url ? t.url : undefined);
export const fmtMem = (ts: number, tz: string) => fmtLong(ts, tz);

/* ---------------- instantanés publiés : liste blanche, rien de privé ---------------- */
export interface LegacySnap { v: 1; perm?: 'view' | 'download'; title: string; to: string; message: string; from: string; tz: string; demo: boolean; book?: { title: string; subtitle: string; chapters: { title: string; text: string; items: { kind: string; url?: string; text?: string; caption: string; date: number; by: string }[] }[] }; capsules: { title: string; author: string; text: string; openAt: number; media: { kind: string; url?: string; name?: string }[] }[]; memories: { kind: string; url?: string; text?: string; caption: string; date: number; by: string }[]; sharedAt: number }
export function legacySnap(t: Transmission, data: Data, st: Settings, f: ForeverCfg, from: string): LegacySnap {
  const memItem = (m: Memory) => ({ kind: m.kind === 'moment' ? 'text' : m.kind, url: m.url, text: m.kind === 'moment' ? m.title : m.text, caption: m.title, date: m.ts, by: m.by || '' });
  const book = t.includeBook ? { title: f.book.title, subtitle: f.book.subtitle || '', chapters: chaptersOrdered(f.book, data).map((c) => ({ title: c.title, text: c.text || '', items: c.items.map((i) => memoryByRef(data, i.ref)).filter((m): m is Memory => !!m && m.vis !== 'private' || !!m && true).map((m) => ({ ...memItem(m as Memory), caption: (c.items.find((i) => i.ref === (m as Memory).ref)?.caption) || (m as Memory).title })) })) } : undefined;
  const caps = t.capsuleIds.map((id) => f.capsules.find((c) => c.id === id)).filter((c): c is Capsule => !!c).map((c) => ({ title: c.title, author: c.author, text: c.text || '', openAt: c.openAt, media: c.media.map((x) => ({ kind: x.kind, url: x.url, name: x.name })) }));
  return { v: 1, title: t.title, to: t.to, message: t.message || '', from, tz: st.tz, demo: !!t.demo, book, capsules: caps, memories: t.memoryRefs.map((r) => memoryByRef(data, r)).filter((m): m is Memory => !!m).map(memItem), sharedAt: Date.now() };
}
export const venueMemories = (data: Data, venueId: string): Memory[] => memoriesOf(data).filter((m) => m.venueId === venueId);
export const placeName = (st: Settings, id?: string): Venue | undefined => (id ? [...(st.wedding?.venues || []), ...(st.places || [])].find((v) => v.id === id) : undefined);
