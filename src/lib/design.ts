/**
 * AIME® — LIVING DESIGN SYSTEM / REGISTRE
 * ---------------------------------------
 * Ce fichier ne dessine RIEN. Il décrit ce qui existe déjà dans le code,
 * mesure ce qui est mesurable, et nomme ce qui manque. C'est la source unique
 * de la planche `?galerie` → onglet « Design System ».
 *
 * Règle de fond, la même que pour la galerie : **on ne reconstruit pas AIME**.
 * Chaque valeur ci-dessous est relevée dans les fichiers cités. Quand une
 * valeur est codée en dur dans un composant, elle est dite « en dur » et son
 * fichier est nommé — c'est un écart, pas une décision.
 *
 * L'architecture suit quatre étages, dans cet ordre, sans exception :
 *
 *   1. PRIMITIF     une valeur brute. Elle ne dit pas où elle s'applique.
 *   2. SÉMANTIQUE   une intention (« surface », « texte secondaire »).
 *   3. COMPOSANT    un usage nommé (« bouton primaire », « chip actif »).
 *   4. THÈME        une substitution de primitives, par univers ou par métier.
 *
 * L'étage 5 — les exceptions locales — n'est pas un token : c'est un aveu.
 * Il est recensé plus bas, dans `EXCEPTIONS`, avec sa raison d'être ou son
 * absence de raison.
 *
 * Rien ici n'est persisté ni appliqué : le registre est en lecture seule.
 * Le laboratoire (onglet suivant) travaille sur une copie en mémoire, jamais
 * sur les réglages de production.
 */

/* ═══════════════════════════════════════════════════════════ 1. PRIMITIFS */

export interface Primitive {
  /** Nom stable, utilisable comme token. */
  id: string;
  /** Valeur exacte, telle qu'écrite dans le code. */
  valeur: string;
  /** D'où elle vient : `src/index.css`, `src/lib/themes.ts`, … */
  source: string;
  /** Nombre d'occurrences mesurées dans `src/**`.0 = aucune. */
  occurrences: number;
  /** Ce qui la rend vraie, ou ce qui la rend problématique. */
  note?: string;
}

/**
 * Couleurs. Deux `:root` coexistent dans `src/index.css` (lignes 3 et 101) :
 * le second redéfinit `--font-sans`, `--font-serif` et ajoute le verre. C'est
 * un empilement, pas une architecture — il est signalé dans les écarts.
 */
export const PRIMITIFS_COULEUR: Primitive[] = [
  { id: 'noir-absolu', valeur: '#030305', source: 'index.css:6 (--bg)', occurrences: 30, note: 'Fond de l’application. Aussi écrit en dur #05051a (30 fois) dans les surfaces plein écran : deux noirs différents pour la même intention.' },
  { id: 'noir-surface', valeur: '#0a0a14', source: 'index.css:6 (--bg2)', occurrences: 0, note: 'Deuxième niveau. Peu utilisé : la plupart des surfaces utilisent `--glass`.' },
  { id: 'ivoire', valeur: '#f3f0e8', source: 'index.css:6 (--fg)', occurrences: 13, note: 'Texte principal. Le blanc pur revient 169 fois (dont 13 #ffffff) contre 13 usages de l’ivoire : deux valeurs pour la même intention.' },
  { id: 'accent-bleu', valeur: '#3f6df0', source: 'index.css:6 (--accent)', occurrences: 0, note: 'Accent de l’univers. Copié en dur dans quatre thèmes (themes.ts).' },
  { id: 'glow', valeur: '#8fb0ff', source: 'index.css:6 (--glow)', occurrences: 0, note: 'Accent lumineux : focus, bordures actives.' },
  { id: 'coral', valeur: '#ff6b57', source: 'index.css:6 (--coral)', occurrences: 0, note: 'Marqueur de tension. Thème monochrome : #b3261e.' },
  { id: 'encre', valeur: '#030305', source: 'index.css:6 (--ink)', occurrences: 0, note: 'Texte posé SUR un fond clair (--fg). C’est la clé du défaut de contraste observé.' },
  { id: 'succes', valeur: '#86efac', source: 'components/*.tsx (en dur)', occurrences: 61, note: 'Aucun token. 61 occurrences en dur dans les composants.' },
  { id: 'avertissement', valeur: '#fcd34d', source: 'components/*.tsx (en dur)', occurrences: 68, note: 'Aucun token. La couleur la plus répétée en dur de tout le dépôt.' },
  { id: 'attention', valeur: '#f9a8d4', source: 'components/*.tsx (en dur)', occurrences: 53, note: 'Aucun token.' },
  { id: 'info', valeur: '#7dd3fc', source: 'components/*.tsx (en dur)', occurrences: 10, note: 'Aucun token. Doublé par #93c5fd (18 occurrences) : deux bleus d’information.' },
  { id: 'violet', valeur: '#c4b5fd', source: 'components/*.tsx (en dur)', occurrences: 16, note: 'Aucun token.' },
  { id: 'ambre', valeur: '#fbbf24', source: 'components/*.tsx (en dur)', occurrences: 22, note: 'Aucun token. Proche de #fcd34d sans règle qui les distingue.' },
  { id: 'rose', valeur: '#f472b6', source: 'components/*.tsx (en dur)', occurrences: 13, note: 'Aucun token.' },
  { id: 'teal', valeur: '#5eead4', source: 'components/*.tsx (en dur)', occurrences: 18, note: 'Aucun token.' },
  { id: 'indigo', valeur: '#a5b4fc', source: 'components/*.tsx (en dur)', occurrences: 34, note: 'Aucun token.' },
  { id: 'nuit-interface', valeur: '#17151f', source: 'components/*.tsx (en dur)', occurrences: 30, note: 'Fond du mini-site « lma-white ». Hors charte du fond principal.' },
];

/** La famille de verre : quatre niveaux, dans `index.css`. */
export const PRIMITIFS_VERRE: Primitive[] = [
  { id: 'glass', valeur: 'rgba(255,255,255,.07)', source: 'index.css:104 (--glass)', occurrences: 0, note: 'Niveau 1 : surfaces posées sur le fond.' },
  { id: 'glass-2', valeur: 'rgba(255,255,255,.11)', source: 'index.css:104 (--glass-2)', occurrences: 0, note: 'Niveau 2 : survol, sélection douce.' },
  { id: 'glass-bordure', valeur: 'rgba(255,255,255,.18)', source: 'index.css:104 (--glass-b)', occurrences: 0, note: 'Bordure de toutes les surfaces de verre.' },
  { id: 'glass-haut', valeur: 'rgba(255,255,255,.24)', source: 'index.css:104 (--glass-hi)', occurrences: 0, note: 'Reflet supérieur. Contraste 1.55:1 : décoratif, pas structurel.' },
];

/* ══════════════════════════════════════════════════════════ 2. SÉMANTIQUES */

export type Etage = 'primitif' | 'semantique' | 'composant' | 'theme' | 'exception';

export interface Token {
  id: string;
  /** Nom CSS réel, quand il existe. */
  css?: string;
  valeur: string;
  etage: Etage;
  /** À quoi il sert, en une phrase qui ne paraphrase pas son nom. */
  role: string;
  /** Où il est défini. */
  source: string;
  /** Ce qui le consomme. */
  consomme: string[];
  /** Nombre de valeurs distinctes trouvées pour la même intention. */
  variantes?: number;
  /** Écart mesuré, s'il y en a un. */
  ecart?: string;
}

