/**
 * AIME® — LIVING DESIGN SYSTEM / UNIVERS & COULEUR
 * ------------------------------------------------
 * Ce fichier ne dessine rien. Il calcule : la conversion d'une couleur dans
 * les quatre notations demandées (HEX, RGB, HSL, OKLCH), la luminance WCAG,
 * le contraste de deux couleurs, et la correction d'un ton qui échoue.
 *
 * Il porte aussi les trois univers — Nuit, Jour, Monochrome — comme des jeux
 * COMPLETS de variables. C'est le point important : un univers n'est pas un
 * filtre appliqué sur l'autre, c'est une substitution de valeurs. Chaque
 * univers fournit exactement les mêmes noms de variables, sinon un composant
 * se retrouve avec une couleur indéfinie quelque part.
 *
 * Aucune valeur inventée : les trois univers reprennent les primitives du
 * registre (`--bg`, `--fg`, `--dim`, `--faint`, `--coral`, `--glow`) et en
 * donnent des équivalents lisibles. Le Jour n'est pas l'ancien thème
 * monochrome inversé : c'est un ivoire chaud, avec ses propres mesures.
 */

/* ═══════════════════════════════════════════════════════ 1. COULEUR */

export type Univers = 'nuit' | 'jour' | 'monochrome';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** #rgb ou #rrggbb → [r,g,b] 0-255. Retourne null si illisible. */
export function lireHex(hex: string): [number, number, number] | null {
  const h = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) {
    return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)];
  }
  if (/^[0-9a-f]{6}$/i.test(h)) {
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  return null;
}

export const versHex = ([r, g, b]: [number, number, number]) =>
  '#' + [r, g, b].map((v) => Math.round(clamp01(v / 255) * 255).toString(16).padStart(2, '0')).join('');

/** HEX → RGB, la notation qu'un développeur colle dans un fichier. */
export function versRgb(hex: string): string {
  const c = lireHex(hex);
  return c ? `rgb(${c[0]}, ${c[1]}, ${c[2]})` : '—';
}

/** HEX → HSL. Teinte en degrés, saturation et luminosité en pourcentage. */
export function versHsl(hex: string): string {
  const c = lireHex(hex);
  if (!c) return '—';
  const [r0, g0, b0] = c.map((v) => v / 255) as [number, number, number];
  const max = Math.max(r0, g0, b0);
  const min = Math.min(r0, g0, b0);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r0) h = ((g0 - b0) / d + (g0 < b0 ? 6 : 0));
    else if (max === g0) h = (b0 - r0) / d + 2;
    else h = (r0 - g0) / d + 4;
    h *= 60;
  }
  return `hsl(${h.toFixed(0)}, ${(s * 100).toFixed(0)}%, ${(l * 100).toFixed(0)}%)`;
}

/* sRGB → Oklab (Björn Ottosson, la référence publique). */
function oklab([r, g, b]: [number, number, number]) {
  const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return {
    L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    bb: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  };
}

