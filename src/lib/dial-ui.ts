/**
 * CADRAN — géométrie et modèle de composition
 * ------------------------------------------
 * Une seule source de vérité pour : la taille utile du cadran, les trois
 * registres de temps, et la façon de nommer ce qu'on observe.
 *
 * Ce module ne calcule aucun temps. Il lit `scales.ts` (le moteur existant)
 * et ne fait que décider comment le présenter. Aucun second moteur.
 */

import { SCALES } from './scales';

/* ------------------------------------------------------------------ taille */

export interface CadranGeom {
  /** Diamètre du cadran, en pixels. */
  size: number;
  /** Vrai sous 560 px : le cadran doit simplifier ses libellés. */
  compact: boolean;
  /** Vrai sur grand écran (>= 1024 px). */
  desktop: boolean;
}

/**
 * La taille du cadran.
 *
 * Elle est bornée par le plus petit des deux côtés de la zone disponible, et
 * non plus par un plafond arbitraire. Le cadran occupe donc tout l'espace
 * qu'on lui laisse : c'est la zone, et elle seule, qui décide.
 *
 * `chrome` (haut, bas) est ce que la barre supérieure et la pilule occupent
 * réellement — jamais une constante devinée.
 */
export function cadranGeom({ w, h, chromeTop, chromeBottom, art = false }: {
  w: number; h: number; chromeTop: number; chromeBottom: number; art?: boolean;
}): CadranGeom {
  if (art) return { size: Math.max(220, Math.min(w, h)), compact: Math.min(w, h) < 560, desktop: w >= 1024 };
  const dispo = Math.min(w, Math.max(0, h - chromeTop - chromeBottom));
  const size = Math.max(220, Math.floor(dispo));
  return { size, compact: size < 560, desktop: w >= 1024 };
}

/* --------------------------------------------------------------- registres */

export type Registre = 'fin' | 'recit' | 'vie';

export interface RegistreInfo { id: Registre; label: string; sous: string; dormant?: boolean }

/**
 * Les dix dimensions, groupées en trois registres.
 *
 * Ce groupement ne crée aucune dimension : il décrit celles qui existent
 * (SCALES, dix entrées, inchangé). « Dormant » signale un registre dont
 * l'information ne change pas au fil des secondes — le cadran le dit au lieu
 * de faire semblant de bouger.
 */
export const REGISTRES: RegistreInfo[] = [
  { id: 'fin', label: 'Le temps court', sous: 'Seconde · minute · heure' },
  { id: 'recit', label: 'Le temps raconté', sous: 'Jour · semaine · mois · saison · année' },
  { id: 'vie', label: 'Le temps d’une vie', sous: 'Décennie · vie', dormant: true },
];

export const registreOf = (scale: number): Registre => (scale <= 2 ? 'fin' : scale <= 7 ? 'recit' : 'vie');

/** Les dix dimensions telles que le moteur les déclare. Aucun ajout, aucun retrait. */
export const DIMENSIONS = SCALES.map((s) => ({ id: s.id, label: s.label }));

/* ------------------------------------------------------- ce qu'on observe */

export interface Observation {
  /** L'horloge réelle continue de tourner : elle n'est jamais mise en pause. */
  reelle: boolean;
  /** Un libellé court de la période observée, ex. « 14 mars 2025 ». */
  libelle: string;
  /** Vrai si l'on regarde autre chose que maintenant. */
  ailleurs: boolean;
}

/**
 * Distingue le présent observé de l'heure réelle.
 *
 * C'est une règle de lecture, pas un calcul : le cadran peut montrer le
 * 14 mars 2025 pendant que l'horloge affiche 18 h 42. Sans cette distinction,
 * l'interface affirme une chose fausse — exactement ce que le brief interdit.
 */
export function observation(opts: { follow: boolean; suivre: boolean; libelle: string }): Observation {
  return { reelle: opts.follow, libelle: opts.libelle, ailleurs: !opts.follow };
}

/* -------------------------------------------------------------- accessibilité */

/** Cible tactile minimale : 44 px, ou 24 px si la densité l'exige. */
export const CIBLE = 44;
export const CIBLE_DENSE = 24;

/** Rayon utile du contenu dessiné, dans le repère -500..500 du SVG. */
export const RAYON_CONTENU = 480;
