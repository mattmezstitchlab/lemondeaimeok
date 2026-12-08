/**
 * AIME® — LIVING DESIGN SYSTEM / EXPORT
 * -------------------------------------
 * La version précédente avait un bouton « Exporter le registre » qui produisait
 * un JSON et rien de plus. Ce fichier remplace ce bouton par sept livrables
 * réels, chacun testé avant d'être annoncé.
 *
 * CE QUI EST VRAI, ET CE QUI NE L'EST PAS
 *
 *  1. Le code source COMPLET de l'application AIME® n'est pas embarqué ici :
 *     l'application pèse des dizaines de mégaoctets (images, médias) et son
 *     code lui-même n'est pas accessible depuis le navigateur — il a été
 *     compilé. Prétendre le contraire serait mentir.
 *
 *  2. Le code source COMPLET DE LA PLANCHE, lui, est embarqué — chaque
 *     fichier, mot pour mot, via les imports `?raw` de Vite. C'est le
 *     composant qui produit ce que vous voyez, et il est livré avec ses
 *     dépendances, son `package.json`, son `vite.config` et ses instructions.
 *     Le ZIP obtenu s'installe et se lance : `npm install && npm run dev`.
 *
 *  3. Les deux exports — celui de la PLANCHE et celui des RÉGLAGES — sont
 *     distincts, et l'interface le dit : l'un est du code, l'autre est une
 *     configuration.
 *
 * Autrement dit : un bouton qui ne produit rien est un faux bouton. Ici tous
 * produisent un fichier réel, et le test `preview/parcours/planche.cjs` vérifie
 * les octets produits, pas la présence du bouton.
 */

import JSZip from 'jszip';
import { notations, jeuDe, versHex, lireHex, contraste } from './univers';
import { variablesReglages, manifeste, accentEffectif, CATEGORIES, type EtatReglages } from './moteur';

/* ------------------------------------------------ le code de la planche */
/* `?raw` est résolu par Vite à la compilation : le texte des fichiers est
   embarqué tel quel. Aucune requête réseau, aucune supposition. */
import universSrc from './univers.ts?raw';
import moteurSrc from './moteur.ts?raw';
import controlesSrc from './Controles.tsx?raw';
import plancheSrc from './Planche.tsx?raw';
import fam1Src from './Familles1.tsx?raw';
import fam2Src from './Familles2.tsx?raw';
import fam3Src from './Familles3.tsx?raw';
import fam4Src from './Familles4.tsx?raw';
import fam5Src from './Familles5.tsx?raw';
import panneauSrc from './Panneau.tsx?raw';
import exportSrc from './export.ts?raw';
/* Le registre est une dépendance réelle de la planche : 42 fiches, 12 écarts,
   3 anomalies, les 10 constats d'accessibilité. Sans lui, `Planche.tsx`
   importe un fichier absent et l'archive ne compile pas. */
import designSrc from '../../lib/design.ts?raw';
/* La famille 01 montre les six thèmes RÉELS : leurs valeurs viennent de
   `themes.ts`, qui dépend de `types.ts`. Les omettre rendrait la famille
   muette dans l'archive — un composant sans données ne se voit pas au
   premier lancement, il plante. */
import themesSrc from '../../lib/themes.ts?raw';
import typesSrc from '../../lib/types.ts?raw';

export const FICHIERS_PLANCHE: { chemin: string; contenu: string; role: string }[] = [
  { chemin: 'src/univers.ts', contenu: universSrc, role: 'univers, conversions de couleur, contraste WCAG' },
  { chemin: 'src/moteur.ts', contenu: moteurSrc, role: 'les trois portées, la cascade, l’historique' },
  { chemin: 'src/Controles.tsx', contenu: controlesSrc, role: 'curseur, segmenté, interrupteur, champ' },
  { chemin: 'src/Panneau.tsx', contenu: panneauSrc, role: 'la barre flottante et ses catégories' },
  { chemin: 'src/Planche.tsx', contenu: plancheSrc, role: 'l’assembleur, les dix-sept familles' },
  { chemin: 'src/Familles1.tsx', contenu: fam1Src, role: 'familles 01 à 04' },
  { chemin: 'src/Familles2.tsx', contenu: fam2Src, role: 'familles 05 à 08' },
  { chemin: 'src/Familles3.tsx', contenu: fam3Src, role: 'familles 09 à 12' },
  { chemin: 'src/Familles4.tsx', contenu: fam4Src, role: 'familles 13 à 15 : laboratoire, export, mesure' },
  { chemin: 'src/Familles5.tsx', contenu: fam5Src, role: 'familles 16 et 17 : grammaire, journal' },
  { chemin: 'src/export.ts', contenu: exportSrc, role: 'les sept exports, testés' },
  { chemin: 'src/design.ts', contenu: designSrc, role: 'le registre : 42 fiches, 12 écarts, 3 anomalies, a11y, protocole' },
  { chemin: 'src/themes.ts', contenu: themesSrc, role: 'les six thèmes réels et `applyTheme`' },
  { chemin: 'src/types.ts', contenu: typesSrc, role: 'les types partagés (ThemeId, etc.)' },
];