export const TOKENS: Token[] = [
  /* --- surfaces --- */
  { id: 'fond', css: '--bg', valeur: '#030305', etage: 'semantique', role: 'Le fond sur lequel tout est posé.', source: 'index.css:6', consomme: ['body', 'galerie', 'panneaux'], variantes: 1 },
  { id: 'surface', css: '--bg2', valeur: '#0a0a14', etage: 'semantique', role: 'Une surface qui se distingue à peine du fond.', source: 'index.css:6', consomme: ['cartes', 'champs'], variantes: 1 },
  { id: 'surface-verre', css: '--glass', valeur: 'rgba(255,255,255,.07)', etage: 'semantique', role: 'Une surface flottante, translucide, qui laisse deviner le fond.', source: 'index.css:104', consomme: ['.glass', '.card', '.btn-ghost', '.chip'], variantes: 4, ecart: 'Quatre niveaux de verre coexistent avec trois définitions successives de `.glass` et `.glass-strong` : la dernière gagne, les précédentes restent dans le fichier et trompent le lecteur.' },
  /* --- texte --- */
  { id: 'texte', css: '--fg', valeur: '#f3f0e8', etage: 'semantique', role: 'Le texte qu’on lit vraiment.', source: 'index.css:6', consomme: ['body', 'tous les composants'], variantes: 2, ecart: 'Le blanc pur est écrit 169 fois en dur, l’ivoire 13 fois : deux valeurs pour la même intention.' },
  { id: 'texte-secondaire', css: '--dim', valeur: 'rgba(243,240,232,.58)', etage: 'semantique', role: 'Le texte qui accompagne sans concurrencer.', source: 'index.css:6', consomme: ['fiches', 'légendes', 'états'], variantes: 1, ecart: 'Contraste mesuré 6.05:1 sur le fond : conforme AA. Mais sur `.glass` (5.79:1) il frôle la limite, et plusieurs thèmes le poussent à .7 sans vérification.' },
  { id: 'texte-faible', css: '--faint', valeur: 'rgba(243,240,232,.13)', etage: 'semantique', role: 'Les traits : bordures, séparateurs.', source: 'index.css:6', consomme: ['bordures', 'séparateurs'], variantes: 1, ecart: 'Contraste 1.31:1. En tant que bordure décorative c’est admis ; en tant que limite de champ, WCAG 2.2 (1.4.11) demande 3:1. Des champs sont donc sous le seuil.' },
  /* --- interaction --- */
  { id: 'accent', css: '--accent', valeur: '#3f6df0', etage: 'semantique', role: 'L’intention d’action et de sélection.', source: 'index.css:6', consomme: ['.btn-solid', '.chip-on', 'anneaux actifs'], variantes: 4, ecart: 'Quatre valeurs selon les thèmes (#3f6df0, #4a78f5, #0b0b0d), plus une valeur libre injectée par `applyTheme` si la personne choisit une teinte.' },
  { id: 'focus', css: '--glow', valeur: '#8fb0ff', etage: 'semantique', role: 'Le repère de focus clavier.', source: 'index.css:6', consomme: ['*:focus-visible'], variantes: 3, ecart: 'Le focus est déclaré une seule fois (`*:focus-visible`) et redéfini par trois contextes. Les champs annulent l’outline et le remplacent par une ombre interne.' },
  { id: 'danger', css: '--coral', valeur: '#ff6b57', etage: 'semantique', role: 'Ce qui menace le temps de la personne.', source: 'index.css:6', consomme: ['conflits', 'erreurs', 'suppressions'], variantes: 2, ecart: 'Le monochrome le remplace par #b3261e — seule substitution documentée dans les thèmes.' },
  /* --- typographie --- */
  { id: 'font-sans', css: '--font-sans', valeur: "-apple-system, …, 'Inter'", etage: 'semantique', role: 'Le texte courant.', source: 'index.css:4 puis index.css:102', consomme: ['body'], variantes: 2, ecart: 'Déclaré deux fois dans le même fichier. La première valeur (Manrope) n’est jamais utilisée : le second `:root` l’écrase. Deux polices sont chargées par `index.html` (Inter) et le CSS prétend autre chose.' },
  { id: 'font-serif', css: '--font-serif', valeur: "-apple-system, …, 'SF Pro Display'", etage: 'semantique', role: 'Les titres.', source: 'index.css:5 puis index.css:103', consomme: ['.serif'], variantes: 2, ecart: 'Idem : « serif » ne désigne aucune police à empattements. Le nom du token ment sur son contenu.' },
  /* --- composants --- */
  { id: 'btn-solid', etage: 'composant', valeur: 'fond --fg, texte --ink, pilule 999px', role: 'L’action principale.', source: 'index.css:206', consomme: ['129 occurrences'], variantes: 3, ecart: 'Trois définitions successives (l.25, l.129, l.206). La hauteur, elle, n’est jamais définie : elle dépend du contenu.' },
  { id: 'btn-ghost', etage: 'composant', valeur: 'verre, bordure, pilule', role: 'L’action secondaire.', source: 'index.css:28', consomme: ['206 occurrences'], variantes: 2, ecart: 'Aucune différence de hauteur avec le bouton primaire, mais deux paddings différents (.45rem vs .5rem) : deux boutons côte à côte ne s’alignent pas.' },
  { id: 'chip', etage: 'composant', valeur: 'pilule, .3rem .75rem, 0.75rem', role: 'Une sélection rapide.', source: 'index.css:35', consomme: ['177 occurrences', 'chip-on : 84'], variantes: 2, ecart: 'LE DÉFAUT OBSERVÉ. `.chip-on` pose `background: var(--fg)` et `color: var(--ink)`, mais `.chip:hover` ne redéfinit PAS `color`. Au survol d’un chip sélectionné, la couleur retombe sur celle de `.chip` (`var(--fg)`) : ivoire sur ivoire. Ratio mesuré : 1.00:1.' },
  { id: 'field', etage: 'composant', valeur: 'verre, 12px, .55rem .75rem', role: 'La saisie.', source: 'index.css:38', consomme: ['toutes les pages'], variantes: 3, ecart: 'Trois rayons pour le même champ selon le contexte : 12px, 14px (dans `.page`), et un `box-shadow` interne qui remplace la bordure.' },
  { id: 'card', etage: 'composant', valeur: 'verre, 22px puis 26px', role: 'Le regroupement.', source: 'index.css:95 puis 145', consomme: ['toutes les pages'], variantes: 2, ecart: 'Deux rayons pour la même carte (22px puis 26px), deux fonds, deux ombres.' },
  /* --- thèmes --- */
  { id: 'theme-horlogerie', etage: 'theme', valeur: 'noir absolu, ivoire', role: 'Le thème d’origine.', source: 'themes.ts:12', consomme: ['7 variables d’univers'], variantes: 6 },
  { id: 'theme-monochrome', etage: 'theme', valeur: 'papier #f4f2ec, encre #0b0b0d', role: 'Le seul thème clair.', source: 'themes.ts:47', consomme: ['7 variables'], variantes: 1, ecart: 'Le seul thème qui inverse les surfaces. Tous les composants n’ont pas de contrepartie : c’est là que les contrastes cassent.' },
];

/* ══════════════════════════════════════════════════════════════════ 3. TYPO */

export interface StyleTexte {
  id: string;
  nom: string;
  /** Taille en rem, telle qu’écrite. */
  taille: string;
  graisse: number;
  interligne: number;
  /** Usage réel, et fréquence. */
  usage: string;
  occurrences: number;
  /** Vrai si le style est composé en classes utilitaires, sans token. */
  enDur: boolean;
}

export const TYPOGRAPHIE: StyleTexte[] = [
  { id: 'monument', nom: 'Titre monumental', taille: 'clamp(3.4rem, 13vw, 10.5rem)', graisse: 200, interligne: 0.95, usage: 'Les prénoms de l’introduction du film.', occurrences: 1, enDur: true },
  { id: 'page', nom: 'Titre de page', taille: '1.6rem – 1.8rem', graisse: 600, interligne: 1.15, usage: 'Chaque panneau, chaque page.', occurrences: 38, enDur: true },
  { id: 'section', nom: 'Titre de section', taille: '1.4rem – 1.5rem', graisse: 600, interligne: 1.2, usage: 'Sections de la galerie, groupes de réglages.', occurrences: 41, enDur: true },
  { id: 'carte', nom: 'Titre de carte', taille: '1.05rem – 1.18rem', graisse: 600, interligne: 1.25, usage: 'Cartes, tuiles, listes.', occurrences: 37, enDur: true },
  { id: 'courant', nom: 'Texte courant', taille: '1rem (1.0625rem dans .page)', graisse: 400, interligne: 1.47, usage: 'Le corps de texte.', occurrences: 46, enDur: false },
  { id: 'secondaire', nom: 'Texte secondaire', taille: '0.9rem – 0.95rem', graisse: 400, interligne: 1.4, usage: 'Descriptions, aides.', occurrences: 194, enDur: true },
  { id: 'legende', nom: 'Légende', taille: '0.82rem – 0.86rem', graisse: 400, interligne: 1.35, usage: 'Sous-titres, précisions.', occurrences: 118, enDur: true },
  { id: 'label', nom: 'Label', taille: '0.62rem – 0.8rem', graisse: 500, interligne: 1.2, usage: 'Étiquettes de champ, kickers.', occurrences: 62, enDur: false },
  { id: 'horaire', nom: 'Horaire', taille: 'tabular-nums, 0.82rem – 1rem', graisse: 500, interligne: 1.2, usage: 'Heures du cadran, du jour J, du programme.', occurrences: 54, enDur: true },
  { id: 'chiffre', nom: 'Chiffre', taille: 'hérité, tabular-nums', graisse: 400, interligne: 1.0, usage: 'Compteurs, J−200, pourcentages.', occurrences: 47, enDur: true },
  { id: 'montant', nom: 'Montant', taille: '0.9rem – 1.05rem, tabular-nums', graisse: 600, interligne: 1.2, usage: 'Budget : estimé, confirmé, reste.', occurrences: 22, enDur: true },
  { id: 'date', nom: 'Date', taille: '0.8rem – 1.15rem', graisse: 400, interligne: 1.3, usage: 'Dates longues et courtes, dans cinq langues.', occurrences: 33, enDur: true },
];

/**
 * Le constat le plus dur du dépôt : 51 tailles distinctes pour douze usages.
 * La hiérarchie existe, mais elle est écrite à la main dans 89 fichiers, donc
 * elle dérive. Convertir ces 51 valeurs en 12 styles est le premier chantier.
 */
export const TYPO_ECART = {
  taillesDistinctes: 51,
  stylesAttendus: TYPOGRAPHIE.length,
  fichier: 'src/**/*.tsx',
  detail: 'Les tailles sont écrites en dur — classes utilitaires, CSS et styles en ligne — jamais en tokens. Douze usages réels, cinquante-et-une valeurs, aucune règle qui les relie.',
} as const;

