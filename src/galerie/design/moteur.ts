/**
 * AIME® — LIVING DESIGN SYSTEM / MOTEUR DE RÉGLAGES
 * ------------------------------------------------
 * Une source. Plusieurs expressions. Trois portées.
 *
 *   GLOBAL   ce que toutes les compositions héritent.
 *   FAMILLE  ce qui s'applique aux composants de même nature.
 *   LOCAL    ce qui ne touche QUE l'objet sélectionné.
 *
 * La résolution est une cascade, dans cet ordre, comme en CSS : global, puis
 * famille, puis local. Un réglage local n'est donc pas « différent » : il est
 * une EXCEPTION, et l'interface le montre comme telle — « hérité » ou
 * « exception », avec la valeur d'origine et le bouton de retour.
 *
 * Deux principes :
 *  1. tout est en mémoire, rien n'est appliqué à la production, rien n'est
 *     écrit dans le stockage sans que la personne le demande explicitement ;
 *  2. une sauvegarde exportée peut être réimportée à l'identique. C'est
 *     testé, pas supposé.
 *
 * Le moteur produit deux choses : des variables CSS (ce qui se voit) et une
 * description lisible (ce qui se comprend). Les deux viennent du même état.
 */

import { useCallback, useMemo, useRef, useState } from 'react';
import {
  jeuDe, tailleCran, FAMILLE_TYPO_PAR_ID, ECHELLE_PAR_ID, variablesDe,
  type Univers, type EchelleId,
} from './univers';

/* ═════════════════════════════════════════════════ 1. LE MODÈLE */

export type Portee = 'global' | 'famille' | 'local';

/** Les neuf catégories du panneau. Repliables une par une. */
export type CategorieId =
  | 'typographie' | 'couleurs' | 'espacements' | 'rayons' | 'bordures'
  | 'ombres' | 'densite' | 'icones' | 'animations' | 'univers';

export interface Categorie {
  id: CategorieId;
  nom: string;
  /** Ce que cette catégorie change réellement, en une phrase. */
  effet: string;
  glyphe: string;
}

export const CATEGORIES: Categorie[] = [
  { id: 'univers', nom: 'Univers', effet: 'Jour, Nuit ou Monochrome — un jeu complet de couleurs, pas un filtre.', glyphe: '◐' },
  { id: 'typographie', nom: 'Typographie', effet: 'Familles, graisses, échelle, interlignage, interlettrage. Le corps de base ne bouge pas.', glyphe: 'Aa' },
  { id: 'couleurs', nom: 'Couleurs et chroma', effet: 'Les tons d’accent, d’encre et de signal. Le chroma règle la saturation globale.', glyphe: '◍' },
  { id: 'espacements', nom: 'Espacements', effet: 'Un seul multiplicateur pour tous les intervalles internes.', glyphe: '⇥' },
  { id: 'rayons', nom: 'Rayons', effet: 'L’arrondi des boutons, des cartes, des champs et des pilules.', glyphe: '◜' },
  { id: 'bordures', nom: 'Bordures', effet: 'L’épaisseur du filet : c’est lui qui dessine le système.', glyphe: '▭' },
  { id: 'ombres', nom: 'Ombres', effet: 'L’intensité de la profondeur. À zéro, tout est à plat.', glyphe: '◫' },
  { id: 'densite', nom: 'Densité', effet: 'La hauteur des contrôles et la respiration des blocs.', glyphe: '☰' },
  { id: 'icones', nom: 'Icônes', effet: 'La taille de tous les pictogrammes, proportionnellement.', glyphe: '✦' },
  { id: 'animations', nom: 'Animations', effet: 'La durée des transitions. À zéro, tout répond instantanément.', glyphe: '↝' },
];

/** Les valeurs globales. Chaque champ est un réglage réel. */
export interface GlobalReglages {
  univers: Univers;

  /* typographie */
  policeTitre: string;
  policeTexte: string;
  policeEditoriale: string;
  graisseTitre: number;
  graisseTexte: number;
  echelle: EchelleId;
  interlignage: number;
  interlettrage: number;

  /* couleurs — `null` = « je suis l'univers ».
     C'est le défaut, et c'est important : si l'encre était figée en dur,
     passer en univers Jour donnerait du texte ivoire sur fond ivoire.
     C'est exactement le défaut que le système prétend interdire. */
  accent: string | null;
  encre: string | null;
  chroma: number;

