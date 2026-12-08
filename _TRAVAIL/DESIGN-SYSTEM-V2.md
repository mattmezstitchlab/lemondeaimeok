# AIME® — Living Design System · V2

> **Une source. Plusieurs expressions.**
> Conçu en France. Pensé pour tous. Du chaos à l'harmonie.
> Branche `arena/ed5c9959-lemondeaimeok` @ `835fdfe`. `main` n'est pas touché.
> 8 décembre 2026 — J-17.
> **La planche, mesurée :** 75 451 caractères, 82 blocs, 212 contrôles,
> 42 fiches, 3 anomalies expliquées, 17 familles.

Ce document accompagne la planche, il ne la remplace pas. La planche vit dans
la galerie privée, onglet **Design System**, et compte désormais **dix-sept
familles**.

---

## 0. Ce qui a été fait, et ce qui ne l'a pas été

| Demande | État | Preuve |
|---|---|---|
| Conserver les familles et interactions précédentes | **fait** | 12 familles intactes, 27 contrôles V1 toujours verts |
| 17 familles | **fait** | 13 laboratoire · 14 export · 15 mesure · 16 grammaire · 17 journal |
| Typographie réglable, propagation globale | **fait** | 3 familles, 2 graisses, échelle, interlignage, interlettrage — en direct |
| Barre flottante, 9 réglages en catégories repliables | **fait** | 10 catégories, 10 raccourcis |
| Trois portées, héritage, exceptions, retour | **fait** | cascade vérifiée : `--ds-boutons-rayon`, badge « exception », retour |
| Jour / Nuit / Monochrome | **fait** | trois jeux complets, pas des filtres |
| Interrupteur d'univers flottant | **fait** | 3 positions, bille, étoile |
| Composants préservés | **fait** | pilules, segmentés, curseurs, avatars, barres |
| Accessibilité vivante | **fait** | contraste recalculé à chaque frappe + correction proposée |
| Export réel, testé | **fait** | ZIP de 118 Ko **extrait, installé, typé et bâti** |
| Import de sauvegarde | **fait** | restauration exacte, rejet des fichiers invalides |
| Démonstration commerciale | **fait** | éditoriale, pas administrative |
| Aucun chiffre inventé | **tenu** | les 80 % restent un protocole, pas un résultat |

Ce qui n'a **pas** été fait, et qui est dit dans la planche :

- **Le code source de l'application AIME® complète n'est pas exporté.** Il n'est
  pas accessible depuis un navigateur — il est compilé. Le ZIP contient le
  système complet et sa démonstration, pas les écrans de production.
- **Aucune conformité WCAG globale n'est déclarée.** Les contrastes sont mesurés
  ton par ton.
- **Les 80 % ne sont pas annoncés comme acquis.** Le protocole existe ; la mesure
  demandera trois personnes et un chronomètre.

---

## 1. Typographie

### 1.1 La police de la version précédente — identifiée précisément

Ce n'était pas une police choisie, c'était **une pile système**, et le CSS se
contredisait sur son nom :

| Source | Déclaration | Réalité |
|---|---|---|
| `index.html` | `fonts.googleapis.com/…family=Inter` | Inter est **téléchargée** |
| `index.css:3` | `--font-sans: 'Manrope'` | jamais chargée |
| `index.css:101` | `--font-sans: -apple-system, 'SF Pro Text', 'Inter'` | **l'emporte** |

Donc, en pratique : **SF Pro sur macOS/iOS, Segoe UI sur Windows, Inter en
repli**. Le nom « Manrope » mentait, et son élégance apparente venait en fait
du rendu système d'Apple — la police a été conservée comme choix par défaut
sous le nom **AIME (système)**.

### 1.2 Ce qui se règle

Six familles disponibles (toutes en pile système, **zéro requête réseau**) :
AIME · Humaniste (Inter) · Grotesque · Géométrique · Éditorial (serif) · Technique (mono).

Plus : trois familles assignables (titres, texte, éditorial), deux graisses,
quatre échelles (serrée 1.125 → affirmée 1.333), interlignage 1.2–2,
interlettrage −0.04 → +0.14 em.