/* ═══════════════════════════════════════════════════════ 4. GÉOMÉTRIE */

export interface Espacement { id: string; valeur: string; usage: string; conforme: boolean }
export const ESPACEMENTS: Espacement[] = [
  { id: '1', valeur: '0.25rem / 4px', usage: 'Écart entre une icône et son texte', conforme: true },
  { id: '2', valeur: '0.5rem / 8px', usage: 'Le pas de base', conforme: true },
  { id: '3', valeur: '0.75rem / 12px', usage: 'Padding de chip, d’étiquette', conforme: true },
  { id: '4', valeur: '1rem / 16px', usage: 'Padding de bouton, de carte compacte', conforme: true },
  { id: '5', valeur: '1.25rem / 20px', usage: 'Padding de carte', conforme: true },
  { id: '6', valeur: '1.5rem / 24px', usage: 'Écart entre cartes', conforme: true },
  { id: '7', valeur: '2rem / 32px', usage: 'Écart entre groupes', conforme: true },
  { id: '8', valeur: '3.5rem / 56px', usage: 'Écart entre sections', conforme: false },
];

export const GEOMETRIE = {
  rayons: [
    { valeur: '999px', usage: 'pilules, chips, boutons ronds, avatars', occurrences: 208, note: 'La valeur la plus fréquente du dépôt. Elle est appliquée aussi à des éléments qui ne sont pas des pilules.' },
    { valeur: '26px', usage: 'cartes (.card)', occurrences: 18, note: '28px et 22px existent pour le même usage dans d’autres feuilles.' },
    { valeur: '22px', usage: 'cartes (première définition)', occurrences: 100, note: '100 occurrences de rounded-2xl (16px en Tailwind) : trois rayons de carte en circulation.' },
    { valeur: '14px', usage: 'champs dans .page', occurrences: 28, note: 'Concurrence le 12px du champ de base.' },
    { valeur: '12px', usage: 'champs de base', occurrences: 2 },
    { valeur: '6px', usage: 'focus', occurrences: 1, note: 'Le focus arrondit à 6px un élément qui peut avoir un autre rayon : la forme saute au clavier.' },
  ],
  grille: {
    anterieure: 'Aucune grille déclarée. Les mises en page utilisent `flex`/`grid` avec des largeurs choisies localement (maxWidth 1500, 1200, 620…).',
    proposition: 'Douze colonnes, quatre points de rupture, comme le DSFR — mais les gouttières d’AIME (multiples de 4px) et non les siennes.',
    colonnes: 12,
    ruptures: [520, 768, 1024, 1280],
  },
  radial: {
    cadran: 'Le cadran est un cercle unique dont le rayon dépend de l’échelle temporelle active (zoom 1 → 10). Les anneaux se répartissent entre le centre et le bord.',
    rayonsMesures: ['scaleR = zoom (1 → 10)', 'compactR = 418 ou 424 px', 'avatars : 12 → 28 px selon la sélection'],
    limite: 'La géométrie radiale et rectangulaire partagent le même espace sans règle écrite. C’est voulu — le cadran est le lieu — mais aucune marge minimale n’empêche un panneau de le recouvrir.',
  },
  responsive: {
    pointsDeRuptureUtilises: [520, 640, 768, 1024, 1280],
    ecart: 'Cinq points déclarés dans le code, quatre proposés. Les tailles tactiles minimales ne sont pas garanties : `.chip` mesure 0.75rem de texte et .3rem de padding, soit environ 26px de haut — sous les 44px recommandés (WCAG 2.2, 2.5.8).',
  },
} as const;

/* ══════════════════════════════════════════════════════════════ 5. MOUVEMENT */

export interface Transition { id: string; duree: string; courbe: string; usage: string; occurrences: number }
export const MOUVEMENT: Transition[] = [
  { id: 'instant', duree: '150 ms', courbe: 'ease', usage: 'Survol, focus, bordure', occurrences: 62 },
  { id: 'doux', duree: '300 ms', courbe: 'ease', usage: 'Ouverture de panneau, apparition', occurrences: 18 },
  { id: 'respiration', duree: '600 ms', courbe: 'ease', usage: 'Fondu de page', occurrences: 9 },
  { id: 'ressort', duree: 'SPRING (Framer Motion)', courbe: 'stiffness 380 / damping 32', usage: 'La pilule AI · ✦ · ME', occurrences: 3 },
  { id: 'ambiance', duree: '42 s – 62 s', courbe: 'ease-in-out alternate', usage: 'Nuages, ciel, étoiles', occurrences: 6 },
  { id: 'circadien', duree: '1.2 s – 3 s', courbe: 'ease-in-out', usage: 'Pulsations d’état (pulse-now)', occurrences: 4 },
];

export const MOUVEMENT_REGLES = {
  reduction: '`prefers-reduced-motion` est respecté par quatre blocs CSS et une classe `.reduce`. Les animations de Framer Motion ne sont PAS couvertes : les transitions de la pilule et des modales continuent même en « réduction ».',
  sens: 'Une animation doit dire quelque chose : la rotation du + vers × dit « je me referme », le fondu du panneau dit « je change de lieu ». Les animations décoratives (nuages, étoiles) sont neutralisables.',
  ecart: '25 durées distinctes dans le code, six paliers utiles. La courbe est presque toujours `ease` : aucune courbe d’entrée/sortie nommée.',
} as const;

/* ═══════════════════════════════════════════════════════════════ 6. ÉTATS */

export type EtatVisuel =
  | 'repos' | 'survol' | 'focus' | 'presse' | 'selectionne' | 'desactive'
  | 'chargement' | 'succes' | 'erreur'
  /** États propres à un composant : ouverture, lecture, chargement de média… */
  | 'ouvert' | 'lecture' | 'pause' | 'sortie' | 'actif' | 'selectionne'
  | 'focus-propre' | 'desactive-lisible' | 'vide' | 'degrade' | 'tous';

export interface EtatBouton { etat: EtatVisuel; defini: boolean; source?: string; ecart?: string }

/**
 * Les neuf états que la mission demande, confrontés à ce qui existe vraiment.
 * « Défini » veut dire : une règle CSS ou une branche de composant le rend
 * distinctement. Aucune complaisance ici — c'est le diagnostic, pas le désir.
 */
export const ETATS_BOUTON: EtatBouton[] = [
  { etat: 'repos', defini: true, source: '.btn-solid / .btn-ghost / .chip l.28-40' },
  { etat: 'survol', defini: true, source: '.btn-ghost:hover, .chip:hover', ecart: 'Le survol de `.chip-on` ne redéfinit pas la couleur : texte et fond deviennent identiques (1.00:1).' },
  { etat: 'focus', defini: true, source: '*:focus-visible l.14', ecart: 'Un seul outline pour tout ; les champs l’annulent et le remplacent par une ombre. Le rayon du focus (6px) diffère de celui du bouton (999px).' },
  { etat: 'presse', defini: false, ecart: 'Aucun `:active` déclaré. Le bouton ne dit pas qu’il a été pressé.' },
  { etat: 'selectionne', defini: true, source: '.chip-on, [aria-pressed=true]', ecart: 'Décrit visuellement, mais cassé au survol (voir ci-dessus).' },
  { etat: 'desactive', defini: true, source: 'button:disabled (opacité) ', ecart: 'L’opacité à .4 sur fond noir donne un contraste d’environ 2.4:1 : le libellé devient illisible. Un état désactivé doit rester lisible (WCAG 2.2 n’exige pas 4.5:1 pour un contrôle désactivé, mais l’utilisateur doit pouvoir lire ce qu’il ne peut pas faire).' },
  { etat: 'chargement', defini: false, ecart: 'Existe seulement dans la pilule (classe `busy`). Aucun bouton ne sait se mettre en attente.' },
  { etat: 'succes', defini: false, ecart: 'Aucun bouton ne dit « c’est fait ». La couleur #86efac est utilisée pour des étiquettes, jamais pour un état de bouton.' },
  { etat: 'erreur', defini: false, ecart: '`.field-err` existe pour un champ. Aucune contrepartie pour un bouton.' },
];

/* ══════════════════════════════════════════════════ 7. COMPOSANTS RÉELS */

/**
 * Chaque composant porte sa fiche : source, variantes, tokens, occurrences,
 * états, usages, restrictions, tests, verdict. Le verdict est le vôtre — il
 * est posé dans la planche, pas ici.
 */
export interface ComposantDS {
  id: string;
  nom: string;
  famille: FamilleDS;
  /** Fichier(s) réel(s). */
  source: string;
  variantes: string[];
  tokens: string[];
  occurrences: number;
  etatsDefinis: EtatVisuel[];
  etatsManquants: EtatVisuel[];
  usage: string;
  restriction: string;
  /** Couvert par une vérification ? */
  teste: 'oui' | 'partiel' | 'non';
  /** Existe réellement, ou n'est qu'une proposition ? */
  statut: 'existant' | 'incomplet' | 'propose';
}

export type FamilleDS =
  | 'identite' | 'couleurs' | 'typographie' | 'geometrie' | 'boutons' | 'champs'
  | 'conteneurs' | 'medias' | 'etats' | 'temps' | 'accessibilite' | 'modeles'
  /* Les cinq familles de la V2. Elles ne remplacent rien : elles répondent à
     des questions que les douze premières ne posaient pas. */
  | 'laboratoire' | 'export' | 'mesure' | 'grammaire' | 'journal';