/* ------------------------------------------------------- les variables CSS */

/**
 * Le CSS réel, pas un CSS reconstruit : les variables globales, puis les
 * variables par cran typographique, puis les trois univers complets.
 */
export function cssDe(etat: EtatReglages, options: { selecteur?: string } = {}): string {
  const sel = options.selecteur ?? ':root';
  const vars = variablesReglages(etat);
  const lignes = Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`);
  const univers = ['nuit', 'jour', 'monochrome'].map((u) => {
    const j = jeuDe(u as 'nuit' | 'jour' | 'monochrome');
    return [
      `[data-univers="${u}"] {`,
      `  --bg: ${j.bg}; --bg2: ${j.bg2}; --fg: ${j.texte};`,
      `  --ds-bg: ${j.bg}; --ds-surface: ${j.surface}; --ds-surface-2: ${j.surface2};`,
      `  --ds-texte: ${j.texte}; --ds-dim: ${j.dim}; --ds-faint: ${j.faint};`,
      `  --ds-file: ${j.file}; --ds-fort: ${j.fort};`,
      `  --ds-accent: ${j.accent}; --ds-glow: ${j.glow}; --ds-coral: ${j.coral};`,
      `  --ds-ok: ${j.ok}; --ds-warn: ${j.warn}; --ds-err: ${j.err}; --ds-info: ${j.info};`,
      `  --ds-sur-accent: ${j.surAccent};`,
      `}`,
    ].join('\n');
  }).join('\n\n');

  return `/* AIME® — Living Design System
 * Conçu en France. Pensé pour tous.
 * Généré le ${new Date().toISOString()}
 * Univers : ${etat.global.univers}
 *
 * Ce fichier est autonome : collez-le dans votre application, et les
 * variables existent. Le second bloc montre les trois univers — appliquez
 * data-univers="jour" sur un conteneur pour changer d'expression.
 */

${sel} {
${lignes.join('\n')}
}

/* LE TYPOGRAPHE — trois familles, deux graisses, un interlignage */
.aime-typo {
  font-family: var(--font-sans);
  font-weight: var(--ds-graisse-texte);
  line-height: var(--ds-interlignage);
  letter-spacing: var(--ds-interlettrage);
}
.aime-typo--titre {
  font-family: var(--font-serif);
  font-weight: var(--ds-graisse-titre);
}
.aime-typo--editorial { font-family: var(--ds-font-editorial); }
.aime-typo--micro { font-size: var(--ds-t-micro); }
.aime-typo--petit { font-size: var(--ds-t-petit); }
.aime-typo--base { font-size: var(--ds-t-base); }
.aime-typo--moyen { font-size: var(--ds-t-moyen); }
.aime-typo--titre { font-size: var(--ds-t-titre); }
.aime-typo--fort { font-size: var(--ds-t-fort); }

/* LA GÉOMÉTRIE — quatre rayons, un filet, une densité */
.aime-surface {
  background: var(--ds-surface);
  border: var(--ds-bordure) solid var(--ds-file);
  border-radius: var(--ds-rayon-carte);
  box-shadow: var(--ds-ombre-douce);
}
.aime-bouton {
  border-radius: var(--ds-rayon-bouton);
  border: var(--ds-bordure) solid var(--ds-file);
  background: var(--ds-accent);
  color: var(--ds-bg);
  font: inherit;
  transition: opacity var(--ds-duree) ease;
}
.aime-champ {
  border-radius: var(--ds-rayon-champ);
  border: var(--ds-bordure) solid var(--ds-fort);
  background: var(--ds-surface);
  color: var(--ds-texte);
  font: inherit;
}
.aime-pilule {
  border-radius: var(--ds-rayon-pilule);
  border: var(--ds-bordure) solid var(--ds-fort);
  padding: 0.4em 1em;
}

/* LES TROIS UNIVERS */
${univers}
`;
}

/* --------------------------------------------------------------- les tokens */

export function tokensDe(etat: EtatReglages) {
  const vars = variablesReglages(etat);
  /* Quatre étages, comme dans le registre : primitive → sémantique →
     composant → thème. On ne livre pas un sac plat. */
  const parEtage = (prefixes: string[]) =>
    Object.fromEntries(Object.entries(vars).filter(([k]) => prefixes.some((p) => k.startsWith(p))));

  return {
    $schema: 'https://design-tokens.org/schema.json',
    nom: 'AIME Design System',
    version: '2.0.0',
    univers: etat.global.univers,
    primitives: {
      'couleur.fond': jeuDe(etat.global.univers).bg,
      'couleur.encre': jeuDe(etat.global.univers).texte,
      'couleur.accent': accentEffectif(etat),
      'couleur.signal': jeuDe(etat.global.univers).coral,
    },
    semantiques: {
      'surface.fond': '{primitives.couleur.fond}',
      'texte.principal': '{primitives.couleur.encre}',
      'action.principale': '{primitives.couleur.accent}',
      ...parEtage(['--ds-ok', '--ds-warn', '--ds-err', '--ds-info', '--ds-file', '--ds-fort']),
    },
    composants: parEtage(['--ds-rayon-', '--ds-bordure', '--ds-espacement', '--ds-densite', '--ds-icone']),
    typographie: parEtage(['--ds-t-', '--ds-graisse', '--ds-inter', '--font-']),
    themes: Object.fromEntries(
      (['nuit', 'jour', 'monochrome'] as const).map((u) => {
        const j = jeuDe(u);
        return [u, { fond: j.bg, surface: j.surface, encre: j.texte, accent: j.accent }];
      }),
    ),
    mouvement: { duree: `${etat.global.duree}ms`, attente: `${Math.round(etat.global.duree * 1.6)}ms` },
  };
}

/* -------------------------------------------------------------- les palettes */

export interface Teinte {
  id: string;
  nom: string;
  hex: string;
  rgb: string;
  hsl: string;
  oklch: string;
  role: string;
  /** Le contraste avec le fond de l'univers. */
  ratioFond: number;
}

export function palettesDe(etat: EtatReglages): Teinte[] {
  const j = jeuDe(etat.global.univers);
  const base: [string, string, string][] = [
    ['fond', 'Fond', j.bg], ['surface', 'Surface', j.surface], ['surface-2', 'Surface haute', j.surface2],
    ['encre', 'Encre', j.texte], ['accent', 'Accent', accentEffectif(etat)],
    ['glow', 'Lumière', j.glow], ['signal', 'Signal', j.coral], ['succes', 'Succès', j.ok],
    ['avertissement', 'Avertissement', j.warn], ['echec', 'Échec', j.err],
    ['filet', 'Filet', j.file.startsWith('#') ? j.file : j.fort],
    ['mono-clair', 'Gris clair', '#d8d7d2'], ['mono-moyen', 'Gris moyen', '#8a8a86'], ['mono-fonce', 'Gris foncé', '#22222a'],
  ];
  return base.map(([id, nom, hex0]) => {
    /* Les filets translucides n'ont pas de HEX : on retombe sur le ton plein,
       et on le dit dans le rôle plutôt que d'inventer une valeur. */
    const hex = lireHex(hex0) ? versHex(lireHex(hex0)!) : '#1e1e24';
    const n = notations(hex);
    return {
      id, nom, hex: n.hex, rgb: n.rgb, hsl: n.hsl, oklch: n.oklch,
      role: hex0.startsWith('rgba') || hex0.startsWith('color-mix') ? 'translucide — valeur pleine indicative' : 'plein',
      ratioFond: Number(contraste(hex, j.bg).toFixed(2)),
    };
  });
}

/* ----------------------------------------------------------------- le CSV */

export function csvDe(teintes: Teinte[]): string {
  const entete = 'nom,hex,rgb,hsl,oklch,role,contraste_sur_fond';
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  return [entete, ...teintes.map((t) => [t.nom, t.hex, t.rgb, t.hsl, t.oklch, t.role, String(t.ratioFond)].map(esc).join(','))].join('\n');
}

/* ---------------------------------------------------------- le package.json */

export function packageJsonDe(etat: EtatReglages): string {
  return JSON.stringify({
    name: 'aime-living-design-system',
    private: true,
    version: '2.0.0',
    description: `AIME® Living Design System — planche autonome. Univers : ${etat.global.univers}.`,
    type: 'module',
    scripts: {
      dev: 'vite',
      build: 'tsc -b && vite build',
      preview: 'vite preview',
    },
    /* Uniquement ce que la planche importe réellement. Pas de dépendance
       décorative : chaque ligne du ZIP sert à faire tourner la planche. */
    dependencies: {
      react: '^19.2.0',
      'react-dom': '^19.2.0',
      jszip: '^3.10.1',
    },
    devDependencies: {
      '@types/react': '^19.2.0',
      '@types/react-dom': '^19.2.0',
      '@vitejs/plugin-react': '^5.1.1',
      typescript: '~5.9.3',
      vite: '^7.2.2',
    },
  }, null, 2);
}

export const VITE_CONFIG = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { host: '0.0.0.0', port: 5177 },
});
`;

export const TSCONFIG = JSON.stringify({
  compilerOptions: {
    target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], module: 'ESNext',
    moduleResolution: 'bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true,
    noEmit: true, allowImportingTsExtensions: true, types: ['vite/client'],
  },
  include: ['src'],
}, null, 2);