**Le corps de base ne bouge pas** : c'est autour de lui que l'échelle se
déploie. Un cran négatif ne descend jamais sous 0.62 rem — un texte technique
reste lisible, quel que soit le réglage.

---

## 2. La source unique

La barre flottante est le centre de contrôle. Dix catégories repliables :

| Catégorie | Ce qu'elle change réellement |
|---|---|
| Univers | Jour, Nuit, Monochrome — jeu complet |
| Typographie | 3 familles, 2 graisses, échelle, interlignage, interlettrage |
| Couleurs et chroma | accent, encre, saturation de l'accent |
| Espacements | 314 intervalles internes |
| Rayons | 4 rayons (bouton, carte, champ, pilule) |
| Bordures | 77 filets |
| Ombres | intensité de la profondeur |
| Densité | hauteur des contrôles |
| Icônes | 20 couples de pictogrammes |
| Animations | 21 durées de transition |

**475 valeurs rendues pilotables**, chacune derrière une variable dont la
valeur par défaut est `1`. La planche s'ouvre donc **exactement comme la V1** ;
le premier réglage la transforme. C'est ce qui permet de dire « tout est
réglable » sans avoir changé une seule apparence sans permission.

---

## 3. Héritage et causalité

Trois portées : **global** → **famille** → **local**. La cascade est une
fonction pure (`resoudre`), testable sans DOM.

Huit réglages seulement sont surréglables : rayon, bordure, espacement,
densité, graisse, taille, accent, ombre. **C'est une limite, pas un oubli** :
un système qui permet tout surcharge tout et ne dit plus rien.

Ce que l'interface montre, pour chaque valeur :

- **la valeur appliquée** ;
- **son origine** — « héritée », « exception de famille », « exception locale » ;
- **la valeur héritée**, quand il y a exception ;
- **le retour à l'héritage**, en un clic — vérifié : la variable disparaît.

