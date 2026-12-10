/* DREAM — logique pure : tout vient des données communes (moments, personnes, lieux, musiques). Rien n'est inventé. */
import type { Data, DreamCfg, DreamPoster, Milestone, MiniSite, Moment, Person, PosterStyle, Settings, SiteSection, Track, Venue, WeddingCfg } from './types';
import { dayStart, fmtLong, fmtTime, parts, zoned } from './tz';
import { cuesOf, playableTrack } from './soundtrack';

export const POSTER_STYLES: { id: PosterStyle; label: string; desc: string }[] = [
  { id: 'floral', label: 'Romantique floral', desc: 'Pivoines, lumière douce, typographie claire.' },
  { id: 'cinema', label: 'Cinéma contemporain', desc: 'Affiche de film : bandes noires, majuscules larges.' },
  { id: 'editorial', label: 'Éditorial de luxe', desc: 'Papier ivoire, filets fins, élégance de magazine.' },
  { id: 'med', label: 'Univers méditerranéen', desc: 'Mer, pierre blanche, lumière dorée.' },
  { id: 'wild', label: 'Nature sauvage', desc: 'Forêts, brume et montagnes à l’aube.' },
  { id: 'stars', label: 'Ciel étoilé', desc: 'Nuit profonde, lune et étoiles.' },
  { id: 'white', label: 'Minimalisme blanc', desc: 'Blanc pur, trait fin, silence.' },
  { id: 'world', label: 'Voyage autour du monde', desc: 'Globe, méridiens et routes.' },
];
export const DEFAULT_SECTIONS: Record<SiteSection, boolean> = { poster: true, couple: true, countdown: true, program: false, info: true, venues: false, rsvp: true, photos: false, music: false, messages: false, contrib: false };
export const DEFAULT_MILESTONES: Milestone[] = [{ id: 'm365', days: 365, label: 'J-365', on: true }, { id: 'm100', days: 100, label: 'J-100', on: true }, { id: 'm30', days: 30, label: 'J-30', on: true }, { id: 'm7', days: 7, label: 'J-7', on: true }, { id: 'm1', days: 1, label: 'J-1', on: true }, { id: 'm0', days: 0, label: 'JOUR J', on: true }];
export const milestoneLabel = (days: number) => (days === 0 ? 'JOUR J' : `J-${days}`);

export function fmtDateText(date: number, tz: string) { return fmtLong(date, tz); }
export function defaultPoster(names: [string, string], date: number, known: boolean, place: string, tz: string, demo?: boolean): DreamPoster {
  void names;
  return { style: 'floral', title: 'Le mariage de', tagline: 'Ce n’est pas simplement un mariage. C’est une histoire qui prend vie.', dateText: known ? fmtDateText(date, tz) : 'Date à définir', placeText: place || undefined, layout: 'center', portraits: true, shade: 0.28, photo: demo ? '/demo/fiancailles.jpg' : undefined };
}
export function defaultDream(names: [string, string], date: number, known: boolean, place: string, tz: string, demo?: boolean): DreamCfg {
  return {
    created: Date.now(), dateKnown: known, place, poster: defaultPoster(names, date, known, place, tz, demo), milestones: DEFAULT_MILESTONES.map((m) => ({ ...m })), chapters: {}, asked: {}, demo,
    mini: { mode: 'private', sections: { ...DEFAULT_SECTIONS }, momentIds: [], venueIds: [], photos: demo ? ['/demo/fiancailles.jpg', '/demo/domaine.jpg'] : [], trackIds: [] },
  };
}
export const dreamOf = (W: WeddingCfg, tz: string): DreamCfg => W.dream ?? defaultDream(W.names, W.date, true, W.venues.find((v) => v.cat === 'estate')?.name || '', tz, W.isDemo !== false);
export const posterNames = (W: WeddingCfg, d: DreamCfg): [string, string] => d.poster.names ?? W.names;
export const dateLabel = (W: WeddingCfg, d: DreamCfg, tz: string) => d.poster.dateText ?? (d.dateKnown ? fmtDateText(W.date, tz) : 'Date à définir');

/* ---------------- compte à rebours calendaire (années, mois, jours, heures, minutes, secondes) ---------------- */
const dim = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export interface CD { years: number; months: number; days: number; hours: number; minutes: number; seconds: number; past: boolean; totalDays: number }
/** Calendar-day distance in the wedding timezone. Positive means future, negative means past.
 * Using date parts rather than elapsed 24-hour periods keeps labels consistent across DST. */
