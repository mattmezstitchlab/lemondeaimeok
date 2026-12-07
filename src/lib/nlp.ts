import type { CategoryId, Data, Moment, Recurrence, Settings } from './types';
import { dayStartPlus, parts, zoned } from './tz';
import { findFreeSlot, own } from './engine';
import { instancesIn } from './recurrence';

export interface Draft {
  title: string; start: number; end: number; category: CategoryId; kind: 'normal' | 'travel';
  recurrence?: Recurrence | null; link?: { id: string; title: string; dir: 'before' | 'after' } | null; note?: string;
}
export type Intent =
  | { type: 'create'; summary: string; drafts: Draft[]; notes: string[] }
  | { type: 'move'; summary: string; id: string; occ?: number; start: number; end: number; notes: string[] }
  | { type: 'delete'; summary: string; id: string; occ?: number }
  | { type: 'goto'; summary: string; ts: number; scale: number }
  | { type: 'mode'; summary: string; mode: 'horsloge' | 'settings' | 'now' | 'journal' | 'conflicts' | 'memory' };

export const EXAMPLES = [
  'Rendez-vous vendredi \u00e0 14 heures',
  'Pr\u00e9voir 45 minutes de trajet avant ma prestation',
  'R\u00e9server deux heures chaque lundi pour cr\u00e9er',
  'D\u00e9placer mon rendez-vous et v\u00e9rifier les cons\u00e9quences',
];

const MAP: Record<string, string> = { '\u00e9': 'e', '\u00e8': 'e', '\u00ea': 'e', '\u00eb': 'e', '\u00e0': 'a', '\u00e2': 'a', '\u00e4': 'a', '\u00f9': 'u', '\u00fb': 'u', '\u00fc': 'u', '\u00f4': 'o', '\u00f6': 'o', '\u00ee': 'i', '\u00ef': 'i', '\u00e7': 'c', '\u2019': "'", '\u2018': "'", '\u0153': 'o' };
const fold = (s: string) => s.toLowerCase().replace(/[\u00e0-\u00ff\u2018\u2019\u0153]/g, (c) => MAP[c] ?? c);
const NUM: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, 'dix-sept': 17, 'dix-huit': 18, 'dix-neuf': 19, vingt: 20, trente: 30, quarante: 40, 'quarante-cinq': 45, cinquante: 50, soixante: 60 };
const NW = Object.keys(NUM).sort((a, b) => b.length - a.length).join('|');
const N = `(\\d+|${NW})`;
const toN = (x: string) => (/^\d+$/.test(x) ? parseInt(x, 10) : NUM[x]);
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const STOP = new Set(['de', 'du', 'des', 'le', 'la', 'les', 'un', 'une', 'mon', 'ma', 'mes', 'a', 'au', 'pour', 'et', 'd', 'l', 'ce', 'cette', 'en', 'sur', 'vers', 'avec', 'qui', 'que']);

