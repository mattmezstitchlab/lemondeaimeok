# AIME — Living Design System · la planche

> **Ce document accompagne la planche, il ne la remplace pas.**
> La planche vit dans la galerie privée, onglet **Design System** — pas une
> application à part.
> Branche `arena/ed5c9959-lemondeaimeok` @ `20de678`. `main` n'a pas été touché.
> Date : 8 décembre 2026 — J-17.
> Ce qui est mesuré est marqué **mesuré**. Ce qui est proposé est marqué
> **proposé**. Aucun chiffre n'est avancé sans être repris à une mesure.

---

## 0. Ce qui a été construit — et ce qui ne l'a pas été

| Demande | État | Où |
|---|---|---|
| Un espace « Design System » **dans** la galerie | fait | `src/galerie/Galerie.tsx` — 4ᵉ onglet |
| 12 familles, dans l'ordre demandé | fait | `Planche.tsx` + `Familles1/2/3.tsx` |
| Tokens en 4 couches, exportables | fait — 18 tokens, `exporterRegistre()` | `src/lib/design.ts` |
| Fiche par composant | fait — 42 fiches | `Familles*` → `FicheComposant` |
| Laboratoire vivant, portées isolées | fait — mémoire seule, rien d'écrit | `Controles.tsx` + `PanneauProprietes` |
| Diagnostic en 4 statuts | fait — existant/testé/incomplet/proposé | fiches + `ECARTS` |
| Trois anomalies, cause exacte | fait — cause, preuve fichier:ligne, coût, correction | `ANOMALIES` |
| Mesure du gain de 80 % | **protocole seulement** — aucun chiffre publié | `PROTOCOLE_GAIN` |
| Refonte des 79 fiches | **pas commencée** — hors périmètre | — |
| Moteur multimédia | **pas construit** — propositions marquées | famille 08 |

La planche fait **54 047 caractères**, 60 blocs, 145 contrôles, 320 citations
de code source, 42 fiches.

---

## 1. Les fondamentaux, tels qu'ils sont réellement

Les chiffres ci-dessous sont recomptés sur `src/` **à la date de ce
document**, pas recopiés d'une note antérieure. C'est la deuxième version :
la première annonçait 54 tailles de texte et « #ffffff ×125 », deux chiffres
que la mesure n'a pas confirmés.

| Mesure | Valeur exacte | Méthode |
|---|---|---|
| Fichiers `.ts/.tsx/.css` dans `src/` | 89 | `find` |
| Occurrences de couleur écrites en dur | 1 358 | regex hex + `rgb()/rgba()` |
| Formes de couleur distinctes | 377 | idem, dédoublonné |
| Blanc pur (`#fff`, `#ffffff`) | 169 occurrences, dont 13 `#ffffff` | idem |
| Usages de `var(--fg)` | 56 | `grep` |
| Tailles de texte distinctes | 51 | `font-size` CSS + `fontSize` en ligne |
| Déclarations `font-size` | 70 | CSS |
| Blocs `:root` dans `index.css` | 2 | `grep` |

### 1.1 Les deux `:root` — la cause de plusieurs maux

`index.css:3` déclare `--font-sans: 'Manrope'`. `index.css:101` la redéfinit en
`-apple-system, 'SF Pro Text', 'Inter'`. Le second gagne. Conséquences réelles :

- **Manrope n'est jamais chargée ni appliquée** — un nom de police qui ne
  sert à rien, mais qui fait croire à une identité typographique choisie.
- `index.html` charge **Inter** depuis Google Fonts. Le CSS, lui, ne la
  mentionne qu'en troisième repli. La police réellement affichée dépend donc
  du système d'exploitation du visiteur — pas d'AIME.
- `--font-serif` ne désigne **aucune police à empattements**. Son nom ment
  sur son contenu. La direction artistique « typo généreuse » repose sur un
  token mal nommé.

### 1.2 La hiérarchie typographique

Douze styles utiles, 51 valeurs en circulation. Le rapport est de 4 pour 1 :
pour chaque style, quatre valeurs approximatives. C'est le plus gros gain
mécanique du dépôt — remplacer chaque valeur par le style le plus proche ne
change pas la mise en page, seulement sa cohérence.

### 1.3 Les couleurs