export const COMPOSANTS: ComposantDS[] = [
  /* --- boutons --- */
  { id: 'btn-primaire', nom: 'Bouton primaire', famille: 'boutons', source: 'index.css:206 (.btn-solid)', variantes: ['repos', 'survol', 'désactivé'], tokens: ['--fg', '--ink'], occurrences: 129, etatsDefinis: ['repos', 'survol', 'desactive'], etatsManquants: ['presse', 'focus-propre', 'chargement', 'succes', 'erreur'], usage: 'Une seule action principale par écran.', restriction: 'Hauteur non définie : deux boutons côte à côte peuvent différer de 2px.', teste: 'partiel', statut: 'incomplet' },
  { id: 'btn-secondaire', nom: 'Bouton secondaire', famille: 'boutons', source: 'index.css:28 (.btn-ghost)', variantes: ['repos', 'survol'], tokens: ['--glass', '--glass-2', '--glass-b'], occurrences: 206, etatsDefinis: ['repos', 'survol', 'desactive'], etatsManquants: ['presse', 'chargement'], usage: 'Les actions qui accompagnent, sans concurrencer.', restriction: 'Padding .45rem contre .5rem pour le primaire : l’alignement en ligne casse.', teste: 'partiel', statut: 'incomplet' },
  { id: 'btn-icone', nom: 'Bouton icône seule', famille: 'boutons', source: 'index.css:30 (.btn-round)', variantes: ['2.7rem', '3rem', '!w-12 !h-12'], tokens: ['--glass', '--fg', '--dim'], occurrences: 57, etatsDefinis: ['repos', 'survol'], etatsManquants: ['presse', 'focus-propre'], usage: 'La barre de lecture, les outils du monde.', restriction: 'Trois tailles en circulation. Aucune n’a de libellé visible : `aria-label` obligatoire, parfois absent.', teste: 'non', statut: 'incomplet' },
  { id: 'chip', nom: 'Chip / sélection', famille: 'boutons', source: 'index.css:35-37', variantes: ['repos', 'actif', 'survol actif'], tokens: ['--fg', '--ink', '--accent'], occurrences: 177, etatsDefinis: ['repos', 'survol', 'selectionne'], etatsManquants: ['presse', 'desactive-lisible'], usage: 'Filtrer, choisir, valider dans la galerie.', restriction: 'Le survol d’un chip actif donne 1.00:1 — le libellé disparaît. C’est le défaut observé, reproduit dans la planche.', teste: 'partiel', statut: 'incomplet' },
  { id: 'pilule-aime', nom: 'Pilule AI · ✦ · ME', famille: 'boutons', source: 'AimeBar.tsx + index.css:365', variantes: ['repos', 'AI ouvert', 'ME ouvert', 'occupée'], tokens: ['--glass', '--fg', '--ink'], occurrences: 1, etatsDefinis: ['repos', 'survol', 'selectionne', 'chargement'], etatsManquants: [], usage: 'Le geste signature. Trois zones, un seul objet.', restriction: 'Le centre est un `+` dessiné en SVG, pas le ✦ demandé. Le signe est codé dans le composant, donc non thémable.', teste: 'oui', statut: 'incomplet' },
  { id: 'bouton-navigation', nom: 'Bouton de navigation', famille: 'boutons', source: 'SideRail.tsx, chip de la galerie', variantes: ['repos', 'actif'], tokens: ['--glass', '--fg'], occurrences: 41, etatsDefinis: ['repos', 'survol', 'selectionne'], etatsManquants: ['focus-propre'], usage: 'Changer de lieu sans changer de contexte.', restriction: 'Le libellé est masqué en dessous de 1024px : seule l’icône reste, sans texte de remplacement visible.', teste: 'non', statut: 'existant' },

  /* --- champs --- */
  { id: 'champ-texte', nom: 'Champ texte', famille: 'champs', source: 'index.css:38 (.field)', variantes: ['base 12px', 'page 14px', 'erreur'], tokens: ['--glass', '--faint', '--glow'], occurrences: 96, etatsDefinis: ['repos', 'focus', 'erreur'], etatsManquants: ['survol', 'desactive'], usage: 'Toute saisie.', restriction: 'Trois rayons, deux bordures, un état d’erreur qui change l’ombre et non la couleur.', teste: 'partiel', statut: 'incomplet' },
  { id: 'recherche', nom: 'Recherche', famille: 'champs', source: 'TopBar.tsx, CommandBar.tsx', variantes: ['inline', 'commande universelle'], tokens: ['--glass'], occurrences: 12, etatsDefinis: ['repos', 'focus'], etatsManquants: ['chargement', 'vide'], usage: 'Trouver, ou dire une intention.', restriction: 'Deux recherches différentes coexistent : l’une filtre, l’autre interprète. Rien à l’écran ne dit laquelle.', teste: 'non', statut: 'incomplet' },
  { id: 'select', nom: 'Sélection', famille: 'champs', source: 'index.css:38 (.field sur select)', variantes: ['base'], tokens: ['--glass'], occurrences: 34, etatsDefinis: ['repos', 'focus'], etatsManquants: ['survol'], usage: 'Choisir parmi peu d’options.', restriction: 'La liste déroulante est celle du navigateur : son fond échappe aux tokens et doit être forcé par `option { background: #15152e }`.', teste: 'non', statut: 'incomplet' },
  { id: 'curseur', nom: 'Curseur (range)', famille: 'champs', source: 'index.css (.hl-range)', variantes: ['clair', 'sombre', 'volume'], tokens: ['--accent', '--glow'], occurrences: 11, etatsDefinis: ['repos', 'focus'], etatsManquants: ['survol', 'desactive'], usage: 'Régler un temps, un volume, une vitesse.', restriction: 'La valeur n’est PAS dans le contrôle : elle est affichée à côté, parfois pas du tout. C’est l’écart principal avec ScreenTune.', teste: 'non', statut: 'incomplet' },
  { id: 'segmented', nom: 'Segmented control', famille: 'champs', source: 'aucun composant dédié', variantes: [], tokens: [], occurrences: 0, etatsDefinis: [], etatsManquants: ['tous'], usage: 'Choisir entre deux ou trois modes exclusifs.', restriction: 'N’existe pas : chaque écran refait son propre groupe de chips. PROPOSITION, pas un composant existant.', teste: 'non', statut: 'propose' },
  { id: 'switch', nom: 'Interrupteur', famille: 'champs', source: 'aucun composant dédié', variantes: [], tokens: [], occurrences: 0, etatsDefinis: [], etatsManquants: ['tous'], usage: 'Activer une option binaire.', restriction: 'N’existe pas. Les booléens passent par des chips « on/off » ou des cases. PROPOSITION.', teste: 'non', statut: 'propose' },
  { id: 'panneau-proprietes', nom: 'Panneau de propriétés', famille: 'champs', source: 'aucun — les réglages sont des pages', variantes: [], tokens: [], occurrences: 0, etatsDefinis: [], etatsManquants: ['tous'], usage: 'Régler un objet sélectionné, sur place.', restriction: 'N’existe pas : SettingsSheet est une page pleine. PROPOSITION, cœur de l’ambition Studio.', teste: 'non', statut: 'propose' },

  /* --- conteneurs --- */
  { id: 'carte', nom: 'Carte', famille: 'conteneurs', source: 'index.css:95 puis 145 (.card)', variantes: ['verre', 'plate'], tokens: ['--glass', '--fg'], occurrences: 118, etatsDefinis: ['repos', 'survol'], etatsManquants: ['selectionne'], usage: 'Regrouper ce qui va ensemble.', restriction: 'Deux définitions, deux rayons (22px, 26px), deux fonds.', teste: 'oui', statut: 'incomplet' },
  { id: 'panneau', nom: 'Panneau latéral', famille: 'conteneurs', source: 'Panels.tsx + Page.tsx', variantes: ['17 montés', '2 orphelins'], tokens: ['--bg', '--glass'], occurrences: 17, etatsDefinis: ['repos', 'ouvert'], etatsManquants: ['chargement'], usage: 'Le lieu d’un domaine entier.', restriction: '19 panneaux déclarés, 17 montés. `menu` et `timeline` n’ont pas de rendu.', teste: 'partiel', statut: 'incomplet' },
  { id: 'modale', nom: 'Modale', famille: 'conteneurs', source: 'MomentSheet.tsx, ProposalModal.tsx', variantes: ['fiche', 'proposition'], tokens: ['--glass-strong'], occurrences: 6, etatsDefinis: ['repos'], etatsManquants: ['chargement', 'erreur'], usage: 'Exiger une décision avant de continuer.', restriction: 'Aucune ne piège le focus : la tabulation sort de la modale (WCAG 2.2, 2.4.3).', teste: 'non', statut: 'incomplet' },
  { id: 'drawer', nom: 'Tiroir', famille: 'conteneurs', source: 'Preview.tsx (Drawer)', variantes: ['assistant', 'edit', 'whatif', 'share', 'light', 'more'], tokens: ['--glass-strong'], occurrences: 6, etatsDefinis: ['repos', 'ouvert'], etatsManquants: [], usage: 'Approfondir sans quitter la scène.', restriction: 'Six tiroirs pour un seul composant : le contenu change, la coquille est bonne.', teste: 'partiel', statut: 'existant' },
  { id: 'onglets', nom: 'Onglets', famille: 'conteneurs', source: 'Dream.tsx (role=tablist), Galerie.tsx', variantes: ['2', '3', '4'], tokens: ['--fg', '--ink'], occurrences: 5, etatsDefinis: ['repos', 'selectionne'], etatsManquants: ['focus-propre'], usage: 'Changer de vue dans le même lieu.', restriction: 'Deux implémentations : l’une a `role=tablist`, l’autre de simples boutons `aria-pressed`.', teste: 'non', statut: 'incomplet' },
  { id: 'topbar', nom: 'Barre du haut', famille: 'conteneurs', source: 'TopBar.tsx', variantes: ['pleine', 'réduite'], tokens: ['--glass', '--glass-b'], occurrences: 1, etatsDefinis: ['repos'], etatsManquants: [], usage: 'Le nom, la recherche, le compte, la synchronisation.', restriction: 'Rien de plus — c’est tenu. Mais la recherche y côtoie celle de la CommandBar sans hiérarchie.', teste: 'oui', statut: 'existant' },
  { id: 'sidebar', nom: 'Barre d’outils latérale', famille: 'conteneurs', source: 'SideRail.tsx', variantes: ['déployée', 'repliée'], tokens: ['--glass'], occurrences: 1, etatsDefinis: ['repos', 'survol', 'selectionne'], etatsManquants: ['focus-propre'], usage: 'Les outils de THE WORLD.', restriction: 'Montée seulement par THE WORLD : inatteignable ailleurs.', teste: 'non', statut: 'incomplet' },
  { id: 'toolbar', nom: 'Barre d’outils flottante', famille: 'conteneurs', source: 'Preview.tsx (transport)', variantes: ['lecture'], tokens: ['--glass', '--glass-b'], occurrences: 1, etatsDefinis: ['repos', 'survol', 'presse'], etatsManquants: [], usage: 'Piloter sans quitter l’image.', restriction: 'Le meilleur composant du dépôt pour la densité. Il n’est pas réutilisé ailleurs.', teste: 'partiel', statut: 'existant' },
  { id: 'notification', nom: 'Notification', famille: 'conteneurs', source: 'App.tsx (toasts)', variantes: ['simple', 'action'], tokens: ['--glass-strong'], occurrences: 3, etatsDefinis: ['repos', 'sortie'], etatsManquants: ['erreur', 'succes'], usage: 'Dire ce qui vient de se passer.', restriction: '`aria-live=polite` présent. Pas de variante d’échec : tout toast se ressemble.', teste: 'oui', statut: 'existant' },
  { id: 'infobulle', nom: 'Info-bulle', famille: 'conteneurs', source: 'Dial.tsx (hover), title natif', variantes: ['dessinée', 'native'], tokens: ['--glass-strong'], occurrences: 24, etatsDefinis: ['repos'], etatsManquants: [], usage: 'Nommer ce qu’un survol révèle.', restriction: 'Deux natures : une bulle dessinée (bonne) et l’attribut `title` (lent, inaccessible au clavier).', teste: 'non', statut: 'incomplet' },

  /* --- médias --- */
  { id: 'avatar', nom: 'Portrait circulaire', famille: 'medias', source: 'Dial.tsx (avatars), People pages', variantes: ['12 – 28px', '40px'], tokens: ['--glass-b'], occurrences: 18, etatsDefinis: ['repos', 'selectionne'], etatsManquants: ['erreur'], usage: 'Reconnaître une personne sans écrire son nom.', restriction: 'Aucun repli si l’image manque : la place reste vide.', teste: 'non', statut: 'incomplet' },
  { id: 'galerie-photo', nom: 'Galerie photo', famille: 'medias', source: 'Memory/moments (media[])', variantes: ['bande', 'grille'], tokens: [], occurrences: 9, etatsDefinis: ['repos'], etatsManquants: ['chargement', 'vide'], usage: 'Revoir les images d’un moment.', restriction: 'Pas de zoom, pas de légende, pas de navigation clavier entre images.', teste: 'non', statut: 'incomplet' },
  { id: 'player-audio', nom: 'Lecteur audio', famille: 'medias', source: 'Soundtrack.tsx', variantes: ['ambiance', 'morceau'], tokens: ['--accent'], occurrences: 3, etatsDefinis: ['repos', 'lecture', 'pause'], etatsManquants: ['chargement', 'erreur'], usage: 'Écouter une partition.', restriction: 'Pas de forme d’onde, pas de position accessible au clavier.', teste: 'partiel', statut: 'incomplet' },
  { id: 'forme-onde', nom: 'Forme d’onde', famille: 'medias', source: 'aucune', variantes: [], tokens: [], occurrences: 0, etatsDefinis: [], etatsManquants: ['tous'], usage: 'Voir le son, s’y repérer.', restriction: 'N’existe pas. PROPOSITION — pas de nouveau moteur multimédia dans cette mission.', teste: 'non', statut: 'propose' },
  { id: 'import', nom: 'Import de fichier', famille: 'medias', source: 'moments (docs, 3 Mo max)', variantes: ['glisser', 'bouton'], tokens: ['--glass'], occurrences: 4, etatsDefinis: ['repos', 'survol'], etatsManquants: ['chargement', 'erreur', 'succes'], usage: 'Faire entrer un document.', restriction: 'La limite de 3 Mo est dite après l’échec, pas avant.', teste: 'non', statut: 'incomplet' },
  { id: 'recadrage', nom: 'Recadrage', famille: 'medias', source: 'aucune', variantes: [], tokens: [], occurrences: 0, etatsDefinis: [], etatsManquants: ['tous'], usage: 'Cadrer un portrait.', restriction: 'N’existe pas. PROPOSITION.', teste: 'non', statut: 'propose' },

  /* --- états & permissions --- */
  { id: 'etat-vide', nom: 'État vide', famille: 'etats', source: 'chaque page', variantes: ['texte seul', 'avec action'], tokens: ['--dim'], occurrences: 23, etatsDefinis: ['repos'], etatsManquants: [], usage: 'Dire qu’il n’y a rien, et proposer le premier pas.', restriction: '23 formulations différentes. Aucune règle commune : certaines proposent une action, d’autres non.', teste: 'oui', statut: 'incomplet' },
  { id: 'etat-chargement', nom: 'État de chargement', famille: 'etats', source: 'App.tsx, pages', variantes: ['phrase', 'pilule occupée'], tokens: ['--dim'], occurrences: 7, etatsDefinis: ['chargement'], etatsManquants: [], usage: 'Dire qu’on travaille, sans mentir sur l’avancement.', restriction: 'Aucun squelette : la page saute quand les données arrivent.', teste: 'non', statut: 'incomplet' },
  { id: 'etat-erreur', nom: 'État d’erreur', famille: 'etats', source: 'Galerie.tsx, Preview, pages', variantes: ['inline', 'pleine page'], tokens: ['--coral'], occurrences: 12, etatsDefinis: ['erreur'], etatsManquants: [], usage: 'Dire ce qui a échoué et ce qu’on peut faire.', restriction: 'Le message est parfois technique (« Cause : … »). Utile pour nous, à traduire pour la personne.', teste: 'oui', statut: 'incomplet' },
  { id: 'synchronisation', nom: 'État de synchronisation', famille: 'etats', source: 'TopBar.tsx, store.sync', variantes: ['idle', 'saving', 'synced', 'offline', 'error'], tokens: ['--dim', '--coral'], occurrences: 5, etatsDefinis: ['repos', 'chargement', 'erreur'], etatsManquants: [], usage: 'Savoir si ce que je vois est enregistré.', restriction: 'Cinq états déclarés, deux seulement sont visibles distinctement.', teste: 'partiel', statut: 'incomplet' },
  { id: 'permission', nom: 'Représentation des permissions', famille: 'etats', source: 'Spaces, World, MiniSite (rôles)', variantes: ['propriétaire', 'collaborateur', 'invité', 'prestataire', 'visiteur'], tokens: ['--dim'], occurrences: 14, etatsDefinis: ['repos'], etatsManquants: [], usage: 'Comprendre ce qui m’appartient et ce que les autres voient.', restriction: 'Aucune permission n’est vérifiée côté serveur aujourd’hui (API absente). Ce qui s’affiche n’est pas une autorisation.', teste: 'non', statut: 'incomplet' },

  /* --- temps --- */
  { id: 'cadran', nom: 'Cadran', famille: 'temps', source: 'Dial.tsx (1418 lignes)', variantes: ['10 échelles', '6 thèmes'], tokens: ['--accent', '--glow', '--dim', '--faint'], occurrences: 1, etatsDefinis: ['repos', 'survol', 'selectionne'], etatsManquants: ['chargement'], usage: 'Lire le temps comme un espace.', restriction: 'Un seul composant porte l’identité entière. Aucune alternative textuelle pour lecteur d’écran (WCAG 2.2, 1.1.1).', teste: 'oui', statut: 'incomplet' },
  { id: 'timeline', nom: 'Timeline', famille: 'temps', source: 'LiveDay.tsx, Preview.tsx (scène)', variantes: ['day', 'film', 'vedette'], tokens: ['--accent', '--coral'], occurrences: 3, etatsDefinis: ['repos', 'lecture'], etatsManquants: ['focus'], usage: 'Voir la journée comme un ruban.', restriction: 'Le panneau `timeline` du store n’a pas de rendu propre : il vit dans deux composants distincts.', teste: 'partiel', statut: 'incomplet' },
  { id: 'anneau', nom: 'Anneau', famille: 'temps', source: 'Dial.tsx, wedding.rings', variantes: ['19 déclarés', '14 libellés'], tokens: ['--accent'], occurrences: 19, etatsDefinis: ['repos', 'actif'], etatsManquants: [], usage: 'Une couche de temps nommée.', restriction: '10 échelles de temps ≠ 10 anneaux. Le vocabulaire prête à confusion ; la galerie le dit.', teste: 'oui', statut: 'existant' },
  { id: 'causalite', nom: 'Relation de causalité', famille: 'temps', source: 'store (dependencies), Scenarios', variantes: ['dépendance', 'conséquence'], tokens: ['--coral', '--accent'], occurrences: 8, etatsDefinis: ['repos'], etatsManquants: [], usage: 'Voir qu’un déplacement en entraîne un autre.', restriction: 'Visible dans Scénarios, invisible ailleurs. Le lien n’est jamais montré hors du mode simulation.', teste: 'oui', statut: 'incomplet' },
  { id: 'retour-present', nom: 'Retour au présent', famille: 'temps', source: 'AimeBar, App.tsx', variantes: ['bouton', 'Échap'], tokens: [], occurrences: 4, etatsDefinis: ['repos'], etatsManquants: [], usage: 'Revenir à maintenant, toujours possible.', restriction: 'Fonctionne. C’est un des rares gestes tenus partout — à préserver tel quel.', teste: 'oui', statut: 'existant' },

  /* --- modèles --- */
  { id: 'modele-accueil', nom: 'Accueil', famille: 'modeles', source: 'App.tsx', variantes: ['vie', 'mariage'], tokens: ['--bg', '--fg'], occurrences: 1, etatsDefinis: ['repos', 'chargement'], etatsManquants: [], usage: 'Arriver.', restriction: 'Le cadran porte tout. Aucune hiérarchie secondaire.', teste: 'oui', statut: 'existant' },
  { id: 'modele-minisite', nom: 'Mini-site', famille: 'modeles', source: 'MiniSiteViewer.tsx, buildSite', variantes: ['11 sections', '3 modes'], tokens: ['--bg', '--fg', '--accent'], occurrences: 1, etatsDefinis: ['repos', 'degrade'], etatsManquants: ['chargement'], usage: 'Montrer l’événement à ceux qui n’ont pas l’application.', restriction: 'Lit `/api/minisite`, absent : l’état dégradé est la seule version visible hors galerie.', teste: 'oui', statut: 'incomplet' },
  { id: 'modele-connexion', nom: 'Connexion', famille: 'modeles', source: 'Account (SettingsSheet)', variantes: ['Google', 'lien magique'], tokens: ['--fg'], occurrences: 1, etatsDefinis: ['repos', 'erreur'], etatsManquants: ['chargement'], usage: 'Entrer.', restriction: 'Supabase Auth n’est pas raccordé : le bouton existe, la session ne s’établit pas.', teste: 'non', statut: 'incomplet' },
];