export function calendarDayDistance(target: number, now: number, tz: string): number {
  const a = parts(now, tz), b = parts(target, tz);
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 864e5);
}
export function countdown(target: number, now: number, tz: string): CD {
  const past = target <= now; const [a, b] = past ? [target, now] : [now, target]; const pa = parts(a, tz), pb = parts(b, tz);
  let y = pb.y - pa.y, mo = pb.m - pa.m, d = pb.d - pa.d, h = pb.h - pa.h, mi = pb.mi - pa.mi, s = pb.s - pa.s;
  if (s < 0) { s += 60; mi--; } if (mi < 0) { mi += 60; h--; } if (h < 0) { h += 24; d--; }
  if (d < 0) { const pm = pb.m - 1 < 1 ? 12 : pb.m - 1; const py = pb.m - 1 < 1 ? pb.y - 1 : pb.y; d += dim(py, pm); mo--; } if (mo < 0) { mo += 12; y--; }
  return { years: y, months: mo, days: d, hours: h, minutes: mi, seconds: s, past, totalDays: Math.abs(calendarDayDistance(target, now, tz)) };
}
export const milestoneDate = (target: number, days: number, tz: string) => { const p = parts(target, tz); return zoned(p.y, p.m, p.d - days, p.h, p.mi, 0, tz); };

/* ---------------- chapitres de la bande-annonce ---------------- */
export interface Chapter { id: string; num: string; title: string; kind: 'story' | 'day' | 'close'; moments: Moment[]; t: number; venue?: Venue; people: Person[]; photos: string[]; cues: Moment[]; track?: Track; text?: string; start?: number; end?: number }
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const RE: [string, RegExp][] = [
  ['c6', /brunch|lendemain|d[ée]part|derni[èe]re|au revoir|retour/i], ['c5', /d[iî]ner|repas|discours|bal\b|danse|soir[ée]e|pi[èe]ce mont[ée]e|surprise|feu d.artifice/i],
  ['c3', /accueil|arriv[ée]e|retrouvaille|photos? de groupe|cocktail|vin d.honneur|famille/i], ['c4', /c[ée]r[ée]monie|alliance|v[œo]ux|signature|mairie|promesse|laïque|officiant/i], ['c2', /pr[ée]paratif|first look|habill|coiff|r[ée]veil|d[ée]couverte/i],
];
const TITLES: Record<string, string> = { c1: 'Notre histoire', c2: 'Le grand jour', c3: 'Les retrouvailles', c4: 'La promesse', c5: 'Sous les étoiles', c6: 'Pour toujours' };
export function chaptersOf(data: Data, W: WeddingCfg, st: Settings, d: DreamCfg): Chapter[] {
  const d0 = dayStart(W.date, st.tz); const all = Object.values(data.moments).filter((m) => m.universe === 'wedding' && m.owner === 'me');
  const prog = all.filter((m) => (m.ring || 'moments') === 'moments' && m.start >= d0 - 2 * 36e5 && m.start < d0 + 36 * 36e5).sort((a, b) => a.start - b.start);
  const prov = all.filter((m) => m.ring === 'providers'); const cues = cuesOf(all); const music = W.music; const T = new Map((music?.tracks || []).map((t) => [t.id, t]));
  const people = Object.values(data.people).filter((p) => p.universe === 'wedding'); const couple = people.filter((p) => p.kind === 'couple');
  const buckets: Record<string, Moment[]> = { c2: [], c3: [], c4: [], c5: [], c6: [] };
  const cerStart = prog.find((m) => RE[3][1].test(m.title) && !/accueil/i.test(m.title))?.start ?? Infinity;
  for (const m of prog) { let k = RE.find(([, r]) => r.test(m.title))?.[0]; if (!k) k = m.start < cerStart ? 'c2' : m.start >= d0 + 19 * 36e5 ? 'c5' : 'c3'; if (m.start >= d0 + 24 * 36e5) k = 'c6'; buckets[k].push(m); }
  const venueOf = (ms: Moment[]) => W.venues.find((v) => v.id === ms.find((m) => m.venueId)?.venueId);
  const mk = (k: string, i: number, ms: Moment[]): Chapter => {
    const ov = d.chapters[k] || {}; const t0 = ms.length ? ms[0].start : W.date; const t1 = ms.length ? Math.max(...ms.map((m) => m.end)) : t0;
    const ppl: Person[] = [...couple]; const add = (p?: Person) => { if (p && !ppl.some((x) => x.id === p.id)) ppl.push(p); };
    for (const m of ms) for (const g of m.attend || []) people.filter((p) => ['family', 'witness'].includes(p.kind || '') && (g === 'all' || p.group === g)).forEach(add);
    prov.filter((m) => m.start < t1 && m.end > t0 && ms.some((x) => x.venueId && x.venueId === m.venueId)).forEach((m) => m.participants.forEach((q) => add(data.people[q.personId])));
    const photos = [...(ov.photo ? [ov.photo] : []), ...ms.flatMap((m) => m.media.filter((x) => x.kind === 'photo' && x.url).map((x) => x.url as string)), ...(venueOf(ms)?.photo ? [venueOf(ms)?.photo as string] : [])];
    const cs = cues.filter((c) => c.start < t1 && c.end > t0); const trk = cs.flatMap((c) => (c.sound?.trackIds || []).map((id) => T.get(id)).filter((x): x is Track => !!x)).find((x) => playableTrack(x));
    return { id: k, num: ROMAN[i], title: ov.title || TITLES[k], kind: 'day', moments: ms, t: ms.length ? Math.round((t0 + t1) / 2) : W.date, venue: venueOf(ms), people: ppl.sort((a, b) => Number(!!b.photo) - Number(!!a.photo)).slice(0, 8), photos: [...new Set(photos)], cues: cs, track: trk, text: ov.text, start: t0, end: t1 };
  };
  const out: Chapter[] = [{ id: 'c1', num: 'I', title: d.chapters.c1?.title || TITLES.c1, kind: 'story', moments: [], t: W.date, people: couple, photos: [...(d.chapters.c1?.photo ? [d.chapters.c1.photo] : []), ...(d.poster.photo ? [d.poster.photo] : []), ...(d.photos || [])], cues: [], text: d.chapters.c1?.text ?? d.story }];
  let i = 1; const dayCh = ['c2', 'c3', 'c4', 'c5'].filter((k) => buckets[k].length).map((k) => mk(k, 0, buckets[k])).sort((a, b) => (a.start as number) - (b.start as number)); dayCh.forEach((c) => out.push(c)); i += dayCh.length;
  if (buckets.c6.length) out.push(mk('c6', i++, buckets.c6)); else out.push({ id: 'c6', num: ROMAN[i++], title: d.chapters.c6?.title || TITLES.c6, kind: 'close', moments: [], t: W.date + 4 * 36e5, people: couple, photos: d.chapters.c6?.photo ? [d.chapters.c6.photo] : [], cues: [], text: d.chapters.c6?.text });
  return out.map((c, n) => ({ ...c, num: ROMAN[n] }));
}