class Txt {
  n: string; o: string;
  constructor(o: string) { this.o = o; this.n = fold(o); }
  strip(re: RegExp): RegExpExecArray | null {
    const m = re.exec(this.n);
    if (!m) return null;
    const blank = ' '.repeat(m[0].length);
    this.n = this.n.slice(0, m.index) + blank + this.n.slice(m.index + m[0].length);
    this.o = this.o.slice(0, m.index) + blank + this.o.slice(m.index + m[0].length);
    return m;
  }
  cut(i: number, len: number) {
    const blank = ' '.repeat(len);
    this.n = this.n.slice(0, i) + blank + this.n.slice(i + len);
    this.o = this.o.slice(0, i) + blank + this.o.slice(i + len);
  }
  rest(): string {
    const w = this.o.replace(/[.,;:!?]+/g, ' ').split(/\s+/).filter(Boolean);
    while (w.length && STOP.has(fold(w[0]).replace(/'$/, ''))) w.shift();
    while (w.length && STOP.has(fold(w[w.length - 1]).replace(/'$/, ''))) w.pop();
    const s = w.join(' ').replace(/^(d|l)'/i, '');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
}

function findMoment(phrase: string, data: Data, now: number, uni?: import('./types').Universe): Moment | null {
  const toks = fold(phrase).split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w));
  if (!toks.length) return null;
  let best: Moment | null = null, bs = 0;
  for (const m of own(data, uni)) {
    const t = fold(m.title + ' ' + m.tags.join(' '));
    let sc = 0;
    for (const k of toks) if (t.includes(k.replace(/s$/, ''))) sc += 1;
    if (!sc) continue;
    const future = m.recurrence ? 1 : m.end >= now ? 1 : 0;
    const dist = Math.abs((m.recurrence ? now : m.start) - now) / 864e5;
    const score = sc * 100 + future * 30 - Math.min(dist, 29);
    if (score > bs) { bs = score; best = m; }
  }
  return best;
}

function nextOcc(m: Moment, s: Settings, now: number): { start: number; end: number; occ?: number } {
  if (!m.recurrence) return { start: m.start, end: m.end };
  const i = instancesIn([m], now - 864e5, now + 90 * 864e5, s.tz).find((x) => x.end > now) || instancesIn([m], now - 864e5, now + 90 * 864e5, s.tz)[0];
  return i ? { start: i.start, end: i.end, occ: i.start } : { start: m.start, end: m.end };
}

export function interpret(input: string, data: Data, s: Settings, now = Date.now()): Intent | null {
  const raw = input.trim();
  if (raw.length < 3) return null;
  const T = new Txt(raw);
  const tz = s.tz;
  const today = parts(now, tz);
  const notes: string[] = [];

  /* ---- navigation / modes ---- */
  if (/^(aller|va|ouvre|ouvrir|afficher|montre|montrer|passe|passer|lance|lancer|activer)\b/.test(T.n) || /^(hors loge|jour j|live|jour j live|maintenant|aujourd'hui|parametres|reglages|univers|journal|historique|conflits|memoire|souvenirs)$/.test(T.n)) {
    if (/hors[- ]?loge|jour j|\blive\b/.test(T.n)) return { type: 'mode', mode: 'horsloge', summary: /jour j|live/.test(T.n) ? 'Ouvrir Jour J · Live' : 'Entrer en mode Hors Loge' };
    if (/parametre|reglage|univers|apparence/.test(T.n)) return { type: 'mode', mode: 'settings', summary: 'Ouvrir l\u2019univers personnel' };
    if (/journal|historique/.test(T.n)) return { type: 'mode', mode: 'journal', summary: 'Ouvrir l\u2019historique des modifications' };
    if (/conflit/.test(T.n)) return { type: 'mode', mode: 'conflicts', summary: 'Analyser les conflits' };
    if (/memoire|souvenir/.test(T.n)) return { type: 'mode', mode: 'memory', summary: 'Ouvrir la m\u00e9moire vivante' };
    if (/maintenant|aujourd'hui|present/.test(T.n) && !/\d/.test(T.n)) return { type: 'mode', mode: 'now', summary: 'Revenir au moment pr\u00e9sent' };
  }

  const verbMove = T.strip(/^(deplacer|deplace|decaler|decale|repousser|reporter|avancer|retarder)\b/);
  const verbDel = !verbMove ? T.strip(/^(supprimer|supprime|annuler|annule|effacer|efface|retire|retirer)\b/) : null;
  const verbGo = !verbMove && !verbDel ? T.strip(/^(aller|va|ouvre|ouvrir|afficher|montre|montrer)\b/) : null;
  T.strip(/^(prevoir|prevois|reserver|reserve|ajouter|ajoute|creer|cree|planifier|planifie|bloquer|bloque|programmer|programme|noter|note|mettre|mets|organiser|organise|fixer|fixe)\b/);

  /* ---- recurrence ---- */
  let recurrence: Recurrence | null = null;
  let weekdayFromRec: number | null = null;
  let rm = T.strip(new RegExp(`\\b(?:chaque|tous les|toutes les)\\s+(${DAYS.map((d) => d + 's?').join('|')})\\b`));
  if (rm) {
    weekdayFromRec = DAYS.findIndex((d) => rm![1].startsWith(d));
    recurrence = { freq: 'weekly', interval: 1, byday: [Math.max(0, weekdayFromRec)] };
  } else if (T.strip(/\b(?:chaque jour|tous les jours|quotidien(?:ne)?(?:ment)?)\b/)) recurrence = { freq: 'daily', interval: 1 };
  else if (T.strip(/\b(?:chaque semaine|toutes les semaines|hebdomadaire)\b/)) recurrence = { freq: 'weekly', interval: 1 };
  else if (T.strip(/\b(?:chaque mois|tous les mois|mensuel(?:le)?)\b/)) recurrence = { freq: 'monthly', interval: 1 };
  else if (T.strip(/\b(?:chaque annee|tous les ans|annuel(?:le)?)\b/)) recurrence = { freq: 'yearly', interval: 1 };

  /* ---- reference clause (avant / apres un moment) ---- */
  let refDir: 'before' | 'after' | null = null, refPhrase = '';
  const rcRe = /\b(avant|apres)\s+(?:mon|ma|mes|le|la|l'|les|ce|cette)?\s*([a-z][a-z0-9' -]*)$/;
  const rcm = rcRe.exec(T.n);
  if (rcm && !new RegExp(`^(?:demain|midi|minuit|${DAYS.join('|')})`).test(rcm[2].trim())) { T.strip(rcRe); refDir = rcm[1] === 'avant' ? 'before' : 'after'; refPhrase = rcm[2].trim(); }

  /* ---- explicit range "de 14h a 16h" ---- */
  let startMin: number | null = null, endMin: number | null = null;
  const rng = T.strip(/\bde\s*(\d{1,2})\s*(?:h|:|heures?)\s*(\d{2})?\s*(?:a|jusqu'a|->|-)\s*(\d{1,2})\s*(?:h|:|heures?)\s*(\d{2})?/);
  if (rng) { startMin = +rng[1] * 60 + (rng[2] ? +rng[2] : 0); endMin = +rng[3] * 60 + (rng[4] ? +rng[4] : 0); }

  /* ---- duration ---- */
  let durMs: number | null = null;
  const trig = "(?:pendant|pour|durant|prevoir|reserver|bloquer|duree de|duree|de|d')\\s*";
  if (T.strip(/\b(?:pendant |pour |durant |de )?(?:un quart d'heure)\b/)) durMs = 15 * 60000;
  if (!durMs) {
    const re1 = new RegExp(`\\b(${trig})?${N}\\s*(?:heures?|h)\\s*(?:et\\s*(demie?|quart)|(\\d{2})\\b)?(?=\\s|$|[.,])`, 'g');
    for (const m1 of [...T.n.matchAll(re1)]) {
      const hasA = /\b(a|vers)\s*$/.test(T.n.slice(0, m1.index));
      const isWord = !/^\d+$/.test(m1[2]);
      if (!hasA && (m1[1] || isWord)) {
        T.cut(m1.index as number, m1[0].length);
        durMs = toN(m1[2]) * 3600000 + (m1[3] ? (m1[3].startsWith('quart') ? 15 : 30) * 60000 : 0) + (m1[4] ? parseInt(m1[4], 10) * 60000 : 0);
        break;
      }
    }
  }
  if (!durMs) {
    const m2 = T.strip(new RegExp(`\\b(?:${trig})?${N}\\s*(?:minutes?|mins?|mn)\\b`));
    if (m2) durMs = toN(m2[1]) * 60000;
  }
  if (!durMs) { const m3 = T.strip(/\b(?:pendant |pour |durant |de )?(?:une |1 )?demi[- ]heure\b/); if (m3) durMs = 30 * 60000; }
  const durFromText = durMs != null;

  /* ---- time of day ---- */
  if (startMin == null) {
    const tm = T.strip(new RegExp(`\\b(?:a|vers)?\\s*(\\d{1,2})\\s*(?:h|heures?|:)\\s*(\\d{2})?\\b`)) || T.strip(new RegExp(`\\b(?:a|vers)\\s*${N}\\s*heures?\\s*(?:et\\s*(demie?|quart))?\\b`));
    if (tm) {
      const h = toN(tm[1]);
      if (!Number.isNaN(h) && h <= 24) startMin = h * 60 + (tm[2] ? (/^\d/.test(tm[2]) ? +tm[2] : tm[2].startsWith('quart') ? 15 : 30) : 0);
    } else if (T.strip(/\bmidi et demi\b/)) startMin = 12 * 60 + 30;
    else if (T.strip(/\bmidi\b/)) startMin = 12 * 60;
    else if (T.strip(/\bminuit\b/)) startMin = 0;
  }
  const soir = T.strip(/\b(?:du|de l')\s*(soir|apres-midi|matin)\b/);
  if (soir && startMin != null && startMin < 12 * 60 && soir[1] !== 'matin') startMin += 12 * 60;
  if (soir && endMin != null && endMin < 12 * 60 && soir[1] !== 'matin') endMin += 12 * 60;
  const part = T.strip(/\b(ce soir|ce matin|cet apres-midi|cet apres midi)\b/);
  let partDay = false;
  if (part) { partDay = true; if (startMin == null) startMin = part[1] === 'ce soir' ? 19 * 60 : part[1] === 'ce matin' ? 9 * 60 : 14 * 60; }

  /* ---- day ---- */
  let dayOff: number | null = null;
  let explicitDate: number | null = null;
  if (partDay) dayOff = 0;
  if (T.strip(/\bapres[- ]demain\b/)) dayOff = 2;
  else if (T.strip(/\bdemain\b/)) dayOff = 1;
  else if (T.strip(/\b(?:aujourd'hui|ce jour)\b/)) dayOff = 0;
  let m: RegExpExecArray | null;
  if ((m = T.strip(new RegExp(`\\ble\\s*(\\d{1,2})(?:er)?\\s*(${MONTHS.join('|')})(?:\\s*(\\d{4}))?\\b`)))) {
    const mo = MONTHS.indexOf(m[2]) + 1; let y = m[3] ? +m[3] : today.y;
    let ts = zoned(y, mo, +m[1], 0, 0, 0, tz);
    if (!m[3] && ts < zoned(today.y, today.m, today.d, 0, 0, 0, tz)) { y++; ts = zoned(y, mo, +m[1], 0, 0, 0, tz); }
    explicitDate = ts;
  } else if ((m = T.strip(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/))) {
    const y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : today.y;
    explicitDate = zoned(y, +m[2], +m[1], 0, 0, 0, tz);
  } else if ((m = T.strip(/\bdans\s*(\d+|un|une|deux|trois)\s*(jours?|semaines?|mois)\b/))) {
    const n = toN(m[1]);
    if (m[2].startsWith('jour')) dayOff = n; else if (m[2].startsWith('semaine')) dayOff = 7 * n; else explicitDate = zoned(today.y, today.m + n, today.d, 0, 0, 0, tz);
  } else if ((m = T.strip(/\ble\s*(\d{1,2})\b/))) {
    let mo = today.m, y = today.y;
    if (+m[1] < today.d) mo++;
    explicitDate = zoned(y, mo, +m[1], 0, 0, 0, tz);
  } else if (!recurrence || weekdayFromRec == null) {
    const wm = T.strip(new RegExp(`\\b(${DAYS.join('|')})(?:\\s+(prochain))?\\b`));
    if (wm) {
      const wd = DAYS.indexOf(wm[1]);
      let delta = (wd - today.dow + 7) % 7;
      const nowMin = today.h * 60 + today.mi;
      if (delta === 0 && (wm[2] || (startMin != null && startMin <= nowMin))) delta = 7;
      dayOff = delta;
    }
  }
  if (weekdayFromRec != null && dayOff == null && explicitDate == null) {
    let delta = (weekdayFromRec - today.dow + 7) % 7;
    dayOff = delta;
  }
  if (T.strip(/\bsemaine prochaine\b/)) dayOff = (dayOff ?? 0) + 7;
  T.strip(/\b(?:prochain|prochaine|et verifier les consequences|et verifie les consequences|s'il te plait|svp)\b/);
  T.strip(/\bet verifier\b.*$/);

  const dayBase = explicitDate ?? (dayOff != null ? dayStartPlus(now, dayOff, tz) : null);
  const at = (base: number, min: number) => { const p = parts(base, tz); return zoned(p.y, p.m, p.d, Math.floor(min / 60), min % 60, 0, tz); };

  /* ---- verbs ---- */
  if (verbMove || verbDel) {
    const ref = findMoment(T.rest() || raw, data, now, s.universe) || findMoment(raw, data, now, s.universe);
    if (!ref) return null;
    const o = nextOcc(ref, s, now);
    if (verbDel) return { type: 'delete', id: ref.id, occ: o.occ, summary: `Supprimer \u00ab ${ref.title} \u00bb` };
    const d = o.end - o.start;
    let ns: number | null = null;
    if (dayBase != null || startMin != null) {
      const base = dayBase ?? dayStartPlus(o.start, 0, tz);
      const pp = parts(o.start, tz);
      ns = at(base, startMin ?? pp.h * 60 + pp.mi);
    } else if (durFromText) {
      const sign = /^(avancer)/.test(fold(raw)) ? -1 : 1;
      ns = o.start + sign * (durMs as number);
    }
    let ne = ns != null ? ns + d : 0;
    if (ns == null) {
      const slot = findFreeSlot(data, s, d, o.start + 3600000, { ignore: [ref.id], personIds: ref.participants.map((p) => p.personId) });
      if (!slot) return null;
      ns = slot.start; ne = slot.end;
      notes.push('Aucun horaire pr\u00e9cis\u00e9 : le prochain cr\u00e9neau libre pour vous et les participants est propos\u00e9.');
    }
    return { type: 'move', id: ref.id, occ: o.occ, start: ns, end: ne, notes, summary: `D\u00e9placer \u00ab ${ref.title} \u00bb et analyser les cons\u00e9quences` };
  }
  if (verbGo) {
    if (dayBase != null) return { type: 'goto', ts: dayBase, scale: 3, summary: 'Aller \u00e0 cette journ\u00e9e' };
    return null;
  }

  /* ---- creation ---- */
  const hasWhen = dayBase != null || startMin != null || recurrence != null || refDir != null;
  const startsWithVerb = /^(prevoir|reserver|ajouter|creer|planifier|bloquer|programmer|noter|mettre|organiser|fixer)/.test(fold(raw));
  if (!hasWhen && !durFromText && !startsWithVerb) return null;

  let title = T.rest();
  const lowerRaw = fold(raw);
  let category: CategoryId = 'moment';
  let kind: 'normal' | 'travel' = 'normal';
  const tl = fold(title + ' ' + refPhrase);
  if (/trajet|deplacement|route|voyage vers/.test(fold(title))) kind = 'travel';
  else if (/rendez|rdv|reunion|appel|dejeuner|diner|concert|anniversaire|livraison|prestation|visio|entretien|soiree|fete/.test(tl)) category = 'evenement';
  else if (/projet|atelier|travail|coder|ecrire|design|redaction|dossier|devis|facture|client/.test(tl)) category = 'projet';
  if (!title) title = refPhrase ? 'Moment' : 'Nouveau moment';
  let link: Draft['link'] = null;
  let ref: Moment | null = null;
  if (refDir) {
    ref = findMoment(refPhrase, data, now, s.universe);
    if (ref) {
      const o = nextOcc(ref, s, now);
      const d = durMs ?? 30 * 60000;
      if (kind === 'travel') title = `Trajet \u2014 ${ref.title}`;
      else if (!title || title === 'Moment') title = refDir === 'before' ? `Pr\u00e9paration \u2014 ${ref.title}` : `Suite \u2014 ${ref.title}`;
      const start = refDir === 'before' ? o.start - d : o.end;
      link = { id: ref.id, title: ref.title, dir: refDir };
      notes.push(`Li\u00e9 \u00e0 \u00ab ${ref.title} \u00bb : si l'un bouge, l'analyse des cons\u00e9quences est lanc\u00e9e.`);
      return { type: 'create', summary: `Cr\u00e9er \u00ab ${title} \u00bb ${refDir === 'before' ? 'avant' : 'apr\u00e8s'} \u00ab ${ref.title} \u00bb`, notes, drafts: [{ title, start, end: start + d, category: kind === 'travel' ? 'moment' : category, kind, link, recurrence: null }] };
    }
    notes.push(`Aucun moment correspondant \u00e0 \u00ab ${refPhrase.trim()} \u00bb n'a \u00e9t\u00e9 trouv\u00e9.`);
  }
  const d = durMs ?? (endMin != null && startMin != null ? (endMin - startMin) * 60000 : kind === 'travel' ? 30 * 60000 : 60 * 60000);
  let start: number;
  if (startMin != null && (dayBase != null || true)) {
    start = at(dayBase ?? dayStartPlus(now, 0, tz), startMin);
    if (dayBase == null && start <= now && !recurrence) { start = at(dayStartPlus(now, 1, tz), startMin); }
  } else {
    // free slot search
    let slot: { start: number; end: number } | null = null;
    if (dayBase != null) {
      for (let k = 0; k < (recurrence ? 5 : 1) && !slot; k++) {
        const b = dayStartPlus(dayBase, recurrence?.freq === 'weekly' ? 7 * k : 0, tz);
        slot = findFreeSlot(data, s, d, Math.max(now, b), { before: dayStartPlus(b, 1, tz), days: 2 });
      }
    } else slot = findFreeSlot(data, s, d, now, { days: 14 });
    if (!slot) { start = at(dayBase ?? dayStartPlus(now, 1, tz), 9 * 60); notes.push('Aucun cr\u00e9neau libre d\u00e9tect\u00e9 : horaire par d\u00e9faut \u00e0 09:00.'); }
    else { start = slot.start; notes.push('Heure non pr\u00e9cis\u00e9e : premier cr\u00e9neau libre propos\u00e9.'); }
  }
  if (recurrence && recurrence.freq === 'weekly' && !recurrence.byday) recurrence.byday = [parts(start, tz).dow];
  void lowerRaw;
  return {
    type: 'create', notes,
    summary: recurrence ? `Cr\u00e9er une s\u00e9rie \u00ab ${title} \u00bb` : `Cr\u00e9er \u00ab ${title} \u00bb`,
    drafts: [{ title, start, end: start + d, category, kind, recurrence }],
  };
}