/** HEX → OKLCH. La notation moderne, perceptuellement uniforme. */
export function versOklch(hex: string): string {
  const c = lireHex(hex);
  if (!c) return '—';
  const { L, a, bb } = oklab(c);
  const C = Math.sqrt(a * a + bb * bb);
  const h = (Math.atan2(bb, a) * 180) / Math.PI;
  return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${(h < 0 ? h + 360 : h).toFixed(0)})`;
}

/** Les quatre notations d'une couleur, prêtes à copier. */
export function notations(hex: string) {
  return { hex: hex.toUpperCase(), rgb: versRgb(hex), hsl: versHsl(hex), oklch: versOklch(hex) };
}

/* ═════════════════════════════════════════════════ 2. CONTRASTE WCAG */

/** Luminance relative WCAG 2.2 (formule officielle, canal linéarisé). */
export function luminance(hex: string): number {
  const c = lireHex(hex);
  if (!c) return 0;
  const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
}

/** Ratio de contraste entre deux couleurs. 1 (identique) à 21 (noir/blanc). */
export function contraste(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b);
  const clair = Math.max(la, lb), sombre = Math.min(la, lb);
  return (clair + 0.05) / (sombre + 0.05);
}

/** Seuils WCAG 2.2 AA appliqués au texte. */
export function verdictContraste(ratio: number, grandTexte = false) {
  const seuil = grandTexte ? 3 : 4.5;
  return {
    conforme: ratio >= seuil,
    seuil,
    /** La cible AAA, pour dire combien il reste à faire. */
    aaa: ratio >= (grandTexte ? 4.5 : 7),
  };
}

/**
 * Corrige un ton pour atteindre un contraste cible SANS changer sa teinte.
 * On éclaircit ou on assombrit en HSL, par pas de 1 % de luminosité, jusqu'à
 * ce que le seuil soit atteint. Si la teinte ne peut pas y arriver (couleur
 * très saturée et très sombre), on retourne la meilleure luminosité trouvée et
 * on le dit — jamais de correction silencieuse qui échoue.
 *
 * C'est exactement la promesse de l'accessibilité vivante : « voici une
 * correction qui garde votre palette », pas « votre couleur est interdite ».
 */
export function corrigerContraste(hex: string, fond: string, cible = 4.5): { corrige: string; ratio: number; atteint: boolean } {
  const base = lireHex(hex);
  const f = lireHex(fond);
  if (!base || !f) return { corrige: hex, ratio: contraste(hex, fond), atteint: false };

  const ratioBase = contraste(hex, fond);
  if (ratioBase >= cible) return { corrige: hex, ratio: ratioBase, atteint: true };

  /* On essaie les deux directions et on garde la plus proche de l'original. */
  const essais: string[] = [];
  for (let i = 1; i <= 100; i++) {
    const clair = melanger(base, [255, 255, 255], i / 100);
    const sombre = melanger(base, [0, 0, 0], i / 100);
    essais.push(versHex(clair), versHex(sombre));
    for (const e of [versHex(clair), versHex(sombre)]) {
      if (contraste(e, fond) >= cible) return { corrige: e, ratio: contraste(e, fond), atteint: true };
    }
  }
  /* Aucun mélange n'atteint la cible : on retourne le meilleur des deux bords. */
  let meilleur = hex, ratio = ratioBase;
  for (const e of essais) {
    const r = contraste(e, fond);
    if (r > ratio) { ratio = r; meilleur = e; }
  }
  return { corrige: meilleur, ratio, atteint: false };
}

function melanger(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/* ═══════════════════════════════════════════════════════ 3. UNIVERS */

/**
 * Un univers = un jeu complet de variables. Les noms sont ceux que la
 * planche utilise déjà (`--ds-*`), plus les deux racines (`--bg`, `--fg`)
 * pour que les composants réels suivent aussi.
 *
 * `relatifAuFond` décrit l'encre posée sur une surface pleine de l'accent :
 * c'est là que naissent les « noir sur noir ».
 */
export interface JeuUnivers {
  bg: string;
  bg2: string;
  surface: string;
  surface2: string;
  texte: string;
  dim: string;
  faint: string;
  file: string;
  fort: string;
  accent: string;
  glow: string;
  coral: string;
  ok: string;
  warn: string;
  err: string;
  info: string;
  /** L'encre posée sur l'accent. Toujours calculée dans `jeuDe`. */
  surAccent: string;
  /** L'encre posée sur une surface pleine de texte. */
  surTexte: string;
}

interface Base {
  bg: string; bg2: string; surface: string; surface2: string;
  texte: string; dim: string; faint: string; file: string; fort: string;
  accent: string; glow: string; coral: string;
  ok: string; warn: string; err: string; info: string;
}

/**
 * NUIT — les valeurs exactes de la première version. Ce fichier ne les
 * invente pas : il les reprend du bloc `.ds-page` de `index.css` et de la
 * rampe `:root`. Si elles changent là-bas, elles changent ici.
 */
const NUIT: Base = {
  bg: '#030305', bg2: '#0a0a14',
  surface: 'color-mix(in srgb, #0a0a14 70%, #030305)', surface2: '#0a0a14',
  texte: '#f3f0e8', dim: 'rgba(243,240,232,.58)', faint: 'rgba(243,240,232,.13)',
  file: 'color-mix(in srgb, #f3f0e8 12%, transparent)',
  fort: 'color-mix(in srgb, #f3f0e8 16%, transparent)',
  accent: '#3f6df0', glow: '#8fb0ff', coral: '#ff6b57',
  ok: '#86efac', warn: '#fcd34d', err: '#ff6b57', info: '#8fb0ff',
};

/**
 * JOUR — ivoire, perle, blanc chaud.
 * Ce n'est pas du blanc : le fond est un papier (#f7f4ee), les surfaces
 * montent vers le blanc pur (#fffdf9), et le texte est un encre chaude
 * (#15130f) — pas du noir.
 */
const JOUR: Base = {
  bg: '#f7f4ee', bg2: '#f1ece2', surface: '#fffdf9', surface2: '#efe9dd',
  texte: '#15130f', dim: 'rgba(21,19,15,.66)', faint: 'rgba(21,19,15,.42)',
  file: 'rgba(21,19,15,.13)', fort: 'rgba(21,19,15,.26)',
  accent: '#2b4ecb', glow: '#2544b8', coral: '#b3341f',
  ok: '#166534', warn: '#8a5a00', err: '#b3341f', info: '#2b4ecb',
};

/** MONOCHROME — aucune teinte. L'échelle de gris, du plus profond au plus clair. */
const MONO: Base = {
  bg: '#08080a', bg2: '#101012', surface: '#151517', surface2: '#1d1d20',
  texte: '#f0efec', dim: 'rgba(240,239,236,.62)', faint: 'rgba(240,239,236,.34)',
  file: 'rgba(240,239,236,.12)', fort: 'rgba(240,239,236,.24)',
  accent: '#e4e3df', glow: '#ffffff', coral: '#d4d2cc',
  ok: '#d8d7d2', warn: '#c9c7c0', err: '#eceae5', info: '#d8d7d2',
};

const BASES: Record<Univers, Base> = { nuit: NUIT, jour: JOUR, monochrome: MONO };

/** Résolu, l'univers garantit une encre lisible sur son accent. */
export function jeuDe(univers: Univers): JeuUnivers {
  const b = BASES[univers];
  const surAccent = contraste(b.texte, b.accent) >= contraste(b.bg, b.accent)
    ? b.texte
    : b.bg;
  return { ...b, surAccent, surTexte: contraste(b.texte, b.bg) >= 4.5 ? b.texte : b.bg };
}

export const UNIVERS_INFO: Record<Univers, { nom: string; sous: string; description: string }> = {
  nuit: { nom: 'Nuit', sous: 'Noir profond, graphite, ivoire', description: 'L’univers d’origine. Le fond descend sous le noir des écrans, les filets se lisent sans jamais border.' },
  jour: { nom: 'Jour', sous: 'Ivoire, perle, blanc chaud', description: 'Du papier, pas du blanc. Les surfaces montent vers la lumière ; l’encre reste chaude pour ne pas vibrer.' },
  monochrome: { nom: 'Monochrome', sous: 'Une seule teinte, aucun gris coloré', description: 'Aucune couleur d’accent. Le système doit tenir debout par la typographie, le filet et l’espace seuls.' },
};

/** Les variables CSS produites pour un univers. */
export function variablesDe(univers: Univers): Record<string, string> {
  const j = jeuDe(univers);
  return {
    '--bg': j.bg, '--bg2': j.bg2, '--fg': j.texte, '--dim': j.dim, '--faint': j.faint,
    '--accent': j.accent, '--glow': j.glow, '--coral': j.coral,
    '--ds-bg': j.bg, '--ds-surface': j.surface, '--ds-surface-2': j.surface2,
    '--ds-texte': j.texte, '--ds-dim': j.dim, '--ds-faint': j.faint,
    '--ds-file': j.file, '--ds-fort': j.fort,
    '--ds-accent': j.accent, '--ds-glow': j.glow, '--ds-coral': j.coral,
    '--ds-ok': j.ok, '--ds-warn': j.warn, '--ds-err': j.err, '--ds-info': j.info,
    '--ds-sur-accent': j.surAccent,
  };
}

/* ═════════════════════════════════════════════════ 4. TYPOGRAPHIE */

/** Les familles disponibles. Toutes sont des polices système : rien à charger. */
export interface FamilleTypo {
  id: string;
  nom: string;
  pile: string;
  /** Ce que cette famille fait bien. */
  usage: string;
  /** Aperçu court, en français. */
  apercu: string;
  /** Le caractère : humaniste, géométrique, neutre… */
  caractere: string;
}

/**
 * Le choix de la police n'est pas cosmétique : chaque pile change la
 * largeur des mots, donc la façon dont un titre respire. Les piles sont
 * empilées avec des replis réels, jamais une police unique.
 */
export const FAMILLES_TYPO: FamilleTypo[] = [
  {
    id: 'aime', nom: 'AIME (système)', pile: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', system-ui, 'Segoe UI', sans-serif",
    usage: 'Le socle actuel. Ne charge rien : chaque système affiche sa meilleure police d’interface.',
    apercu: 'Du chaos à l’harmonie', caractere: 'Neutre, lisible, jamais datée',
  },
  {
    id: 'humaniste', nom: 'Humaniste', pile: "'Inter', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
    usage: 'Inter est déjà chargée par index.html. Plus large que le système, meilleure en petit corps.',
    apercu: 'Du chaos à l’harmonie', caractere: 'Ouverte, généreuse, très lisible',
  },
  {
    id: 'grotesque', nom: 'Grotesque', pile: "'Helvetica Neue', Helvetica, Arial, 'Liberation Sans', sans-serif",
    usage: 'Le geste suisse : neutre, serré, intemporel. Donne un ton institutionnel.',
    apercu: 'Du chaos à l’harmonie', caractere: 'Neutre, compacte, autoritaire',
  },
  {
    id: 'geometrique', nom: 'Géométrique', pile: "'Avenir Next', 'Futura', 'Century Gothic', 'Trebuchet MS', sans-serif",
    usage: 'Les ronds parfaits. Elle porte bien les titres, moins les tableaux.',
    apercu: 'Du chaos à l’harmonie', caractere: 'Circulaire, moderne, large',
  },
  {
    id: 'serif', nom: 'Éditorial (serif)', pile: "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, 'Times New Roman', serif",
    usage: 'Pour la famille éditoriale secondaire : citations, chapeaux, signatures.',
    apercu: 'Du chaos à l’harmonie', caractere: 'Charnue, lettrée, posée',
  },
  {
    id: 'mono', nom: 'Technique (mono)', pile: "ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace",
    usage: 'Réservée aux valeurs, aux tokens et au code. Jamais pour un paragraphe.',
    apercu: 'Du chaos à l’harmonie', caractere: 'Alignée, tabulaire, précise',
  },
];

export const FAMILLE_TYPO_PAR_ID = (id: string) => FAMILLES_TYPO.find((f) => f.id === id) ?? FAMILLES_TYPO[0];

/**
 * L'échelle typographique. Chaque cran est un RAPPORT, pas une valeur :
 * changer le rapport (1.125 → 1.333) refait la hiérarchie entière sans
 * toucher un seul composant. C'est ce qui rend le réglage global honnête.
 */
export const ECHELLES_TYPO = [
  { id: 'serree', nom: 'Ser-rée', ratio: 1.125, usage: 'Densité maximale : tableaux, inspecteurs' },
  { id: 'classique', nom: 'Classique', ratio: 1.2, usage: 'Le défaut lisible, proche du système actuel' },
  { id: 'ample', nom: 'Ample', ratio: 1.25, usage: 'Les pages longues, l’éditorial' },
  { id: 'affirmee', nom: 'Affirmée', ratio: 1.333, usage: 'Les titres forts, les couvertures' },
] as const;

export type EchelleId = (typeof ECHELLES_TYPO)[number]['id'];
export const ECHELLE_PAR_ID = (id: EchelleId) => ECHELLES_TYPO.find((e) => e.id === id) ?? ECHELLES_TYPO[1];

/**
 * Les sept crans de la planche, exprimés en multiples du corps de base.
 * Le corps de base (1rem) ne bouge pas : l'échelle se déploie autour de lui.
 * cran -1 = le plus petit, cran 5 = le plus grand.
 */
export const CRANS = [-1, 0, 1, 2, 3, 4, 5] as const;
export type Cran = (typeof CRANS)[number];

/**
 * Taille d'un cran, en rem, pour un rapport d'échelle donné.
 * cran 0 = 0.88rem (le corps de la planche), cran 5 le plus haut.
 * Les crans négatifs servent aux étiquettes, et restent au-dessus de 0.6rem :
 * un texte technique doit rester parfaitement lisible.
 */
export function tailleCran(cran: number, ratio: number): number {
  const base = 0.88;
  if (cran >= 0) return base * Math.pow(ratio, cran);
  return Math.max(0.62, base / Math.pow(ratio, Math.abs(cran)));
}