Un défaut trouvé en chemin, et corrigé : en portée famille, `resoudre` ne
connaissait pas la famille (il la déduisait de l'objet, absent). La surcharge
était posée mais invisible à la lecture. Elle est maintenant transmise
explicitement.

---

## 4. Jour et Nuit

Trois univers, chacun un **jeu complet** — surfaces, filets, encres, accent :

| | Fond | Surface | Encre | Accent |
|---|---|---|---|---|
| **Nuit** | `#030305` | `#0b0b0e` | `#f3f0e8` | `#3f6df0` |
| **Jour** | `#f7f4ee` | `#fffdf9` | `#15130f` | `#2b4ecb` |
| **Monochrome** | `#08080a` | `#151517` | `#f0efec` | `#e4e3df` |

Le Jour n'est pas une inversion de la Nuit : c'est **du papier chaud**. Les
surfaces montent vers le blanc, les filets sont des plis (`rgba(21,19,15,.13)`),
l'encre est un crayon. Les grands titres y sont resserrés : sur papier, la
graisse pèse davantage.

### Le défaut que le système devait rendre impossible

La première implémentation laissait l'encre **figée en dur**. Passer en Jour
donnait du texte ivoire `#f3f0e8` sur fond ivoire `#f7f4ee` — exactement le
« blanc sur blanc » que le brief interdit. L'accent et l'encre suivent
désormais l'univers, sauf surcharge explicite.

L'interrupteur flottant : trois positions, une bille, un astre. La piste change
de matière selon l'univers (papier, encre, graphite).

---

## 5. Accessibilité vivante

Le vérificateur tourne **à chaque frappe**, pas au clic de validation :

- ratio calculé par la formule WCAG 2.2 sur les valeurs déclarées ;
- **correction proposée** : la même teinte, éclaircie ou assombrie juste assez
  pour atteindre 4.5:1 — la teinte est conservée, jamais remplacée ;
- si aucune variation n'atteint la cible, le système **le dit** (« aucune
  variation n'atteint 4.5:1 sur ce fond ») au lieu d'afficher une correction
  qui échouerait ;
- **six états mesurés** en direct : repos, survol, focus, actif, désactivé,
  sélectionné.

### Une mesure qui a trouvé un vrai défaut

Les états ont d'abord été mesurés à **2.72:1 pour le désactivé** — sous le
seuil de 3:1 des composants. Corrigé dans la source (encre à 46 % au lieu de
34 %), il mesure maintenant **4.16:1**. Le système affiche un avertissement
rouge si un état repasse sous son seuil : il ne valide pas une combinaison
qu'il mesure comme illisible.

---

## 6. Export — le point qui était cassé

Sept livrables, tous produits et **vérifiés en octets** :

| Livrable | Réalité mesurée |
|---|---|
| Archive ZIP | **118 Ko, 24 fichiers** (mesuré après extraction) |
| Design tokens | 4 étages (primitives → sémantiques → composants → thèmes) |
| Variables CSS | 139 lignes, trois univers inclus |
| Configuration typographique | 3 familles choisies, échelle, graisses |
| Palettes | HEX · RGB · HSL · OKLCH + contraste, en CSV |
| Réglages personnalisés | réimportables à l'identique |
| Manifeste | ce que le système est, et ses limites |
| Code source | 12 fichiers `.ts/.tsx`, copiables un par un |

### Le ZIP a été vraiment testé

Pas « le bouton existe ». Ce qui a été exécuté :

```
1. produire le ZIP depuis la planche      → 118 425 octets
2. l'extraire                             → 24 fichiers
3. vérifier chaque import local          → 0 cassé
4. npm install                            → 81 paquets
5. npx tsc --noEmit                       → 0 erreur
6. npx vite build                         → 59 modules, dist/ produit
7. rendre le bundle dans un DOM           → 17 familles, 0 erreur
```

Deux défauts trouvés à cette occasion, et corrigés :

- `Planche.tsx` importait `../../lib/design`, absent de l'archive. Le registre
  est désormais inclus, et les chemins **réécrits à l'export**.
- Les imports `?raw` de `export.ts` gardaient le chemin du dépôt : l'archive
  se serait ouverte sans compiler. Réécrits aussi.

### Ce qui n'est pas dans l'export, écrit noir sur blanc

Le code source de l'application AIME® complète n'y est pas : il a été compilé,
ses écrans et ses médias ne sont pas sérialisables depuis une page. Prétendre
le contraire serait un faux bouton. Ce qui est livré — le système et sa
démonstration — est complet et **s'installe**.

### L'import

Restaure les réglages à l'identique, exceptions comprises (vérifié : univers
Jour + rayon 9px restaurés). Un fichier invalide est **rejeté avec sa raison**
(« l'univers ou les clés numériques manquent »), pas absorbé à moitié.

---

## 7. Démonstration commerciale

La page est éditoriale : une signature en quatre phrases, des familles qui
s'ouvrent, des démonstrations construites — pas des captures.

**Conservé** : players, timelines, cadrans, grilles Bento, portraits,
inspecteurs, comparateurs avant/après, reproduction du défaut de contraste.

**Ajouté** : le laboratoire (six expressions du même objet), l'export (sept
livrables réels), la mesure (calcul de gain local), la grammaire (six règles de
ton avec contre-exemple), le journal (dix décisions avec leur contrepartie).

**Aucune fonctionnalité simulée n'est présentée comme opérationnelle** : les
cinq composants « proposés » restent marqués comme tels, et la famille 15
répète que 80 % est une cible, pas un résultat.

---

## 8. Vérification

| Suite | Résultat |
|---|---|
| Galerie | **47/47** — dont 9 contrôles V2 et 38 de la V1 |
| Mémoire | 14/14 |
| Vivre | 25/25 |
| Préparer | 15/15 |
| CSP | 2/2 |
| **Total** | **103/103**, aucune erreur console |

Les neuf contrôles V2 vérifient des comportements, pas des présences :