  /* géométrie */
  espacement: number;
  rayonBouton: number;
  rayonCarte: number;
  rayonChamp: number;
  rayonPilule: number;
  bordure: number;
  ombre: number;
  densite: number;
  icone: number;
  duree: number;
}

export const GLOBAL_DEFAUT: GlobalReglages = {
  univers: 'nuit',
  policeTitre: 'aime',
  policeTexte: 'aime',
  policeEditoriale: 'serif',
  graisseTitre: 300,
  graisseTexte: 400,
  echelle: 'classique',
  interlignage: 1.55,
  interlettrage: 0,
  accent: null,
  encre: null,
  chroma: 100,
  espacement: 100,
  rayonBouton: 2,
  rayonCarte: 4,
  rayonChamp: 3,
  rayonPilule: 999,
  bordure: 1,
  ombre: 100,
  densite: 100,
  icone: 100,
  duree: 150,
};

/**
 * Les familles d'objets. Une famille n'est pas une rubrique de documentation :
 * c'est un GROUPE DE COMPOSANTS qui partagent une géométrie. Régler la famille
 * « Boutons » change tous les boutons de la planche, et le dit.
 */
export const FAMILLES_OBJETS = [
  { id: 'boutons', nom: 'Boutons', sous: 'les 10 natures, les 9 états' },
  { id: 'champs', nom: 'Champs', sous: 'saisie, curseurs, sélecteurs' },
  { id: 'cartes', nom: 'Cartes et conteneurs', sous: 'surfaces, panneaux, blocs' },
  { id: 'pilules', nom: 'Pilules et pastilles', sous: 'chips, avatars, étiquettes' },
  { id: 'typographie', nom: 'Textes', sous: 'titres, corps, mentions' },
  { id: 'donnees', nom: 'Données et cadrans', sous: 'jauges, anneaux, timelines' },
] as const;
export type FamilleObjet = (typeof FAMILLES_OBJETS)[number]['id'];

/** Les objets qu'on peut sélectionner dans la planche. */
export const OBJETS = [
  { id: 'bouton-primaire', nom: 'Bouton primaire', famille: 'boutons' },
  { id: 'bouton-contour', nom: 'Bouton contour', famille: 'boutons' },
  { id: 'bouton-icone', nom: 'Bouton icône', famille: 'boutons' },
  { id: 'champ', nom: 'Champ de saisie', famille: 'champs' },
  { id: 'curseur', nom: 'Curseur', famille: 'champs' },
  { id: 'segment', nom: 'Contrôle segmenté', famille: 'champs' },
  { id: 'carte', nom: 'Carte', famille: 'cartes' },
  { id: 'panneau', nom: 'Panneau de propriétés', famille: 'cartes' },
  { id: 'pilule', nom: 'Pilule AI · ✦ · ME', famille: 'pilules' },
  { id: 'chip', nom: 'Chip de sélection', famille: 'pilules' },
  { id: 'avatar', nom: 'Avatar', famille: 'pilules' },
  { id: 'titre', nom: 'Titre de section', famille: 'typographie' },
  { id: 'corps', nom: 'Corps de texte', famille: 'typographie' },
  { id: 'mention', nom: 'Mention technique', famille: 'typographie' },
  { id: 'jauge', nom: 'Cadran / anneau', famille: 'donnees' },
  { id: 'timeline', nom: 'Timeline', famille: 'donnees' },
] as const;
export type ObjetId = (typeof OBJETS)[number]['id'];
export const OBJET_PAR_ID = (id: string) => OBJETS.find((o) => o.id === id);

/**
 * Les sept réglages qu'une famille ou un objet peut SURCHARGER. Ce n'est pas
 * une liste de commodité : c'est la liste des décisions qui ont un sens à
 * l'échelle d'un groupe. Tout le reste est global, par choix — un système qui
 * permet tout surcharge tout, et ne dit plus rien.
 */
export interface Surreglables {
  rayon: number | null;
  bordure: number | null;
  espacement: number | null;
  densite: number | null;
  graisse: number | null;
  taille: number | null;
  accent: string | null;
  ombre: number | null;
}

export const SURR_DEFAUT: Surreglables = {
  rayon: null, bordure: null, espacement: null, densite: null,
  graisse: null, taille: null, accent: null, ombre: null,
};

