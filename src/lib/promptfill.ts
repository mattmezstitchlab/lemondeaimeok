/**
 * « + » → le champ d'intention.
 *
 * Ce module ne remplace pas `interpret()` de `nlp.ts` (l'interprète complet de la
 * commande universelle, qui gère les déplacements, suppressions, récurrences).
 * Il en est la version *immédiate* : pendant qu'on tape dans la pilule, on veut
 * seulement voir où le moment va se poser, sans ouvrir de fenêtre.
 *
 * Il emprunte le même lexique local (jours, heures, durées) — aucune requête,
 * aucun service externe — et délègue la création à `openDraft()` : le
 * formulaire existant reste le seul lieu où un moment est réellement créé.
 */
import { dayStartPlus, parts, zoned } from './tz';
import type { Moment, Settings } from './types';

export interface Filled {
  ok: boolean;
  moment: Pick<Moment, 'title' | 'start' | 'end' | 'category' | 'kind' | 'recurrence' | 'location'> & Partial<Moment>;
}

const NONE: Filled = { ok: false, moment: { title: '', start: 0, end: 0, category: 'moment', kind: 'normal', recurrence: null, location: '' } };

const MAP: Record<string, string> = { é: 'e', è: 'e', ê: 'e', ë: 'e', à: 'a', â: 'a', ä: 'a', ù: 'u', û: 'u', ü: 'u', ô: 'o', ö: 'o', î: 'i', ï: 'i', ç: 'c', '’': "'", œ: 'o' };
const fold = (s: string) => s.toLowerCase().replace(/[à-ÿ’œ]/g, (c) => MAP[c] ?? c).trim();

const NUM: Record<string, number> = {
  une: 1, un: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10,
  onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, 'dix-sept': 17, 'dix-huit': 18, 'dix-neuf': 19,
  vingt: 20, trente: 30, quarante: 40, 'quarante-cinq': 45, cinquante: 50, soixante: 60, 'quatre-vingt-dix': 90,
};
const toN = (x: string) => (/^\d+$/.test(x) ? parseInt(x, 10) : NUM[x]);

const DAYWORD: Record<string, number> = { dimanche: 0, lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6 };

