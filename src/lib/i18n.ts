export type Lang = 'fr' | 'en' | 'es' | 'de' | 'it' | 'pt';
export const LANGS: { id: Lang; label: string; native: string; locale: string }[] = [
  { id: 'fr', label: 'Français', native: 'Français', locale: 'fr-FR' }, { id: 'en', label: 'English', native: 'English', locale: 'en-GB' }, { id: 'es', label: 'Español', native: 'Español', locale: 'es-ES' },
  { id: 'de', label: 'Deutsch', native: 'Deutsch', locale: 'de-DE' }, { id: 'it', label: 'Italiano', native: 'Italiano', locale: 'it-IT' }, { id: 'pt', label: 'Português', native: 'Português', locale: 'pt-PT' },
];
let cur: Lang = 'fr';
export const getLang = () => cur;
export const intlLocale = () => LANGS.find((l) => l.id === cur)?.locale || 'fr-FR';
export function setLang(l: Lang) { cur = LANGS.some((x) => x.id === l) ? l : 'fr'; if (typeof document !== 'undefined') document.documentElement.lang = cur; }
export function detectLang(): Lang { const n = (typeof navigator !== 'undefined' ? navigator.language : 'fr').slice(0, 2) as Lang; return LANGS.some((x) => x.id === n) ? n : 'fr'; }

/* [français, anglais, espagnol, allemand, italien, portugais] — le français sert de clé. */
import { TR } from './translations';
const IDX: Record<Lang, number> = { fr: 0, en: 1, es: 2, de: 3, it: 4, pt: 5 };
const MAP = new Map<string, string[]>(TR.map((r) => [r[0], r]));
export function t(fr: string, vars?: Record<string, string | number>): string {
  const row = cur === 'fr' ? undefined : MAP.get(fr);
  let s = row ? row[IDX[cur]] || row[1] || fr : fr;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
export const hasTr = (fr: string) => MAP.has(fr);