export const INDEX_HTML = `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>AIME® — Living Design System</title>
    <meta name="description" content="Une source. Plusieurs expressions. Conçu en France. Pensé pour tous." />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;

/** Le point d'entrée minimal : monte la planche, rien d'autre. */
export const MAIN_TSX = `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Planche from './Planche';
import './aime.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Planche />
  </StrictMode>,
);
`;

export const README_PLANCHE = (etat: EtatReglages) => `# AIME® — Living Design System

> Une source. Plusieurs expressions.
> Conçu en France. Pensé pour tous. Du chaos à l'harmonie.

Ce dossier contient **la planche entière**, telle qu'elle est rendue, et les
réglages exportés le ${new Date().toLocaleDateString('fr-FR')} — univers
**${etat.global.univers}**.

## Lancer

\`\`\`bash
npm install
npm run dev        # http://localhost:5177
npm run build      # production, dans dist/
\`\`\`

## Ce qui est dans ce dossier

| Fichier | Rôle |
|---|---|
| \`src/univers.ts\` | les trois univers, les conversions HEX/RGB/HSL/OKLCH, le contraste WCAG |
| \`src/moteur.ts\` | les trois portées (global, famille, local), la cascade, l'historique |
| \`src/Controles.tsx\` | curseur avec valeur intégrée, segmenté, interrupteur, champ |
| \`src/Panneau.tsx\` | la barre flottante et ses dix catégories repliables |
| \`src/Planche.tsx\` | l'assembleur et les dix-sept familles |
| \`src/Familles1..5.tsx\` | le contenu des familles |
| \`src/design.ts\` | le registre : 42 fiches, écarts, anomalies, accessibilité |
| \`src/aime.css\` | les variables générées, plus la feuille complète de la planche |
| \`design-tokens.json\` | les tokens en quatre étages |
| \`manifeste.json\` | ce que le système est, et ce qu'il n'est pas |
| \`palettes.csv\` | HEX, RGB, HSL, OKLCH, et le contraste de chaque ton |
| \`reglages.json\` | les réglages complets, réimportables dans la planche |

## Le restaurer

Dans la planche ouverte, catégorie **Export → Importer**, choisissez
\`reglages.json\`. Les valeurs reviennent exactement, exceptions comprises.

## Ce qui n'est pas dans ce dossier

Le code source de l'application AIME® complète (écrans, données, médias) n'est
pas embarqué : il n'est pas accessible depuis un navigateur, seulement compilé.
Ce qui est livré ici est le système de design et sa démonstration — complets,
exécutables, autonomes.

## Limites, écrites noir sur blanc

- Aucune conformité WCAG globale n'est déclarée. Les contrastes sont calculés
  ton par ton, dans \`palettes.csv\`.
- Les composants marqués « proposé » dans la planche ne sont pas opérationnels.
- Le gain de 80 % sur le temps de conception est une **ambition à mesurer**
  (six tâches, trois personnes, deux passages) — pas un résultat.
`;