377 formes distinctes pour six thèmes. Les trois plus fréquentes ne sont pas
dans la charte : `#fff` (156), `#fcd34d` (74), `#86efac` (66). Le jaune et le
vert clair des familles de présence sont devenus, en volume, l'identité
chromatique réelle de l'application — bien avant l'accent `#3f6df0`.

Ça n'est pas un jugement esthétique : c'est un constat de fréquence. Une
identité se lit dans ce qui revient, pas dans ce qui est déclaré.

---

## 2. Les trois anomalies — symptôme, cause, preuve

Le détail complet est dans `ANOMALIES` et rendu dans la famille 05, avec une
démonstration construite (pas une capture).

### 2.1 Boutons trop arrondis

**Cause : 999px n'est pas une décision, c'est un héritage.**

`.btn-solid` (`index.css:25`) et `.btn-ghost` (`:28`) portent `border-radius:
999px` dès leur première définition. Ensuite, `rounded-full` apparaît **208
fois** dans les composants, dont une grande partie sur des objets qui ne sont
pas des pilules. Le 999px est devenu la valeur par défaut universelle : il
arrondit tout sans jamais choisir une forme.

Sur un bouton de 40px de haut, 999px et 20px sont identiques à l'œil. Sur un
bouton de 200px de large, le résultat est un ovale dont la silhouette change
avec la longueur du texte.

**Correction proposée, non appliquée** : 4 ou 6px pour les boutons, 999px
réservé aux pastilles de moins de 44px, un seul rayon de carte. Trois valeurs.

### 2.2 Libellés sur deux lignes

**Cause : le bouton n'a aucune hauteur propre, et aucune règle de non-retour.**

La hauteur d'un bouton AIME est la somme de son padding et de son texte. Il
n'existe **aucune** déclaration `white-space: nowrap` sur `.btn-solid` ni
`.btn-ghost`, et aucune hauteur explicite. Dans un conteneur étroit — barre
latérale, colonne de grille, bouton à côté d'un champ — le texte passe à la
ligne et le bouton **grandit** au lieu de tronquer.

Deux paddings différents — `.5rem 1rem` contre `.45rem .9rem` — empêchent en
plus deux boutons voisins de s'aligner, même sur une seule ligne.

**Correction proposée, non appliquée** : hauteur explicite (36px, 44px en
tactile), padding horizontal seul, `white-space: nowrap`. Le libellé se
raccourcit ; le bouton ne se déforme pas.

### 2.3 Texte noir sur fond noir au survol

**Cause : `.chip-on:hover` n'existait pas.**

`.chip` (`index.css:35`) impose `color: var(--fg)`. `.chip-on` (`:209`) pose
`background: var(--fg); color: var(--ink)`. Au survol d'un chip sélectionné,
aucune règle `.chip-on:hover` n'entrait en jeu : c'est `.chip:hover` qui
s'appliquait, et elle ne repose que la bordure. La couleur retombait donc sur
celle de `.chip` — ivoire. **Ivoire sur ivoire : 1.00:1.**

Trois règles de survol plus loin dans le fichier (`:219`) reposent le fond
sans jamais reposer la couleur : le défaut était figé, pas accidentel.

**Correction appliquée, dans le code réel** : `color: var(--ink)` sur
`.chip-on:hover`, `.chip-on:focus-visible` et `.chip-on:active`, plus une
contrepartie `[data-theme=monochrome]`. Règle posée : **chaque état possède
ses deux couleurs, ou il n'existe pas.**

---

## 3. Le diagnostic, en quatre statuts

42 fiches. Répartition réelle :

| Statut | Nombre | Sens |
|---|---|---|
| existant | 8 | présent, documenté, testé |
| incomplet | 29 | présent, mais il manque un état, un cas ou une règle |
| proposé | 5 | **n'existe pas** — montré pour décider, jamais présenté comme opérationnel |

Les 5 proposés : segmented control, interrupteur, panneau de propriétés, forme
d'onde, recadrage. Aucun moteur multimédia n'a été ajouté. Aucune permission
affichée ne remplace une autorisation serveur — la famille 09 le dit
explicitement en tête de bloc.

### 3.1 Les douze écarts

Deux sont traités (le survol du chip, le ✦ de la pilule). Les dix autres sont
documentés avec fichier, mesure et correction, **non appliqués** : ils
attendent une validation famille par famille.