/* ═══════════════════════════════════════════════ 8. ACCESSIBILITÉ MESURÉE */

export interface ConstatA11y {
  id: string;
  critere: string;
  niveau: 'A' | 'AA' | 'AAA';
  /** Mesuré, pas supposé. */
  mesure: string;
  verdict: 'conforme' | 'echec' | 'a-verifier';
  correction: string;
}

export const A11Y: ConstatA11y[] = [
  { id: 'contraste-texte', critere: '1.4.3 Contraste (texte)', niveau: 'AA', mesure: 'Texte principal 18.09:1, secondaire 6.05:1, accent 4.57:1 — conformes sur le fond noir.', verdict: 'conforme', correction: 'Rien. Vérifier chaque thème : le monochrome passe à 17.57:1, mais les surfaces translucides n’ont pas été mesurées.' },
  { id: 'contraste-chip', critere: '1.4.3 Contraste (texte)', niveau: 'AA', mesure: 'Chip sélectionné au survol : --fg sur --fg, soit 1.00:1. Le libellé disparaît.', verdict: 'echec', correction: 'Ajouter `color: var(--ink)` à `.chip-on:hover`. Trois lignes de CSS, effet immédiat.' },
  { id: 'contraste-bordure', critere: '1.4.11 Contraste des composants', niveau: 'AA', mesure: 'Bordures de champ --faint : 1.31:1. Le seuil est 3:1 pour délimiter un contrôle.', verdict: 'echec', correction: 'Passer la bordure de champ à un ton mesurant ≥3:1, sans toucher aux séparateurs décoratifs.' },
  { id: 'desactive', critere: '1.4.3 + usage', niveau: 'AA', mesure: 'Bouton désactivé à `opacity: .4` : le libellé tombe autour de 2.4:1.', verdict: 'echec', correction: 'Ne pas désactiver par opacité seule : garder le texte lisible et retirer l’affordance (curseur, fond).' },
  { id: 'focus', critere: '2.4.7 Focus visible + 2.4.11', niveau: 'AA', mesure: 'Un outline global existe. Les champs l’annulent pour une ombre interne. Les cartes cliquables n’ont pas de focus propre visible.', verdict: 'a-verifier', correction: 'Un seul style de focus, plus une variante sur fond clair. Ne jamais annuler l’outline sans le remplacer par un repère de même contraste.' },
  { id: 'cible-tactile', critere: '2.5.8 Taille de cible', niveau: 'AA', mesure: '`.chip` mesure environ 26px de haut. Le seuil est 24px minimum, 44px recommandé.', verdict: 'a-verifier', correction: '24px mini partout, 44px pour les actions principales sur écran tactile.' },
  { id: 'cadran-alternative', critere: '1.1.1 Contenu non textuel', niveau: 'A', mesure: 'Le cadran est un SVG sans description textuelle de son contenu. Aucun équivalent tabulaire.', verdict: 'echec', correction: 'Un `aria-describedby` qui résume l’état, plus un bouton « lire sous forme de liste ».' },
  { id: 'modale-focus', critere: '2.4.3 Ordre de focus', niveau: 'A', mesure: 'Aucune modale ne piège le focus ; la tabulation atteint l’arrière-plan.', verdict: 'echec', correction: 'Piège de focus et restitution au déclencheur à la fermeture — la galerie a déjà l’Échap, il manque le piège.' },
  { id: 'reduction-mouvement', critere: '2.3.3 Animations', niveau: 'AAA', mesure: '`prefers-reduced-motion` respecté en CSS. Framer Motion non couvert.', verdict: 'a-verifier', correction: 'Lire la préférence dans le composant et passer `transition: {duration: 0}`.' },
  { id: 'libelles', critere: '4.1.2 Nom, rôle, valeur', niveau: 'A', mesure: 'Les boutons icône portent `aria-label` dans la plupart des cas. Trois `btn-round` n’en ont pas.', verdict: 'a-verifier', correction: 'Un contrôle automatique qui refuse un bouton sans texte accessible.' },
];

