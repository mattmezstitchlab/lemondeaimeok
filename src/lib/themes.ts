import type { ThemeId } from './types';

export interface Theme {
  id: ThemeId; label: string; blurb: string;
  vars: Record<string, string>;
  ticks: 'baton' | 'dot' | 'thin' | 'square';
  numerals: 'all' | 'cardinal' | 'none';
  cap: 'round' | 'butt' | 'square';
  stars: boolean; polygon: boolean; organic: boolean; mono: boolean; serifNumerals: boolean;
}

export const THEMES: Record<ThemeId, Theme> = {
  horlogerie: {
    id: 'horlogerie', label: 'Horlogerie', blurb: 'Noir absolu, ivoire, graduations de manufacture.',
    vars: { bg: '#000000', bg2: '#0b0b0b', fg: '#f6f5ff', dim: 'rgba(246,245,255,.7)', faint: 'rgba(200,196,255,.15)', accent: '#3f6df0', glow: '#8fb0ff' },
    ticks: 'baton', numerals: 'all', cap: 'round', stars: false, polygon: false, organic: false, mono: false, serifNumerals: false,
  },
  astronomique: {
    id: 'astronomique', label: 'Astronomique', blurb: 'Orbites, poussière d’étoiles, nuit profonde.',
    vars: { bg: '#000000', bg2: '#0b0b0b', fg: '#e2e6ff', dim: 'rgba(226,230,255,.7)', faint: 'rgba(160,170,255,.14)', accent: '#3f6df0', glow: '#9db8ff' },
    ticks: 'dot', numerals: 'all', cap: 'round', stars: true, polygon: false, organic: false, mono: false, serifNumerals: false,
  },
  minimaliste: {
    id: 'minimaliste', label: 'Minimaliste', blurb: 'Presque rien. Quatre repères et la lumière.',
    vars: { bg: '#000000', bg2: '#0b0b0b', fg: '#ffffff', dim: 'rgba(255,255,255,.7)', faint: 'rgba(255,255,255,.09)', accent: '#4a78f5', glow: '#a6c0ff' },
    ticks: 'thin', numerals: 'cardinal', cap: 'round', stars: false, polygon: false, organic: false, mono: false, serifNumerals: false,
  },
  organique: {
    id: 'organique', label: 'Organique', blurb: 'Encre vivante, traits qui respirent.',
    vars: { bg: '#000000', bg2: '#0b0b0b', fg: '#efeaf7', dim: 'rgba(239,234,247,.7)', faint: 'rgba(239,234,247,.12)', accent: '#4a78f5', glow: '#a6c0ff' },
    ticks: 'dot', numerals: 'cardinal', cap: 'round', stars: false, polygon: false, organic: true, mono: false, serifNumerals: true,
  },
  geometrique: {
    id: 'geometrique', label: 'Géométrique', blurb: 'Polygones, angles vifs, indigo électrique.',
    vars: { bg: '#000000', bg2: '#0b0b0b', fg: '#ffffff', dim: 'rgba(255,255,255,.7)', faint: 'rgba(129,140,248,.2)', accent: '#3f6df0', glow: '#9db8ff' },
    ticks: 'square', numerals: 'all', cap: 'butt', stars: false, polygon: true, organic: false, mono: false, serifNumerals: false,
  },
  monochrome: {
    id: 'monochrome', label: 'Monochrome', blurb: 'Encre sur papier. Un seul ton.',
    vars: { bg: '#f4f2ec', bg2: '#e9e6dd', fg: '#0b0b0d', dim: 'rgba(11,11,13,.7)', faint: 'rgba(11,11,13,.14)', accent: '#0b0b0d', glow: '#0b0b0d' },
    ticks: 'thin', numerals: 'all', cap: 'butt', stars: false, polygon: false, organic: false, mono: true, serifNumerals: true,
  },
};

const NAVY = ['#10286b', '#0a1c4d', '#0c2a63', '#07153a'];
const CLOUDS: Record<ThemeId, string[]> = {
  horlogerie: NAVY, astronomique: NAVY, minimaliste: ['#0d1f55', '#08143a', '#0a1f4a', '#060f2a'], organique: NAVY, geometrique: NAVY,
  monochrome: ['#e7ebf5', '#f1f3f8', '#dfe6f4', '#f4f1ea'],
};

export function applyTheme(id: ThemeId, accent?: string) {
  const t = THEMES[id] || THEMES.horlogerie;
  const r = document.documentElement;
  for (const [k, v] of Object.entries(t.vars)) r.style.setProperty(`--${k}`, v);
  if (accent && !t.mono && !['#7c6cff', '#6366f1', '#a78bfa'].includes(accent.toLowerCase())) { r.style.setProperty('--accent', accent); r.style.setProperty('--glow', accent); }
  r.style.setProperty('--coral', t.mono ? '#b3261e' : '#ff6b57');
  r.style.setProperty('--ink', t.mono ? '#f4f2ec' : '#030305');
  CLOUDS[id].forEach((c, i) => r.style.setProperty(`--c${i + 1}`, c));
  r.style.setProperty('--glass', t.mono ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.07)');
  r.style.setProperty('--glass-2', t.mono ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.11)');
  r.style.setProperty('--glass-b', t.mono ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.18)');
  r.style.setProperty('--glass-hi', t.mono ? 'rgba(255,255,255,1)' : 'rgba(255,255,255,.24)');
  r.dataset.theme = id;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.vars.bg);
}

export const PERSON_COLORS = ['#f0abfc', '#7dd3fc', '#fde68a', '#86efac', '#fdba74', '#a5b4fc', '#fca5a5', '#5eead4'];