export const SURR_LABELS: { cle: keyof Surreglables; nom: string; min?: number; max?: number; pas?: number; unite: string }[] = [
  { cle: 'rayon', nom: 'Rayon', min: 0, max: 999, pas: 1, unite: 'px' },
  { cle: 'bordure', nom: 'Bordure', min: 0, max: 4, pas: 0.5, unite: 'px' },
  { cle: 'espacement', nom: 'Espacement', min: 60, max: 160, pas: 1, unite: '%' },
  { cle: 'densite', nom: 'Densité', min: 70, max: 140, pas: 1, unite: '%' },
  { cle: 'graisse', nom: 'Graisse', min: 200, max: 800, pas: 100, unite: '' },
  { cle: 'taille', nom: 'Taille de texte', min: 0.7, max: 2, pas: 0.05, unite: 'rem' },
  { cle: 'ombre', nom: 'Ombre', min: 0, max: 200, pas: 5, unite: '%' },
];

export interface EtatReglages {
  global: GlobalReglages;
  familles: Partial<Record<FamilleObjet, Surreglables>>;
  locaux: Partial<Record<ObjetId, Surreglables>>;
  /** Ce qui a été touché, pour le manifeste et le résumé. */
  modifie: boolean;
}

export const ETAT_DEFAUT: EtatReglages = { global: GLOBAL_DEFAUT, familles: {}, locaux: {}, modifie: false };

/* ═══════════════════════════════════════════ 2. RÉSOLUTION EN CASCADE */

export interface Resolu {
  rayon: number;
  bordure: number;
  espacement: number;
  densite: number;
  graisse: number;
  taille: number;
  accent: string;
  ombre: number;
}

export type Origine = Portee | 'defaut';

/** D'où vient chaque valeur, pour un objet donné. C'est la causalité montrée. */
export interface Provenance {
  cle: keyof Surreglables;
  valeur: number | string;
  origine: Origine;
  /** La valeur héritée, quand il y a une exception. */
  heritee?: number | string;
  /** La valeur d'usine, pour le retour à l'origine. */
  usine: number | string;
}

const GLOBAL_VERS_SURR = (g: GlobalReglages): Surreglables => ({
  rayon: null, bordure: g.bordure, espacement: g.espacement, densite: g.densite,
  graisse: null, taille: null, accent: null, ombre: g.ombre,
});

/** L'accent réellement appliqué : la surcharge, ou celui de l'univers. */
export function accentEffectif(etat: EtatReglages): string {
  return etat.global.accent ?? jeuDe(etat.global.univers).accent;
}

/** L'encre réellement appliquée : la surcharge, ou celle de l'univers. */
export function encreEffective(etat: EtatReglages): string {
  return etat.global.encre ?? jeuDe(etat.global.univers).texte;
}

/**
 * La cascade, dans l'ordre : usine → global → famille → local.
 * On retourne aussi la provenance, parce qu'une valeur sans origine est une
 * valeur qu'on ne peut ni comprendre ni défaire.
 */
export function resoudre(
  etat: EtatReglages,
  objet?: ObjetId,
  /** La famille explicite : en portée famille, il n'y a pas d'objet, et
   *  déduire la famille de l'objet donnerait `undefined` — la surcharge
   *  serait posée par le panneau et invisible à la lecture. */
  famille?: FamilleObjet,
): { valeur: Resolu; provenance: Provenance[] } {
  const g = etat.global;
  const fam = famille ?? (objet ? (OBJET_PAR_ID(objet)?.famille as FamilleObjet | undefined) : undefined);
  const surFam = fam ? etat.familles[fam] : undefined;
  const surLocal = objet ? etat.locaux[objet] : undefined;

  const accentBase = accentEffectif(etat);
  const usine: Resolu = {
    rayon: g.rayonBouton, bordure: GLOBAL_DEFAUT.bordure, espacement: GLOBAL_DEFAUT.espacement,
    densite: GLOBAL_DEFAUT.densite, graisse: 500, taille: 1, accent: accentBase,
    ombre: GLOBAL_DEFAUT.ombre,
  };

  const provenance: Provenance[] = [];
  const prendre = (cle: keyof Surreglables, usineVal: number | string, globalVal: number | string) => {
    let v: number | string = globalVal;
    let origine: Origine = 'global';
    let heritee: number | string | undefined;
    if (surFam && surFam[cle] !== null && surFam[cle] !== undefined) {
      heritee = v; v = surFam[cle] as number | string; origine = 'famille';
    }
    if (surLocal && surLocal[cle] !== null && surLocal[cle] !== undefined) {
      heritee = v; v = surLocal[cle] as number | string; origine = 'local';
    }
    /* Si rien n'a été posé nulle part, l'origine est la valeur d'usine. */
    const globalTouche = globalVal !== usineVal;
    if (origine === 'global' && !globalTouche) origine = 'defaut';
    provenance.push({ cle, valeur: v, origine, heritee, usine: usineVal });
    return v;
  };

  const valeur: Resolu = {
    rayon: Number(prendre('rayon', usine.rayon, g.rayonBouton)),
    bordure: Number(prendre('bordure', usine.bordure, g.bordure)),
    espacement: Number(prendre('espacement', usine.espacement, g.espacement)),
    densite: Number(prendre('densite', usine.densite, g.densite)),
    graisse: Number(prendre('graisse', usine.graisse, g.graisseTexte)),
    taille: Number(prendre('taille', usine.taille, 1)),
    accent: String(prendre('accent', usine.accent, accentBase)),
    ombre: Number(prendre('ombre', usine.ombre, g.ombre)),
  };
  return { valeur, provenance };
}