/* ═══════════════════════════════════════════════════════════════ 9. ÉCARTS */

export interface Ecart {
  id: string;
  type: 'valeur-en-dur' | 'doublon' | 'variante-inutile' | 'orphelin' | 'contraste' | 'etat-manquant' | 'responsive' | 'interaction' | 'documentation';
  gravite: 'haute' | 'moyenne' | 'basse';
  resume: string;
  mesure: string;
  fichier: string;
  correction: string;
  /** Correction appliquée dans cette mission, ou non. */
  traite: boolean;
}

export const ECARTS: Ecart[] = [
  { id: 'chip-survol', type: 'contraste', gravite: 'haute', resume: 'Un chip sélectionné devient illisible au survol', mesure: '1.00:1 (ivoire sur ivoire)', fichier: 'src/index.css:35-37, 209', correction: '`color: var(--ink)` sur `.chip-on:hover`, plus une garde sur fond clair', traite: true },
  { id: 'tailles-texte', type: 'valeur-en-dur', gravite: 'haute', resume: '51 tailles de texte pour 12 usages', mesure: '51 valeurs distinctes (CSS et inline) sur 89 fichiers', fichier: 'src/components/*.tsx', correction: 'Ramener à 12 styles nommés, par conversion progressive', traite: false },
  { id: 'blancs-ivoire', type: 'doublon', gravite: 'moyenne', resume: 'Deux blancs pour la même intention', mesure: 'blanc pur ×169 (dont #ffffff ×13) contre --fg #f3f0e8 ×13', fichier: 'src/components/*.tsx', correction: 'Utiliser `var(--fg)` partout, réserver #fff aux reflets', traite: false },
  { id: 'deux-root', type: 'doublon', gravite: 'haute', resume: 'Deux `:root` redéfinissent les mêmes tokens', mesure: '--font-sans et --font-serif déclarés 2 fois ; Manrope jamais appliqué', fichier: 'src/index.css:3 et :101', correction: 'Fusionner en un seul bloc, puis extraire', traite: false },
  { id: 'cartes-rayons', type: 'variante-inutile', gravite: 'moyenne', resume: 'Trois rayons de carte', mesure: '22px, 26px, et rounded-2xl (16px) ×100', fichier: 'src/index.css:95, 145', correction: 'Un seul rayon de carte (26px), une exception documentée', traite: false },
  { id: 'boutons-hauteur', type: 'interaction', gravite: 'moyenne', resume: 'Boutons primaire et secondaire ne s’alignent pas', mesure: 'padding .5rem contre .45rem, hauteur non définie', fichier: 'src/index.css:25, 28', correction: 'Hauteur explicite commune (ex. 36px), padding horizontal seul variable', traite: false },
  { id: 'pas-de-presse', type: 'etat-manquant', gravite: 'moyenne', resume: 'Aucun état pressé', mesure: '0 règle `:active` sur les boutons', fichier: 'src/index.css', correction: '`:active { transform: scale(.98) }` et une réduction de luminosité', traite: false },
  { id: 'pas-de-chargement', type: 'etat-manquant', gravite: 'moyenne', resume: 'Les boutons ne savent pas attendre', mesure: '1 état occupé, réservé à la pilule', fichier: 'AimeBar.tsx', correction: 'Un état `data-busy` générique : libellé conservé, libellé remplacé par « … »', traite: false },
  { id: 'orphelins-panneaux', type: 'orphelin', gravite: 'basse', resume: 'Deux panneaux déclarés sans rendu', mesure: '19 déclarés, 17 montés (menu, timeline)', fichier: 'src/lib/store.ts', correction: 'Soit monter, soit retirer du type — décision humaine', traite: false },
  { id: 'douze-anneaux', type: 'documentation', gravite: 'basse', resume: '« Dix dimensions » ne correspond ni aux échelles ni aux anneaux', mesure: '10 échelles ≠ 19 anneaux ≠ 14 libellés', fichier: 'scales.ts, defaults.ts', correction: 'Nommer les deux objets différemment dans l’interface', traite: false },
  { id: 'signe-plus', type: 'interaction', gravite: 'moyenne', resume: 'Le centre de la pilule est un +, pas le ✦ demandé', mesure: '0 occurrence de ✦ dans src/', fichier: 'AimeBar.tsx:112', correction: 'Remplacer le tracé par ✦, en gardant la rotation d’ouverture', traite: true },
  { id: 'recherches-deux', type: 'interaction', gravite: 'moyenne', resume: 'Deux recherches différentes, indistinguables', mesure: 'TopBar filtre, CommandBar interprète', fichier: 'TopBar.tsx, CommandBar.tsx', correction: 'Nommer la seconde « Dire une intention »', traite: false },
];