/* ---------------- prochaines décisions : déduites des données, jamais saisies ---------------- */
export interface Decision { id: string; text: string; cta: string; go: 'people' | 'map' | 'budget' | 'soundtrack' | 'timeline' | 'minisite' | 'poster' | 'countdown' | 'assistant' | 'conflicts'; }
export function decisionsOf(data: Data, W: WeddingCfg, d: DreamCfg, conflicts: number): Decision[] {
  const out: Decision[] = []; const people = Object.values(data.people).filter((p) => p.universe === 'wedding'); const moms = Object.values(data.moments).filter((m) => m.universe === 'wedding' && m.owner === 'me');
  const prog = moms.filter((m) => (m.ring || 'moments') === 'moments'); const prov = people.filter((p) => p.kind === 'provider'); const guests = people.filter((p) => ['guest', 'family', 'witness'].includes(p.kind || ''));
  if (!d.dateKnown) out.push({ id: 'date', text: 'Choisir la date de votre mariage.', cta: 'Compte à rebours', go: 'countdown' });
  if (!W.venues.length) out.push({ id: 'venue', text: 'Ajouter le lieu de votre mariage : il rejoindra la carte.', cta: 'Répondre à l’assistant', go: 'assistant' });
  if (!prog.length) out.push({ id: 'prog', text: 'Poser vos premiers moments : cérémonie, cocktail, dîner…', cta: 'Répondre à l’assistant', go: 'assistant' });
  if (conflicts > 0) out.push({ id: 'conf', text: `${conflicts} conflit${conflicts > 1 ? 's' : ''} d’horaire à arbitrer.`, cta: 'Voir les conflits', go: 'conflicts' });
  const tent = moms.filter((m) => m.ring === 'providers' && m.status === 'tentative'); const tn = new Set(tent.flatMap((m) => m.participants.map((p) => data.people[p.personId]?.name).filter(Boolean)));
  if (tn.size) out.push({ id: 'prov', text: `${tn.size} prestataire${tn.size > 1 ? 's' : ''} à confirmer : ${[...tn].slice(0, 2).join(', ')}${tn.size > 2 ? '…' : ''}.`, cta: 'Casting', go: 'people' });
  if (!prov.length && prog.length) out.push({ id: 'noprov', text: 'Ajouter vos prestataires (photographe, traiteur, musique…).', cta: 'Casting', go: 'people' });
  const wait = guests.filter((p) => p.rsvp === 'pending').length; if (wait) out.push({ id: 'rsvp', text: `${wait} invité${wait > 1 ? 's' : ''} sans réponse.`, cta: 'Casting', go: 'people' });
  if (!(W.music?.tracks.length)) out.push({ id: 'music', text: 'Choisir une musique qui représente votre histoire.', cta: 'Bande originale', go: 'soundtrack' });
  if (d.mini.mode === 'private' && !d.mini.code) out.push({ id: 'site', text: 'Partager votre univers avec vos proches par un mini-site.', cta: 'Mini-site', go: 'minisite' });
  return out.slice(0, 5);
}