/* ══════════════════════════════════════════ 3. TRADUCTION EN VARIABLES */

/** Modifie la saturation d'un ton sans toucher à sa teinte ni à sa clarté. */
export function saturer(hex: string, pourcent: number): string {
  const l = lireRgb(hex);
  if (!l) return hex;
  const [r, g, b] = l.map((c) => c / 255) as [number, number, number];
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const clarte = (max + min) / 2;
  const d = max - min;
  let teinte = 0;
  let sat = 0;
  if (d !== 0) {
    sat = clarte > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) teinte = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) teinte = ((b - r) / d + 2) * 60;
    else teinte = ((r - g) / d + 4) * 60;
  }
  const s2 = Math.max(0, Math.min(1, sat * (pourcent / 100)));
  const q = clarte < 0.5 ? clarte * (1 + s2) : clarte + s2 - clarte * s2;
  const p = 2 * clarte - q;
  const canal = (t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  const h = teinte / 360;
  const rgb: [number, number, number] = [canal(h + 1 / 3) * 255, canal(h) * 255, canal(h - 1 / 3) * 255];
  return '#' + rgb.map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('');
}

function lireRgb(hex: string): [number, number, number] | null {
  const h = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/**
 * Les variables CSS que la planche consomme. Chaque réglage arrive ici, et
 * nulle part ailleurs : c'est le seul point où un réglage devient visuel.
 */

export function variablesReglages(etat: EtatReglages): Record<string, string> {
  const g = etat.global;
  const jeu = jeuDe(g.univers);
  const ratio = ECHELLE_PAR_ID(g.echelle).ratio;
  const policeTexte = FAMILLE_TYPO_PAR_ID(g.policeTexte).pile;
  const policeTitre = FAMILLE_TYPO_PAR_ID(g.policeTitre).pile;
  const policeEdito = FAMILLE_TYPO_PAR_ID(g.policeEditoriale).pile;
  const accentRegle = saturer(accentEffectif(etat), g.chroma);

  /* L'univers fournit le jeu COMPLET — surfaces et filets compris. Sans ça,
     passer en Jour ne changerait que le fond : les cartes resteraient noires.
     C'est l'erreur la plus facile à commettre, et la plus visible. */
  const v: Record<string, string> = {
    ...variablesDe(g.univers),

    /* typographie */
    '--font-sans': policeTexte,
    '--font-serif': policeTitre,
    '--ds-font-editorial': policeEdito,
    '--ds-graisse-titre': String(g.graisseTitre),
    '--ds-graisse-texte': String(g.graisseTexte),
    '--ds-interlignage': String(g.interlignage),
    '--ds-interlettrage': `${g.interlettrage}em`,

    /* géométrie */
    '--ds-rayon-bouton': `${g.rayonBouton}px`,
    '--ds-rayon-carte': `${g.rayonCarte}px`,
    '--ds-rayon-champ': `${g.rayonChamp}px`,
    '--ds-rayon-pilule': `${g.rayonPilule >= 99 ? 999 : g.rayonPilule}px`,
    '--ds-bordure': `${g.bordure}px`,
    '--ds-espacement': String(g.espacement / 100),
    '--ds-densite': String(g.densite / 100),
    '--ds-icone': String(g.icone / 100),
    '--ds-ombre': String(g.ombre / 100),
    '--ds-duree': `${g.duree}ms`,

    /* couleur : l'accent choisi, désaturé par le chroma.
       Le chroma agit sur l'accent et sur lui seul — pas sur la page : une
       photo de famille ne doit jamais perdre ses couleurs parce qu'on a
       baissé un curseur de charte. */
    '--accent': accentRegle,
    '--glow': accentRegle,
    '--ds-accent': accentRegle,
    '--ds-glow': accentRegle,
    '--ds-info': accentRegle,
    '--fg': encreEffective(etat),
    '--ds-texte': encreEffective(etat),
    '--ds-ombre-douce': g.ombre === 0
      ? 'none'
      : `0 14px 40px -18px color-mix(in srgb, ${jeu.bg} ${Math.min(95, 55 + g.ombre / 4)}%, transparent)`,
  };

  /* L'échelle : sept crans, calculés depuis le rapport choisi. */
  const noms = ['--ds-t-micro', '--ds-t-petit', '--ds-t-base', '--ds-t-moyen', '--ds-t-titre', '--ds-t-fort'];
  [-1, 0, 1, 2, 3, 4].forEach((cran, i) => {
    v[noms[i]] = `${tailleCran(cran, ratio).toFixed(3)}rem`;
  });

  /* Les surcharges de famille deviennent des variables dédiées, consommées
     par les composants marqués `data-famille`. */
  for (const [fid, s] of Object.entries(etat.familles)) {
    if (!s) continue;
    if (s.rayon != null) v[`--ds-${fid}-rayon`] = `${s.rayon}px`;
    if (s.bordure != null) v[`--ds-${fid}-bordure`] = `${s.bordure}px`;
    if (s.espacement != null) v[`--ds-${fid}-espacement`] = String(s.espacement / 100);
    if (s.densite != null) v[`--ds-${fid}-densite`] = String(s.densite / 100);
    if (s.graisse != null) v[`--ds-${fid}-graisse`] = String(s.graisse);
    if (s.taille != null) v[`--ds-${fid}-taille`] = `${s.taille}rem`;
    if (s.accent != null) v[`--ds-${fid}-accent`] = s.accent;
    if (s.ombre != null) v[`--ds-${fid}-ombre`] = String(s.ombre / 100);
  }

  /* Les exceptions locales : elles gagnent sur tout, pour l'objet seul. */
  for (const [oid, s] of Object.entries(etat.locaux)) {
    if (!s) continue;
    if (s.rayon != null) v[`--ds-${oid}-rayon`] = `${s.rayon}px`;
    if (s.bordure != null) v[`--ds-${oid}-bordure`] = `${s.bordure}px`;
    if (s.graisse != null) v[`--ds-${oid}-graisse`] = String(s.graisse);
    if (s.taille != null) v[`--ds-${oid}-taille`] = `${s.taille}rem`;
    if (s.accent != null) v[`--ds-${oid}-accent`] = s.accent;
    if (s.ombre != null) v[`--ds-${oid}-ombre`] = String(s.ombre / 100);
  }

  /* Le chroma : un seul curseur qui désature tout le jeu, sans rien casser.
     À 0 %, la planche devient un monochrome exact ; à 100 %, la palette
     d'origine. On ne touche pas aux tons de signal (ok/warn/err), qui doivent
     rester reconnaissables. */
  if (g.chroma < 100) v['--ds-chroma'] = String(g.chroma / 100);

  return v;
}

/* ═══════════════════════════════════════════════════ 4. LE BOUTON */

export interface Moteur {
  etat: EtatReglages;
  variables: Record<string, string>;
  /** Régler une valeur globale. */
  reglerGlobal: <K extends keyof GlobalReglages>(cle: K, valeur: GlobalReglages[K]) => void;
  /** Poser un réglage sur une portée. */
  surcharger: (portee: Portee, cible: string, cle: keyof Surreglables, valeur: number | string | null) => void;
  /** Revenir à la valeur héritée d'une surcharge. */
  heriter: (portee: Portee, cible: string, cle: keyof Surreglables) => void;
  /** Réinitialiser proprement : une portée, ou tout. */
  reinitialiser: (portee: Portee | 'tout') => void;
  annuler: () => void;
  retablir: () => void;
  peutAnnuler: boolean;
  peutRetablir: boolean;
  /** État complet, pour l'export. */
  instantane: () => EtatReglages;
  /** Restaure un état importé. Retourne false si le format est invalide. */
  importer: (json: unknown) => boolean;
  /** Nombre de surcharges posées, familles et locales. */
  nbExceptions: number;
}

const clone = (e: EtatReglages): EtatReglages => JSON.parse(JSON.stringify(e));

export function useMoteur(initial: EtatReglages = ETAT_DEFAUT): Moteur {
  const [etat, setEtat] = useState<EtatReglages>(initial);
  /* L'historique vit dans une ref : il ne provoque pas de rendu, et il ne
     doit pas être sérialisé dans l'export. */
  const passe = useRef<EtatReglages[]>([]);
  const futur = useRef<EtatReglages[]>([]);
  /* L'état courant, lisible depuis un callback sans le capturer.
     Sans cette ref, deux réglages dans la même frappe s'appliquent sur le
     MÊME état périmé : le second écrase le premier en silence. C'est le
     défaut classique des `useCallback` dépendants d'un état. */
  const courant = useRef<EtatReglages>(initial);
  const [, forcer] = useState(0); // eslint-disable-line react-hooks/rules-of-hooks

  const appliquer = useCallback((suivant: EtatReglages, memoriser = true) => {
    setEtat((prec) => {
      if (memoriser) {
        passe.current = [...passe.current.slice(-40), clone(prec)];
        futur.current = [];
      }
      return suivant;
    });
    forcer((n) => n + 1);
  }, []);

  const reglerGlobal = useCallback(<K extends keyof GlobalReglages>(cle: K, valeur: GlobalReglages[K]) => {
    const suivant = clone(courant.current);
    suivant.global[cle] = valeur;
    suivant.modifie = true;
    courant.current = suivant;
    appliquer(suivant);
  }, [appliquer]);

  const surcharger = useCallback((portee: Portee, cible: string, cle: keyof Surreglables, valeur: number | string | null) => {
    const suivant = clone(courant.current);
    if (portee === 'famille') {
      const f = cible as FamilleObjet;
      suivant.familles[f] = { ...SURR_DEFAUT, ...(suivant.familles[f] ?? {}), [cle]: valeur };
    } else if (portee === 'local') {
      const o = cible as ObjetId;
      suivant.locaux[o] = { ...SURR_DEFAUT, ...(suivant.locaux[o] ?? {}), [cle]: valeur };
    }
    suivant.modifie = true;
    courant.current = suivant;
    appliquer(suivant);
  }, [appliquer]);

  const heriter = useCallback((portee: Portee, cible: string, cle: keyof Surreglables) => {
    const suivant = clone(courant.current);
    if (portee === 'famille') {
      const f = cible as FamilleObjet;
      if (suivant.familles[f]) suivant.familles[f] = { ...suivant.familles[f], [cle]: null };
    } else if (portee === 'local') {
      const o = cible as ObjetId;
      if (suivant.locaux[o]) suivant.locaux[o] = { ...suivant.locaux[o], [cle]: null };
    }
    courant.current = suivant;
    appliquer(suivant);
  }, [appliquer]);

  const reinitialiser = useCallback((portee: Portee | 'tout') => {
    const suivant = clone(courant.current);
    if (portee === 'tout' || portee === 'global') suivant.global = { ...GLOBAL_DEFAUT };
    if (portee === 'tout' || portee === 'famille') suivant.familles = {};
    if (portee === 'tout' || portee === 'local') suivant.locaux = {};
    suivant.modifie = true;
    courant.current = suivant;
    appliquer(suivant);
  }, [appliquer]);

  const annuler = useCallback(() => {
    const p = passe.current;
    if (!p.length) return;
    const prec = p[p.length - 1];
    futur.current = [...futur.current, clone(courant.current)];
    passe.current = p.slice(0, -1);
    courant.current = prec;
    setEtat(prec);
    forcer((n) => n + 1);
  }, [etat]);

  const retablir = useCallback(() => {
    const f = futur.current;
    if (!f.length) return;
    const suiv = f[f.length - 1];
    passe.current = [...passe.current, clone(courant.current)];
    futur.current = f.slice(0, -1);
    courant.current = suiv;
    setEtat(suiv);
    forcer((n) => n + 1);
  }, [etat]);

  const instantane = useCallback(() => clone(courant.current), []);

  const importer = useCallback((json: unknown) => {
    /* On valide strictement : un import qui accepte n'importe quoi casse la
       planche sans dire pourquoi. On vérifie l'univers et les clés. */
    const valide = (o: unknown): o is EtatReglages => {
      if (!o || typeof o !== 'object') return false;
      const e = o as Partial<EtatReglages>;
      if (!e.global || typeof e.global !== 'object') return false;
      const g = e.global as Partial<GlobalReglages>;
      if (!['nuit', 'jour', 'monochrome'].includes(String(g.univers))) return false;
      if (g.accent != null && (typeof g.accent !== 'string' || !/^#[0-9a-f]{6}$/i.test(g.accent))) return false;
      for (const cle of ['graisseTitre', 'graisseTexte', 'interlignage', 'chroma', 'espacement', 'rayonBouton', 'bordure', 'densite', 'icone', 'duree'] as const) {
        if (typeof g[cle] !== 'number' || !Number.isFinite(g[cle])) return false;
      }
      return true;
    };
    if (!valide(json)) return false;
    const complet: EtatReglages = {
      global: { ...GLOBAL_DEFAUT, ...json.global },
      familles: json.familles ?? {},
      locaux: json.locaux ?? {},
      modifie: true,
    };
    courant.current = complet;
    appliquer(complet);
    return true;
  }, [appliquer]);

  const variables = useMemo(() => variablesReglages(etat), [etat]);

  const nbExceptions = useMemo(() => {
    const compter = (s: Partial<Record<string, Surreglables>>) =>
      Object.values(s).reduce((n, v) => n + (v ? Object.values(v).filter((x) => x !== null).length : 0), 0);
    return compter(etat.familles) + compter(etat.locaux);
  }, [etat]);

  return {
    etat, variables, reglerGlobal, surcharger, heriter, reinitialiser,
    annuler, retablir,
    peutAnnuler: passe.current.length > 0,
    peutRetablir: futur.current.length > 0,
    instantane, importer, nbExceptions,
  };
}

/* ══════════════════════════════════════════════ 5. EXPORTS PARTAGÉS */

/** Le manifeste : ce qu'on livre avec les réglages, pour qu'ils se comprennent. */
export function manifeste(etat: EtatReglages) {
  const jeu = jeuDe(etat.global.univers);
  return {
    nom: 'AIME® Living Design System',
    version: '2.0.0',
    genere: new Date().toISOString(),
    auteur: 'AIME® — Conçu en France. Pensé pour tous.',
    univers: etat.global.univers,
    palette: {
      fond: jeu.bg, surface: jeu.surface, encre: jeu.texte,
      accent: accentEffectif(etat), signal: jeu.coral,
      echec: jeu.err, avertissement: jeu.warn, succes: jeu.ok,
    },
    typographie: {
      titres: FAMILLE_TYPO_PAR_ID(etat.global.policeTitre).nom,
      texte: FAMILLE_TYPO_PAR_ID(etat.global.policeTexte).nom,
      editorial: FAMILLE_TYPO_PAR_ID(etat.global.policeEditoriale).nom,
      echelle: ECHELLE_PAR_ID(etat.global.echelle).nom,
      ratio: ECHELLE_PAR_ID(etat.global.echelle).ratio,
      interlignage: etat.global.interlignage,
      interlettrage: etat.global.interlettrage,
    },
    geometrie: {
      rayonBouton: etat.global.rayonBouton, rayonCarte: etat.global.rayonCarte,
      rayonChamp: etat.global.rayonChamp, bordure: etat.global.bordure,
      espacement: etat.global.espacement, densite: etat.global.densite,
    },
    exceptions: { familles: etat.familles, objets: etat.locaux },
    /** Ce que le système DÉCLARE ne pas être. */
    limites: [
      'Aucune conformité WCAG globale n’est déclarée : les contrastes sont mesurés un par un.',
      'Les exports contiennent le code de la planche, pas celui de l’application AIME®.',
      'Les composants marqués « proposé » ne sont pas opérationnels.',
      'Le gain de 80 % est une ambition à mesurer, pas un résultat.',
    ],
  };
}
