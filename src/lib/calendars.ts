import { getLang, intlLocale } from './i18n';
import { parts } from './tz';

export const CALENDARS: { id: string; fr: string }[] = [
  { id: 'islamic-umalqura', fr: 'Hégirien (Umm al-Qura)' }, { id: 'islamic-civil', fr: 'Hégirien (civil)' }, { id: 'hebrew', fr: 'Hébraïque' }, { id: 'chinese', fr: 'Chinois' },
  { id: 'persian', fr: 'Persan (solaire)' }, { id: 'indian', fr: 'Indien national' }, { id: 'buddhist', fr: 'Bouddhiste' }, { id: 'japanese', fr: 'Japonais (ères)' }, { id: 'coptic', fr: 'Copte' }, { id: 'ethiopic', fr: 'Éthiopien' },
];
export function fmtCal(ts: number, tz: string, cal: string): string {
  try { return new Intl.DateTimeFormat(`${intlLocale()}-u-ca-${cal}`, { timeZone: tz, day: 'numeric', month: 'long', year: 'numeric' }).format(ts); } catch { return ''; }
}

/* ---------- jours fériés calculés localement ---------- */
export const COUNTRIES: { id: string; fr: string }[] = [{ id: 'FR', fr: 'France' }, { id: 'BE', fr: 'Belgique' }, { id: 'DE', fr: 'Allemagne' }, { id: 'GB', fr: 'Royaume-Uni (Angleterre)' }, { id: 'ES', fr: 'Espagne' }, { id: 'IT', fr: 'Italie' }, { id: 'US', fr: 'États-Unis (fédéral)' }];
function easter(y: number): [number, number] {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return [mo, da];
}
const key = (m: number, d: number) => `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const addD = (y: number, m: number, d: number, n: number): [number, number] => { const t = new Date(Date.UTC(y, m - 1, d + n)); return [t.getUTCMonth() + 1, t.getUTCDate()]; };
const nth = (y: number, m: number, wd: number, n: number): [number, number] => { const f = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); return [m, 1 + ((wd - f + 7) % 7) + 7 * (n - 1)]; };
const lastWd = (y: number, m: number, wd: number): [number, number] => { const last = new Date(Date.UTC(y, m, 0)); const dd = last.getUTCDate(); return [m, dd - ((last.getUTCDay() - wd + 7) % 7)]; };
type H = [number, number, string, string];
export function holidays(country: string, y: number): Map<string, { fr: string; en: string }> {
  const [em, ed] = easter(y); const E = (n: number) => addD(y, em, ed, n); const out: H[] = [];
  const add = (md: [number, number], fr: string, en: string) => out.push([md[0], md[1], fr, en]);
  const NY = () => add([1, 1], 'Jour de l’An', 'New Year’s Day'), XM = () => add([12, 25], 'Noël', 'Christmas Day');
  const EM = () => add(E(1), 'Lundi de Pâques', 'Easter Monday'), GF = () => add(E(-2), 'Vendredi saint', 'Good Friday'), AS = () => add(E(39), 'Ascension', 'Ascension Day'), WM = () => add(E(50), 'Lundi de Pentecôte', 'Whit Monday'), LD = () => add([5, 1], 'Fête du Travail', 'Labour Day');
  if (country === 'FR') { NY(); EM(); LD(); add([5, 8], 'Victoire 1945', 'Victory in Europe Day'); AS(); WM(); add([7, 14], 'Fête nationale', 'Bastille Day'); add([8, 15], 'Assomption', 'Assumption'); add([11, 1], 'Toussaint', 'All Saints’ Day'); add([11, 11], 'Armistice 1918', 'Armistice Day'); XM(); }
  if (country === 'BE') { NY(); EM(); LD(); AS(); WM(); add([7, 21], 'Fête nationale', 'National Day'); add([8, 15], 'Assomption', 'Assumption'); add([11, 1], 'Toussaint', 'All Saints’ Day'); add([11, 11], 'Armistice', 'Armistice Day'); XM(); }
  if (country === 'DE') { NY(); GF(); EM(); LD(); AS(); WM(); add([10, 3], 'Jour de l’Unité allemande', 'German Unity Day'); XM(); add([12, 26], 'Lendemain de Noël', 'Boxing Day'); }
  if (country === 'GB') { NY(); GF(); EM(); add(nth(y, 5, 1, 1), 'Early May bank holiday', 'Early May bank holiday'); add(lastWd(y, 5, 1), 'Spring bank holiday', 'Spring bank holiday'); add(lastWd(y, 8, 1), 'Summer bank holiday', 'Summer bank holiday'); XM(); add([12, 26], 'Boxing Day', 'Boxing Day'); }
  if (country === 'ES') { NY(); add([1, 6], 'Épiphanie', 'Epiphany'); GF(); LD(); add([8, 15], 'Assomption', 'Assumption'); add([10, 12], 'Fête nationale d’Espagne', 'National Day of Spain'); add([11, 1], 'Toussaint', 'All Saints’ Day'); add([12, 6], 'Jour de la Constitution', 'Constitution Day'); add([12, 8], 'Immaculée Conception', 'Immaculate Conception'); XM(); }
  if (country === 'IT') { NY(); add([1, 6], 'Épiphanie', 'Epiphany'); EM(); add([4, 25], 'Fête de la Libération', 'Liberation Day'); LD(); add([6, 2], 'Fête de la République', 'Republic Day'); add([8, 15], 'Assomption', 'Assumption'); add([11, 1], 'Toussaint', 'All Saints’ Day'); add([12, 8], 'Immaculée Conception', 'Immaculate Conception'); XM(); add([12, 26], 'Saint-Étienne', 'St. Stephen’s Day'); }
  if (country === 'US') { NY(); add(nth(y, 1, 1, 3), 'Martin Luther King Jr. Day', 'Martin Luther King Jr. Day'); add(nth(y, 2, 1, 3), 'Presidents’ Day', 'Presidents’ Day'); add(lastWd(y, 5, 1), 'Memorial Day', 'Memorial Day'); add([6, 19], 'Juneteenth', 'Juneteenth'); add([7, 4], 'Fête de l’Indépendance', 'Independence Day'); add(nth(y, 9, 1, 1), 'Labor Day', 'Labor Day'); add(nth(y, 10, 1, 2), 'Columbus Day', 'Columbus Day'); add([11, 11], 'Veterans Day', 'Veterans Day'); add(nth(y, 11, 4, 4), 'Thanksgiving', 'Thanksgiving'); XM(); }
  return new Map(out.map(([m, d, fr, en]) => [key(m, d), { fr, en }]));
}
const hc = new Map<string, Map<string, { fr: string; en: string }>>();
export function holidayOf(ts: number, tz: string, country?: string): string | null {
  if (!country) return null; const p = parts(ts, tz); const k = `${country}${p.y}`;
  let m = hc.get(k); if (!m) { m = holidays(country, p.y); hc.set(k, m); }
  const h = m.get(key(p.m, p.d)); return h ? (getLang() === 'fr' ? h.fr : h.en) : null;
}

import { moon } from './astro';
import { t as tr } from './i18n';
/** Lignes d'information d'un jour : calendrier secondaire, jour férié, lune. */
export function dayExtras(ts: number, tz: string, o: { calSecondary?: string; holidays?: string; moonOn?: boolean }): string[] {
  const out: string[] = []; const noon = ts + 12 * 36e5;
  const h = holidayOf(noon, tz, o.holidays || undefined); if (h) out.push(h);
  if (o.calSecondary) { const s = fmtCal(noon, tz, o.calSecondary); if (s) out.push(s); }
  if (o.moonOn) out.push(`\u263e ${tr(moon(noon).name)}`);
  return out;
}
export function upcomingHolidays(country: string, from: number, tz: string, n = 6): { ts: number; name: string }[] {
  const out: { ts: number; name: string }[] = []; const p0 = parts(from, tz);
  for (let y = p0.y; y <= p0.y + 1 && out.length < n; y++) {
    const m = holidays(country, y);
    for (const [k, v] of [...m.entries()].sort()) { const [mo, d] = k.split('-').map(Number); const ts = Date.UTC(y, mo - 1, d, 12); if (ts >= from - 36e5 * 12) out.push({ ts, name: getLang() === 'fr' ? v.fr : v.en }); }
  }
  return out.slice(0, n);
}