1. la barre flottante est posée, la planche reste aux valeurs d'origine ;
2. le panneau ouvre **10 catégories** et **3 portées** ;
3. un réglage change **la variable appliquée** (pas seulement l'affichage) ;
4. l'univers Jour **assombrit son encre** — pas d'ivoire sur ivoire ;
5. réinitialiser ramène Nuit et ses valeurs ;
6. fermer le panneau laisse la planche utilisable ;
7. l'export ZIP produit **une archive réelle** (> 20 Ko) ;
8. les **sept livrables** sont cliquables, aucun bouton mort ;
9. une surcharge de **famille** se pose, se nomme et se défait ;
10. les trois anomalies portent leur cause et leur preuve.

### Isolation, mesurée

Aucune clé `localStorage` n'est écrite par la planche. Le laboratoire vit en
mémoire, et meurt avec l'onglet. Le store et les données réelles ne sont jamais
touchés.

### La dette de la planche, mesurée sur tout `src/`

| | Avant la V2 | Après la V2 | Écart |
|---|---|---|---|
| Formes de couleur | 377 | 412 | **+35** |
| Tailles de texte | 51 | 54 | **+3** |

Les 35 couleurs sont **exactement celles des univers Jour et Monochrome**, qui
n'existaient pas dans le dépôt : `#f7f4ee`, `#fffdf9`, `#15130f`, les filets
chauds `rgba(21,19,15,…)`. Ce ne sont pas des doublons de la palette Nuit —
c'est une seconde palette, avec ses propres mesures. Deux univers complets ne
peuvent pas se peindre avec une seule palette.

Les 3 tailles : `.4em` et `.92em` (unités relatives dans les échelles), `14px`
(un emoji de test). Aucune ne crée un cran de hiérarchie parallèle.

**Ce qui n'a pas été fait** : aucune valeur de la galerie existante n'a changé.
La planche ajoute ses univers, elle ne touche pas ceux du produit.

Ce que la V1 avait réussi, et que la V2 conserve : les 12 familles n'ajoutent
**aucune** couleur ni taille — elles héritent de la rampe réelle.

---

## 9. Ce qui exige un navigateur, et n'a pas été observé

À dire précisément, parce que cela borne les preuves :

- **Le rendu visuel réel** n'a pas été observé dans un navigateur graphique.
  Les tests tournent en jsdom, qui ne calcule pas la mise en page : une couleur
  calculée est vide, une position n'existe pas. Les preuves portent sur la
  structure, les variables appliquées et le comportement.
- **Les transitions et l'interrupteur animé** ne sont pas reproductibles en
  jsdom. La mécanique est vérifiée (attributs, classes, positions), l'animation
  ne l'est pas.
- **Les contrastes** sont calculés sur les valeurs déclarées, pas échantillonnés
  à l'écran. Sur un fond translucide, la valeur réelle dépend du pixel derrière.
- **La préférence `prefers-reduced-motion`** est respectée en CSS (règle
  globale ajoutée), mais Framer Motion n'est pas couvert.

---

## 10. Ce qui reste ouvert

Quatre décisions écrites dans la famille 17, qui attendent un humain :

1. **Quatre rayons, ou garder l'arrondi actuel ?** Changer la silhouette de tous
   les boutons est une décision de direction artistique.
2. **Charger une police, ou rester système ?** 40–120 Ko et une requête tierce,
   contre une identité qui dépend de l'appareil.
3. **Le Jour, thème de plus ou univers principal ?** Une interface se lit dehors,
   en plein soleil : c'est un usage, pas une variante.
4. **Les 51 tailles : d'un coup, ou par écran ?** La planche recommande par
   écran, et le dit.

---

### Fichiers de la V2

| Fichier | Rôle | Lignes |
|---|---|---|
| `src/galerie/design/univers.ts` | trois univers, HEX/RGB/HSL/OKLCH, contraste WCAG, correction | 364 |
| `src/galerie/design/moteur.ts` | trois portées, cascade, historique, validation d'import | 638 |
| `src/galerie/design/Panneau.tsx` | barre flottante, dix catégories, interrupteur d'univers | 767 |
| `src/galerie/design/export.ts` | sept exports, ZIP avec chemins réécrits | 473 |
| `src/galerie/design/Familles4.tsx` | familles 13–15 : laboratoire, export, mesure | 570 |
| `src/galerie/design/Familles5.tsx` | familles 16–17 : grammaire, journal | 329 |
| `src/index.css` | 475 valeurs branchées + CSS du panneau et des univers | 1 833 |
| `preview/parcours/galerie.cjs` | 47 contrôles, dont 10 pour la V2 | 507 |