Les cinq plus coûteux, par gravité :

1. **51 tailles de texte pour 12 usages** — mécanique, sans risque visuel.
2. **Deux `:root`** — rend le reste possible ; aucun effet visible.
3. **169 blancs purs contre 13 ivoires** — deux valeurs pour une intention.
4. **Aucun état pressé** sur les boutons (0 règle `:active`).
5. **Aucun état de chargement** générique — un seul existe, réservé à la pilule.

### 3.2 Accessibilité — 10 constats, aucun verdict global

| Verdict | Nombre | Exemples mesurés |
|---|---|---|
| conforme | 1 | texte 18.09:1, secondaire 6.05:1, accent 4.57:1 |
| échec | 5 | bordure de champ 1.31:1 · désactivé ≈2.4:1 · cadran sans alternative textuelle · pas de piège de focus · chip au survol (corrigé) |
| à vérifier | 4 | focus sur cartes · cible tactile 26px · `reduced-motion` en JS · 3 boutons icône sans libellé |

**Aucune conformité globale n'est déclarée.** WCAG 2.2 AA visé, RGAA en
complément — les deux exigent un audit, pas une déclaration.

---

## 4. Les 80 % — le protocole, pas la promesse

Six tâches, trois personnes, deux passages, médiane. Une tâche ne compte que
si la qualité est équivalente : un gain obtenu en dégradant ne compte pas.

`gain = 1 − (temps avec système / temps sans système)`

Les six tâches sont écrites dans `PROTOCOLE_GAIN` : bouton conforme,
formulaire de 6 champs, état vide, page à sections, thème monochrome,
accessibilité clavier. Chacune nomme ce qui est chronométré et le critère de
qualité.

**Aucun chiffre n'est publié avant la mesure.** Cette planche ne prétend rien :
elle prépare la mesure. C'est la seule façon honnête de parler de 80 %.

---

## 5. L'ordre recommandé d'harmonisation

Huit étapes, chacune validable seule. Les trois premières sont les seules à
fort rendement et faible risque :

1. **Boutons** — contrastes et hauteurs. Corrige le défaut observé, aligne les
   lignes. Une journée.
2. **Typographie** — 51 tailles vers 12 styles. Le plus gros gain, mécanique,
   vérifiable.
3. **Tokens** — fusionner les deux `:root`. Aucun effet visible, tout l'effet
   caché.
4. Champs — bordure à 3:1, un seul rayon.
5. Couleurs en dur — 169 blancs vers `var(--fg)`.
6. États manquants — pressé, chargement.
7. Rayons — trois valeurs au total.
8. Contraste des composants — cibles tactiles 24px mini.

---

## 6. Vérification — ce qui a été testé, et comment

| Suite | Résultat | Portée |
|---|---|---|
| Galerie (jsdom) | **38/38** | 11 contrôles Design System |
| Historiques 1 — mémoire | 14/14 | inchangés |
| Historiques 2 — vivre | 25/25 | inchangés |
| Historiques 3 — préparer | 15/15 | inchangés |
| Historiques 4 — CSP | 2/2 | inchangés |
| **Total** | **94/94** | erreurs console : aucune |

Les 11 contrôles Design System vérifient des **comportements**, pas des
présences :

- l'onglet existe dans la galerie, la planche ouvre ses douze familles ;
- le curseur porte sa valeur dans `<output>` (`aria-valuetext` « 62 % ») et la
  met à jour ;
- le panneau de propriétés agit sur l'objet réel (`border-radius` 26px → 4px) ;
- la recherche filtre et sait revenir sans laisser d'écran muet ;
- le défaut de contraste est reproduit puis corrigé ;
- le vérificateur retrouve 1.00:1 puis passe à conforme ;
- **les trois anomalies portent leur cause et leur preuve** ;
- la planche n'écrit aucun réglage ; la galerie reste utilisable après elle.

### 6.1 Isolation, mesurée

Test séparé, après avoir déplié les douze familles, bougé quatre curseurs et
cliqué ~140 contrôles :

```
settings du store inchangés : true
données du store inchangées : true
clés localStorage nouvelles : aucune
clés localStorage modifiées : aucune
clés existantes              : horsloge:anon, horsloge:v1
```