/* ═══════════════════════════════ 9 bis. TROIS ANOMALIES, TROIS CAUSES
 *
 * Ces trois défauts ont été montrés visuellement avant d'être expliqués.
 * Chacun a une cause unique et nommable — pas un « manque de finition ».
 */

export interface Anomalie {
  id: string;
  symptome: string;
  /** La cause exacte, dans le code. */
  cause: string;
  /** La ou les lignes fautives. */
  preuve: string;
  /** Ce que ça coûte. */
  cout: string;
  correction: string;
  /** Vraie correction appliquée, ou recommandation. */
  applique: boolean;
}

export const ANOMALIES: Anomalie[] = [
  {
    id: 'trop-arrondis',
    symptome: 'Les boutons sont trop arrondis. Un bouton de 40px de haut a un rayon de 20px : c’est un demi-cercle, pas un bouton.',
    cause: 'Le rayon n’est pas une décision de forme, c’est un héritage. `.btn-solid` et `.btn-ghost` portent 999px dès leur première définition, et 208 `rounded-full` sont appliqués à des éléments qui ne sont pas des pilules (icônes, pastilles, avatars, mais aussi des blocs). Le 999px sert de valeur par défaut universelle : il rend toute forme « douce » sans jamais choisir.',
    preuve: 'index.css:25 (.btn-solid), :28 (.btn-ghost) — border-radius: 999px · 208 rounded-full, 100 rounded-2xl, 18 rounded-3xl dans les composants',
    cout: 'L’identité perd son tranchant. Une pilule de 999px sur un bouton large de 200px produit un ovale instable, qui change de silhouette selon le texte.',
    correction: 'Un rayon de bouton fixe et court (4px ou 6px), 999px réservé aux pilules et pastilles de moins de 44px, un seul rayon de carte. Trois valeurs au total.',
    applique: false,
  },
  {
    id: 'libelles-deux-lignes',
    symptome: 'Dans les grands boutons, le libellé passe sur deux lignes et le bouton se déforme.',
    cause: 'Le bouton n’a jamais de hauteur propre : sa hauteur est la somme du padding et du texte. Comme `.btn-solid` et `.btn-ghost` n’ont pas de `white-space: nowrap`, un conteneur étroit (barre latérale, bouton dans une colonne de grille) force le retour à la ligne, et le bouton grandit au lieu de tronquer. Deux paddings différents — .5rem contre .45rem — empêchent en plus deux boutons côte à côte de s’aligner.',
    preuve: 'index.css:25 padding .5rem 1rem · :28 padding .45rem .9rem · aucune règle white-space sur .btn-solid ni .btn-ghost · aucune hauteur définie',
    cout: 'Une rangée d’actions ne s’aligne jamais. Sur mobile, le bouton principal devient deux fois plus haut que le secondaire.',
    correction: 'Hauteur explicite (36px, 44px tactile), padding horizontal seul, `white-space: nowrap`, et `text-overflow` pour le cas extrême. Le libellé se raccourcit, le bouton ne se déforme pas.',
    applique: false,
  },
  {
    id: 'noir-sur-noir',
    symptome: 'Un bouton sélectionné devient illisible au survol : le texte disparaît dans son propre fond.',
    cause: '`.chip-on` définit son fond et sa couleur d’encre, mais AUCUNE règle `.chip-on:hover` n’existait. Au survol, c’est `.chip:hover` qui s’applique — et `.chip` impose `color: var(--fg)`. Le texte repasse donc en ivoire sur un fond ivoire : 1.00:1. Trois règles de survol concurrentes plus tard dans le fichier (l.219) reposent le fond sans jamais reposer la couleur, ce qui fige le défaut.',
    preuve: 'index.css:35 (.chip: color --fg) · :209 (.chip-on: background --fg, color --ink) · aucune règle .chip-on:hover avant le correctif',
    cout: 'L’action de sélection, la plus utilisée d’une interface à filtres, s’efface au moment précis où l’on s’en sert.',
    correction: 'Réécrire `color: var(--ink)` sur `.chip-on:hover`, `.chip-on:focus-visible` et `.chip-on:active`, plus une contrepartie monochrome. Chaque état possède ses deux couleurs ou n’existe pas.',
    applique: true,
  },
];

/* ═════════════════════════════════════════════════════ 10. MÉTIERS & THÈMES */

export interface ThemeMetier {
  id: string;
  nom: string;
  /** Ce qui change par rapport au socle. */
  heritage: string[];
  /** Ce qui ne doit JAMAIS changer. */
  invariant: string[];
  statut: 'existant' | 'propose';
}

export const METIERS: ThemeMetier[] = [
  { id: 'socle', nom: 'Socle AIME', heritage: ['palette sombre', 'typographie', 'espacements', 'contrastes', 'composants'], invariant: ['les 10 échelles', 'le cadran', 'AI · ✦ · ME', 'le retour au présent', 'la causalité'], statut: 'existant' },
  { id: 'mariage', nom: 'Mariage', heritage: ['rose #f9a8d4', 'or #fcd34d', 'vocabulaire du jour J'], invariant: ['la structure du temps', 'les permissions', 'le cadran'], statut: 'existant' },
  { id: 'vie', nom: 'Vie quotidienne', heritage: ['accent bleu', 'neutralité'], invariant: ['les mêmes composants'], statut: 'existant' },
  { id: 'musique', nom: 'Musiciens', heritage: ['formes d’onde (proposées)', 'transport', 'SID° temporel'], invariant: ['boutons', 'champs', 'contrastes'], statut: 'propose' },
  { id: 'photo', nom: 'Photographes', heritage: ['galeries (proposées)', 'recadrage (proposé)'], invariant: ['boutons', 'champs'], statut: 'propose' },
  { id: 'metier', nom: 'Artisans, restaurateurs, commerces', heritage: ['fiches, agenda, devis'], invariant: ['socle'], statut: 'propose' },
  { id: 'association', nom: 'Associations', heritage: ['membres, événements'], invariant: ['socle'], statut: 'propose' },
];

/* ══════════════════════════════════════════════════════════════ 11. FAMILLES */

/** Les douze familles de la planche, dans l'ordre de lecture. */
export interface FamillePlanche {
  id: FamilleDS;
  numero: string;
  titre: string;
  sous: string;
  /** Ce qu'on doit avoir compris après avoir lu la famille. */
  objectif: string;
}