/* ---------------- instantané du mini-site : liste blanche stricte ---------------- */
export function publicHttps(value?: string): string | undefined { if (!value || value.length > 500) return undefined; try { const u = new URL(value.trim()); return u.protocol === 'https:' && !u.username && !u.password ? u.href : undefined; } catch { return undefined; } }
export interface SiteSnap {
  heroVideo?: string; giftUrl?: string; giftText?: string;
  v: 1; names: [string, string]; demo: boolean; tz: string; date?: number; dateText: string; place: string; sections: Record<SiteSection, boolean>; welcome: string; couple: string; info: string; poster: DreamPoster & { names: [string, string] }; portraits: string[];
  contribMoments?: { id: string; title: string; start: number }[]; program: { id: string; title: string; start: number; end: number; venue: string }[]; venues: { id: string; name: string; address: string; photo?: string; hours?: string; lat?: number; lng?: number }[]; photos: string[];
  tracks: { id: string; title: string; artist: string; src: string; url?: string; cover?: string }[]; milestones: { days: number; label: string; message?: string; photo?: string }[]; messages: { text: string; author: string }[]; sharedAt: number;
}
export function buildSite(data: Data, W: WeddingCfg, st: Settings, d: DreamCfg, messages: { text: string; author: string }[] = []): SiteSnap {
  const mini = d.mini; const nm = posterNames(W, d); const couple = Object.values(data.people).filter((p) => p.universe === 'wedding' && p.kind === 'couple');
  const moms = mini.momentIds.map((id) => data.moments[id]).filter((m): m is Moment => !!m && m.universe === 'wedding' && (m.ring || 'moments') === 'moments').sort((a, b) => a.start - b.start);
  const venues = mini.venueIds.map((id) => W.venues.find((v) => v.id === id)).filter((v): v is Venue => !!v && v.cat !== 'home');
  const tracks = mini.trackIds.map((id) => W.music?.tracks.find((t) => t.id === id)).filter((t): t is Track => !!t);
  const s = mini.sections;
  return {
    v: 1, names: nm, demo: !!d.demo || W.isDemo !== false, tz: st.tz, date: d.dateKnown && s.countdown ? W.date : undefined, dateText: dateLabel(W, d, st.tz), place: d.poster.placeText ?? d.place, sections: { ...s }, welcome: mini.welcome || '', couple: mini.couple || '', info: mini.info || '',
    heroVideo: publicHttps(mini.heroVideo), giftUrl: publicHttps(mini.giftUrl), giftText: mini.giftText || '',
    poster: { ...d.poster, names: nm }, portraits: couple.map((p) => p.photo).filter((x): x is string => !!x).slice(0, 2),
    program: s.program ? moms.map((m) => ({ id: m.id, title: m.title, start: m.start, end: m.end, venue: W.venues.find((v) => v.id === m.venueId)?.name || '' })) : [],
    venues: s.venues ? venues.map((v) => ({ id: v.id, name: v.name, address: v.address, photo: v.photo, hours: v.hours, lat: v.lat, lng: v.lng })) : [],
    contribMoments: s.contrib ? moms.map((m) => ({ id: m.id, title: m.title, start: m.start })) : [], photos: s.photos ? mini.photos.slice(0, 24) : [], tracks: s.music ? tracks.map((t) => ({ id: t.id, title: t.title, artist: t.artist, src: t.src, url: t.src === 'file' || t.src === 'youtube' || t.src === 'spotify' || t.src === 'apple' || t.src === 'deezer' ? t.url : undefined, cover: t.cover })) : [],
    milestones: s.countdown ? d.milestones.filter((m) => m.on && (m.message || m.photo)).map((m) => ({ days: m.days, label: m.label, message: m.message, photo: m.photo })) : [], messages: s.messages ? messages.slice(0, 40) : [], sharedAt: Date.now(),
  };
}
export const timeOf = (ts: number, tz: string, h12 = false) => fmtTime(ts, tz, h12);