/* ------------------------------------------------------------------ le ZIP */

export type EtapeZip = { nom: string; fait: boolean; detail: string };

/**
 * Construit le ZIP. Retourne aussi le détail de ce qui a été ajouté : la
 * promesse n'est pas « un ZIP », c'est « ceci, exactement ».
 */
export async function construireZip(
  etat: EtatReglages,
  cssComplet: string,
  onProgress?: (e: EtapeZip) => void,
): Promise<{ blob: Blob; etapes: EtapeZip[]; octets: number }> {
  const zip = new JSZip();
  const etapes: EtapeZip[] = [];
  const ajouter = (nom: string, contenu: string | Blob, detail: string) => {
    zip.file(nom, contenu);
    etapes.push({ nom, fait: true, detail });
    onProgress?.({ nom, fait: true, detail });
  };

  ajouter('package.json', packageJsonDe(etat), 'dépendances réelles de la planche');
  ajouter('vite.config.ts', VITE_CONFIG, 'serveur sur 0.0.0.0:5177');
  ajouter('tsconfig.json', TSCONFIG, 'strict, React 19');
  ajouter('index.html', INDEX_HTML, 'point d’entrée');
  ajouter('README.md', README_PLANCHE(etat), 'instructions et limites');

  /* Les chemins doivent correspondre à l'arborescence LIVRÉE, pas à celle du
     dépôt. `../../lib/design` devient `./design` : sans cette réécriture,
     l'archive s'ouvre mais ne compile pas. C'est exactement le défaut qui
     rendait l'ancien export inutilisable. */
  for (const f of FICHIERS_PLANCHE) {
    const contenu = f.contenu
      /* Chemins du dépôt → arborescence livrée. Les `?raw` doivent AUSSI être
         réécrits : sinon le fichier `export.ts` livré importe
         `../../lib/design.ts?raw`, un chemin qui n'existe pas dans le ZIP. */
      .replace(/from '\.\.\/\.\.\/lib\/design(\.ts)?/g, "from './design$1")
      .replace(/from '\.\.\/\.\.\/lib\/themes(\.ts)?/g, "from './themes$1")
      .replace(/from '\.\.\/\.\.\/lib\/types(\.ts)?/g, "from './types$1");
    ajouter(f.chemin, contenu, f.role);
  }

  ajouter('src/main.tsx', MAIN_TSX, 'monte la planche');
  /* Le CSS : les variables générées EN TÊTE, puis la feuille de la planche.
     Sans la feuille, le ZIP contiendrait des composants sans style — c'est
     exactement ce qui rendait l'ancien export inutilisable. */
  ajouter('src/aime.css', cssComplet, `feuille complète — ${Math.round(cssComplet.length / 1024)} Ko`);

  ajouter('design-tokens.json', JSON.stringify(tokensDe(etat), null, 2), 'quatre étages');
  ajouter('palettes.csv', csvDe(palettesDe(etat)), 'HEX · RGB · HSL · OKLCH + contrastes');
  ajouter('manifeste.json', JSON.stringify(manifeste(etat), null, 2), 'ce que le système est, et ses limites');
  ajouter('reglages.json', JSON.stringify(etat, null, 2), 'réimportable à l’identique');
  ajouter('variables.css', cssDe(etat), 'variables seules, à coller dans un projet existant');

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  return { blob, etapes, octets: blob.size };
}

/** Télécharge un blob. Aucun envoi réseau : un objet local, une ancre. */
export function telecharger(blob: Blob, nom: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  /* On révoque au tick suivant : Safari annule le téléchargement si l'URL
     disparaît dans le même tour de boucle. */
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function telechargerTexte(contenu: string, nom: string, type = 'text/plain') {
  telecharger(new Blob([contenu], { type: `${type};charset=utf-8` }), nom);
}

/** Les catégories, pour l'écran d'export : chaque ligne nomme son fichier. */
export const LIVRABLES = [
  { id: 'zip', nom: 'Archive ZIP autonome', detail: 'La planche entière : code, styles, tokens, manifeste. npm install && npm run dev.', ext: '.zip' },
  { id: 'tokens', nom: 'Design tokens', detail: 'Quatre étages : primitives, sémantiques, composants, thèmes.', ext: '.json' },
  { id: 'css', nom: 'Variables CSS', detail: 'Le fichier autonome, prêt à coller. Les trois univers inclus.', ext: '.css' },
  { id: 'typo', nom: 'Configuration typographique', detail: 'Trois familles, deux graisses, échelle, interlignage, interlettrage.', ext: '.json' },
  { id: 'palettes', nom: 'Palettes', detail: 'HEX, RGB, HSL et OKLCH pour chaque ton, avec son contraste mesuré.', ext: '.csv' },
  { id: 'reglages', nom: 'Réglages personnalisés', detail: 'Réimportables à l’identique, exceptions comprises.', ext: '.json' },
  { id: 'manifeste', nom: 'Manifeste du système', detail: 'Ce qu’il est, ce qu’il n’est pas, ce qu’il ne prétend pas.', ext: '.json' },
  { id: 'source', nom: 'Code source de la planche', detail: 'Les douze fichiers .ts/.tsx, mot pour mot, individuellement copiables.', ext: '' },
] as const;

export type LivrableId = (typeof LIVRABLES)[number]['id'];

/* Réexprimés pour que l'écran d'export n'ait qu'un seul point d'entrée. */
export { CATEGORIES, manifeste };