export const PLANCHES: FamillePlanche[] = [
  { id: 'identite', numero: '01', titre: 'Identité', sous: 'Logo, étoile, symboles, signature, univers graphiques', objectif: 'Reconnaître AIME sans lire son nom.' },
  { id: 'couleurs', numero: '02', titre: 'Couleurs', sous: 'Primitives, sémantiques, surfaces, texte, états, thèmes', objectif: 'Savoir quelle couleur choisir sans en inventer une.' },
  { id: 'typographie', numero: '03', titre: 'Typographie', sous: 'Douze styles, du titre monumental à l’information secondaire', objectif: 'Placer un texte sans hésiter une seconde.' },
  { id: 'geometrie', numero: '04', titre: 'Géométrie', sous: 'Grille, espacements, rayons, ombres, densités, radial', objectif: 'Composer sans mesurer au hasard.' },
  { id: 'boutons', numero: '05', titre: 'Boutons et actions', sous: 'Dix natures, neuf états, une seule règle de lisibilité', objectif: 'Choisir le bon bouton, et ne jamais le casser.' },
  { id: 'champs', numero: '06', titre: 'Champs et réglages', sous: 'Saisie, sélection, curseurs, panneaux de propriétés', objectif: 'Régler précisément, sans notice.' },
  { id: 'conteneurs', numero: '07', titre: 'Conteneurs et navigation', sous: 'Cartes, panneaux, modales, tiroirs, barres', objectif: 'Savoir où poser une chose, et pourquoi.' },
  { id: 'medias', numero: '08', titre: 'Médias', sous: 'Portraits, images, son, import, propositions manquantes', objectif: 'Distinguer ce qui existe de ce qui est proposé.' },
  { id: 'etats', numero: '09', titre: 'États et permissions', sous: 'Visuel, fonctionnel, temporel, publication, rôles', objectif: 'Comprendre ce qui m’appartient et ce que les autres voient.' },
  { id: 'temps', numero: '10', titre: 'Temps, mouvement et causalité', sous: 'Dix dimensions, anneaux, transitions, passé-présent-futur', objectif: 'Sentir que le temps est un espace, pas une ligne.' },
  { id: 'accessibilite', numero: '11', titre: 'Accessibilité universelle', sous: 'Contrastes mesurés, clavier, cibles, alternatives', objectif: 'Vérifier, pas déclarer.' },
  { id: 'modeles', numero: '12', titre: 'Modèles et écrans complets', sous: 'Les assemblages réels, reliés aux 79 fiches', objectif: 'Voir un composant dans son vrai contexte.' },
  { id: 'laboratoire', numero: '13', titre: 'Laboratoire vivant', sous: 'Trois portées, une cascade, six expressions du même objet', objectif: 'Régler, voir l’effet, revenir — sans recharger.' },
  { id: 'export', numero: '14', titre: 'Export et sauvegarde', sous: 'Sept livrables réels, testés avant d’être annoncés', objectif: 'Emporter le système, et pouvoir le restaurer.' },
  { id: 'mesure', numero: '15', titre: 'Mesure du temps', sous: 'L’ambition des 80 %, et le protocole qui la rend vraie', objectif: 'Transformer une ambition en nombre mesuré.' },
  { id: 'grammaire', numero: '16', titre: 'Grammaire et ton', sous: 'Six règles d’écriture, un lexique, une signature', objectif: 'Parler AIME sans inventer un second ton.' },
  { id: 'journal', numero: '17', titre: 'Journal et décisions', sous: 'Ce qui a changé, pourquoi, et ce qui attend', objectif: 'Ne pas se contredire en trois mois.' },
];

/* ═══════════════════════════════════════════════════════ 12. EXPORT & MESURE */

/**
 * Le registre s'exporte. Ce n'est pas une seconde source : c'est la lecture
 * de la source existante, au format ouvert. Aucune valeur n'est appliquée en
 * important ce fichier — il est fait pour être relu, comparé, versionné.
 */
export function exporterRegistre() {
  return {
    nom: 'AIME Living Design System',
    version: '0.1.0 — planche maître',
    date: new Date().toISOString().slice(0, 10),
    architecture: ['primitif', 'semantique', 'composant', 'theme', 'exception'],
    primitifs: { couleur: PRIMITIFS_COULEUR, verre: PRIMITIFS_VERRE },
    tokens: TOKENS,
    typographie: { styles: TYPOGRAPHIE, ecart: TYPO_ECART },
    geometrie: GEOMETRIE,
    espacements: ESPACEMENTS,
    mouvement: { transitions: MOUVEMENT, regles: MOUVEMENT_REGLES },
    etats: ETATS_BOUTON,
    composants: COMPOSANTS,
    accessibilite: A11Y,
    ecarts: ECARTS,
    metiers: METIERS,
    familles: PLANCHES,
  };
}

export type RegistreExporte = ReturnType<typeof exporterRegistre>;

/* ---------------------------------------------------------------- synthèse */

/** Les chiffres de la planche, calculés — jamais écrits à la main. */
export function synthese() {
  const parStatut = (s: ComposantDS['statut']) => COMPOSANTS.filter((c) => c.statut === s).length;
  const parFamille = (f: FamilleDS) => COMPOSANTS.filter((c) => c.famille === f).length;
  return {
    composants: COMPOSANTS.length,
    existants: parStatut('existant') + parStatut('incomplet'),
    incomplets: parStatut('incomplet'),
    proposes: parStatut('propose'),
    ecarts: ECARTS.length,
    ecartsTraites: ECARTS.filter((e) => e.traite).length,
    ecartsHaute: ECARTS.filter((e) => e.gravite === 'haute').length,
    tokens: TOKENS.length,
    taillesDistinctes: TYPO_ECART.taillesDistinctes,
    styles: TYPOGRAPHIE.length,
    a11yEchecs: A11Y.filter((a) => a.verdict === 'echec').length,
    a11yAverifier: A11Y.filter((a) => a.verdict === 'a-verifier').length,
    a11yConformes: A11Y.filter((a) => a.verdict === 'conforme').length,
    parFamille: Object.fromEntries(PLANCHES.map((p) => [p.id, parFamille(p.id)])) as Record<FamilleDS, number>,
    etatsDefinis: new Set(COMPOSANTS.flatMap((c) => c.etatsDefinis)).size,
    etatsAttendus: 9,
  };
}

/* --------------------------------------------------- mesure du gain (80 %) */

/**
 * L'objectif « 80 % de gain de temps » ne se décrète pas : il se mesure sur
 * des tâches comparables, à qualité équivalente. Voici le protocole, prêt à
 * exécuter — aucun chiffre n'est avancé avant d'avoir été mesuré.
 */
export interface TacheMesuree {
  id: string;
  tache: string;
  /** Ce qu'on chronomètre exactement. */
  chronometre: string;
  /** La référence : sans le système de design. */
  reference: string;
  /** Avec le système. */
  avecSysteme: string;
  /** Comment on juge la qualité équivalente. */
  qualite: string;
}

export const PROTOCOLE_GAIN: TacheMesuree[] = [
  { id: 't1', tache: 'Créer un bouton conforme', chronometre: 'Premier clic → bouton en place, contraste vérifié', reference: 'Sans système : choisir couleurs, mesurer, tester 3 états', avecSysteme: 'Copier la classe existante depuis la planche', qualite: 'Contraste ≥4.5:1 mesuré, 9 états présents' },
  { id: 't2', tache: 'Composer un formulaire de 6 champs', chronometre: 'Premier clic → formulaire soumis une fois en test', reference: 'Styles ad hoc, validation à écrire', avecSysteme: 'Champs du registre, libellés du registre', qualite: 'Chaque champ a un libellé, une erreur, un focus' },
  { id: 't3', tache: 'Créer un état vide', chronometre: 'Premier clic → écran relu', reference: 'Écrire le texte et l’action à la main', avecSysteme: 'Modèle du registre, copié', qualite: 'Message + action + ton cohérents' },
  { id: 't4', tache: 'Ajouter une page avec titre, sections, cartes', chronometre: 'Premier clic → page relue', reference: 'Grille improvisée, espacements au jugé', avecSysteme: 'Grille et espacements du registre', qualite: 'Aligné sur les 12 colonnes, espacements multiples de 4' },
  { id: 't5', tache: 'Adapter un écran au thème monochrome', chronometre: 'Premier clic → contrastes mesurés', reference: 'Repasser chaque couleur à la main', avecSysteme: 'Tokens sémantiques : rien à changer si le composant les utilise', qualite: 'Aucun texte sous 4.5:1' },
  { id: 't6', tache: 'Rendre un composant accessible au clavier', chronometre: 'Premier clic → parcours complet au clavier', reference: 'Deviner les rôles, tester à la main', avecSysteme: 'Rôles du registre + vérificateur de contraste', qualite: 'Focus visible, rôle, libellé, Échap' },
];

export const PROTOCOLE_REGLES = {
  minimum: 'Six tâches, trois personnes, deux passages. On retient la médiane, pas la meilleure.',
  qualite: 'Une tâche n’est comptée que si la qualité est équivalente : un gain obtenu en dégradant ne compte pas.',
  formule: 'gain = 1 − (temps avec système / temps sans système)',
  interdiction: 'Aucun chiffre publié avant la mesure. Cette planche ne prétend rien : elle prépare la mesure.',
} as const;