/** « demain », « après-demain », « lundi prochain », « dans trois jours » → décalage de jours. */
function dayOffset(s: string, now: number, tz: string): number | null {
  if (/\baujourd'hui\b|\bce soir\b|\bce matin\b|\bcet apres-midi\b|\bmaintenant\b/.test(s)) return 0;
  if (/\bapres-demain\b/.test(s)) return 2;
  if (/\bdemain\b/.test(s)) return 1;
  const d = /\bdans (\d+|une?|deux|trois|quatre|cinq|six|sept) (jours?|semaines?)\b/.exec(s);
  if (d) { const n = toN(d[1]) ?? 1; return d[2].startsWith('semaine') ? n * 7 : n; }
  const w = new RegExp(`\\b(${Object.keys(DAYWORD).join('|')})\\b( prochain)?`).exec(s);
  if (w) {
    const dow = DAYWORD[w[1]]; const today = parts(now, tz).dow;
    let off = (dow - today + 7) % 7; if (off === 0 && !w[2]) off = 7; if (off === 0) off = 7;
    return off;
  }
  return null;
}

/** « 14 heures », « 14h30 », « 9 h », « 20:00 », « 8 heures du soir » → minutes depuis minuit. */
function clockOf(s: string): number | null {
  const m = /\b(\d{1,2})\s*(?:h|heures?|:)\s*(\d{0,2})\b/.exec(s);
  if (m) {
    let h = parseInt(m[1], 10); const mi = m[2] ? parseInt(m[2], 10) : 0;
    if (h <= 12 && /\bdu soir\b|\bde l'apres-midi\b|\bsur le soir\b/.test(s)) h += 12;
    if (h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }
  const q = /\b(?:a|vers|dès|des) (\d{1,2})\b/.exec(s);
  if (q) { const h = parseInt(q[1], 10); return h <= 23 ? h * 60 : null; }
  if (/\bmidi\b/.test(s)) return 12 * 60;
  if (/\bminuit\b/.test(s)) return 0;
  return null;
}

/** Une durée n'existe que si elle est annoncée ou si l'heure est déjà connue :
 *  « pendant 2 heures », « 45 minutes », « 2 heures de trajet ». Jamais « à 14 heures ». */
const DUR_MARK = /\b(pendant|durant|dure|durent|de|d')\s*$/;
function durOf(s: string, hasClock: boolean): number | null {
  const h = new RegExp('\\b(\\d+|' + Object.keys(NUM).join('|') + ')\\s*heures?\\b').exec(s);
  const mi = new RegExp('\\b(\\d+|' + Object.keys(NUM).join('|') + ')\\s*minutes?\\b').exec(s);
  /* « à 14 heures » / « vendredi 14 heures » = une heure, pas une durée. */
  const hIsClock = !!h && !DUR_MARK.test(s.slice(0, h.index)) && (hasClock || /\b(à|a|vers|des|dès) ?$/.test(s.slice(0, h.index)));
  const q = /\b(?:pendant|durant)\s+(\d+)\s*(min|mn)\b/.exec(s);
  if (h && !hIsClock) { const a = (toN(h[1]) ?? 0) * 60; const b = mi ? toN(mi[1]) ?? 0 : 0; return a + b || null; }
  if (mi && !h) return toN(mi[1]) ?? null;
  if (q) return parseInt(q[1], 10);
  return null;
}

const CATS: [RegExp, 'moment' | 'projet' | 'evenement'][] = [
  [/\b(rdv|rendez-vous|reunion|appel|entretien|dejeuner|diner|visite|essai|essayage)\b/, 'evenement'],
  [/\b(travailler? sur|projet|atelier|ecrire|ecriture|chanter|composer|repetition|repet|monter)\b/, 'projet'],
];

const STOP = /^(un |une |le |la |les |des |du |de |pour |avec |et |a |à |vers |au |aux |ce |cet |cette |mon |ma |mes |d'|l')+/;
/** Retire les mots de liaison isolés en tête et en queue : « à », « de », « pour »… */
const TRIM_WORDS = (t: string) => t.replace(/^(?:a|à|de|du|des|le|la|les|pour|avec|et|vers|au|aux|ce|cet|cette)\s+/i, '').replace(/\s+(?:a|à|de|du|des|le|la|les|pour|avec|et|vers|au|aux)$/i, '').trim();

export function isPrompt(text: string): boolean {
  const s = fold(text);
  if (s.length < 3) return false;
  return dayOffset(s, Date.now(), 'UTC') !== null || clockOf(s) !== null || durOf(s, false) !== null;
}

export function fillFromPrompt(text: string, s: Settings, tz: string, now = Date.now()): Filled {
  const raw = fold(text);
  if (raw.length < 3) return NONE;

  const off = dayOffset(raw, now, tz);
  const clock = clockOf(raw);
  const d = durOf(raw, clock !== null);
  /* Sans indication de temps, on ne propose rien : mieux vaut le formulaire complet. */
  if (off === null && clock === null) return NONE;

  const p = parts(now, tz);
  let day = off ?? 0;
  let h = 0, mi = 0;
  if (clock !== null) { h = Math.floor(clock / 60); mi = clock % 60; }
  else if (/\bce soir\b|\bcet apres-midi\b|\bce matin\b/.test(raw)) {
    /* une partie du jour a son heure naturelle — toujours modifiable ensuite */
    h = /\bce soir\b/.test(raw) ? 19 : /\bcet apres-midi\b/.test(raw) ? 15 : 9; mi = 0;
  }
  else if (off === 0) { h = p.h + 1; mi = 0; } // « maintenant » sans heure : l'heure suivante
  else { h = 10; mi = 0; }                      // un jour nommé sans heure : 10 h, modifiable

  let start = zoned(p.y, p.m, p.d + day, h, mi, 0, tz);
  const end = start + (d ?? 60) * 60000;

  /* Le titre : la phrase d'origine, nettoyée de son horaire et de son jour — jamais inventé. */
  let title = text.trim()
    .replace(/\b\d{1,2}\s*(?:h|heures?|:)\s*\d{0,2}\b/gi, ' ')
    .replace(new RegExp(`\\b(${Object.keys(DAYWORD).join('|')}|demain|apr[eè]s-demain|aujourd'hui|ce soir|ce matin|cet apr[eè]s-midi|midi|minuit)\\b( prochain)?`, 'gi'), ' ')
    .replace(/\b(?:dans|pendant|durant)\s+(\d+|[\w-]+)\s*(jours?|semaines?|heures?|minutes?|min|mn)\b/gi, ' ')
    .replace(/^(?:le|la|les|un|une|des|du|de|pour|avec|et|a|au|aux|ce|cet|cette|mon|ma|mes)\b[\s:,-]*/i, '')
    .replace(/[\s,;:.·]+/g, ' ')
    .replace(STOP, '')
    .trim();
  title = TRIM_WORDS(title);
  if (title) title = title[0].toUpperCase() + title.slice(1);

  const cat = CATS.find(([re]) => re.test(raw))?.[1] ?? 'moment';
  const rec = /\b(chaque|tous les|toutes les|hebdomadaire|quotidien)\b/.test(raw)
    ? /\blundi|mardi|mercredi|jeudi|vendredi\b/.test(raw)
      ? { freq: 'weekly' as const, interval: 1, byday: [parts(start, tz).dow] }
      : { freq: 'daily' as const, interval: 1 }
    : null;

  return {
    ok: true,
    moment: { title, start, end, category: cat, kind: 'normal', recurrence: rec, location: '' },
  };
}

export { dayStartPlus };