La planche ne touche ni au store, ni au stockage. Le laboratoire vit en
mémoire, et meurt avec l'onglet.

### 6.2 La dette que la planche s'était créée

Première version : la planche avait sa propre palette (14 formes nouvelles) et
14 tailles de texte en dur. Une planche qui dénonce les doublons en créait.

Corrigé et mesuré sur tout `src/` :

| | Avant la planche | Après |
|---|---|---|
| Formes de couleur | 377 | **377** |
| Tailles de texte | 51 | **51** |

Zéro ajout. Les tokens de la planche héritent de la rampe réelle (`--bg`,
`--fg`, `--dim`, `--faint`, `--glow`, `--coral`) ; les surfaces se dérivent
par `color-mix`. Sept pas typographiques remplacent 114 tailles en dur. Aucun
`var()` ne pointe vers un token absent ; aucun token `--ds-` n'est orphelin.

---

## 7. Ce qui exige un navigateur, et que je n'ai pas pu faire

À dire précisément, parce que ça limite la portée des preuves :

- **Les captures d'écran et le rendu visuel réel** n'ont pas été observés dans
  un navigateur graphique. Les tests tournent en jsdom, qui ne calcule pas la
  mise en page : une couleur calculée est vide, une position n'existe pas.
  Les vérifications portent donc sur la **structure et le comportement**, pas
  sur l'apparence.
- **Les contrastes mesurés** (18.09:1, 6.05:1, 1.31:1, 1.00:1) sont calculés
  par la formule WCAG sur les valeurs déclarées, pas échantillonnés à l'écran.
  Sur un fond translucide, la valeur réelle dépend du pixel derrière — ces cas
  sont marqués « à vérifier », pas « conformes ».
- **Le survol réel** n'est pas reproductible en jsdom : la démonstration du
  défaut est vérifiée par la présence des règles CSS, pas par un hover simulé.
  Un test Playwright le confirmerait — Playwright n'est pas disponible ici.
- **La préférence `prefers-reduced-motion`** est respectée en CSS, mais
  Framer Motion n'est pas couvert. Non testable sans navigateur.

---

## 8. Ce que la planche ne fait pas

- Elle ne refait pas les **79 fiches** de l'inventaire. Elle les référence.
- Elle ne crée **aucune** application indépendante : c'est un onglet.
- Elle ne modifie ni Cloudflare, ni Supabase, ni le DNS, ni les secrets.
- Elle ne fusionne rien dans `main`, elle ne publie rien.
- Elle n'applique **aucune** harmonisation globale. Deux corrections de défaut
  réel, le reste attend une validation.
- Elle ne déclare aucune conformité WCAG globale.
- Elle n'affiche aucun chiffre de gain avant mesure.

---

## 9. Par où continuer

1. **Valider la famille 05** — c'est la priorité du brief, et les trois
   anomalies y sont expliquées avec leur cause. Un avis suffit à décider si les
   corrections proposées (rayons, hauteurs, `nowrap`) s'appliquent.
2. **Famille par famille**, dans l'ordre 05 → 03 → 02 → 06 → 11.
3. **La mesure du gain** : six tâches, trois personnes. C'est le seul moyen de
   savoir si les 80 % sont vrais. Le protocole est prêt ; il manque des
   personnes et un chronomètre.
4. **La fusion des deux `:root`** — petit, sans effet visuel, débloque le reste.

---

### Fichiers

| Fichier | Rôle |
|---|---|
| `src/lib/design.ts` | registre pur : primitives, tokens, typographie, 42 fiches, 12 écarts, 3 anomalies, a11y, métiers, protocole |
| `src/galerie/design/Planche.tsx` | assembleur : entête, recherche, sommaire, 12 familles repliables, export |
| `src/galerie/design/Familles1.tsx` | familles 01–04 |
| `src/galerie/design/Familles2.tsx` | familles 05–08, dont les trois anomalies |
| `src/galerie/design/Familles3.tsx` | familles 09–12 |
| `src/galerie/design/Controles.tsx` | curseur, segmenté, interrupteur, champ, dépliant |
| `src/galerie/Galerie.tsx` | 4ᵉ onglet |
| `src/index.css` | 709 lignes `ds-*`, toutes confinées sous `.ds-` |
| `preview/parcours/galerie.cjs` | 38 contrôles |
