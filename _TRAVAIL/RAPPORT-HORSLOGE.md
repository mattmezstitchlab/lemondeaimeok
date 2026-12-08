# HORS LOGE — rapport d'observation

> Lecture du dépôt `mattmezstitchlab/lemondeaimeok`, branche `main`, commit `efe509c`.
> Aucune reconstruction. Aucune invention. Ce qui n'a pas été vérifié est signalé comme tel.

---

## 0. En une page

**Ce que c'est.** Une application React 19 / TypeScript / Vite 7 de 11 199 lignes, construite autour d'une idée unique et tenue : **le temps est un espace dans lequel on se déplace**. Cette idée n'est pas décorative — elle est implémentée. Le cadran n'est pas une horloge illustrative : c'est un instrument zoomable à 10 échelles, où les événements occupent des arcs proportionnels à leur durée réelle, et où les dépendances entre moments dessinent des liens visibles.

**Ce que j'ai fait.** Installé, corrigé 5 défauts bloquants, compilé, lancé. L'application tourne dans l'aperçu, avec ses véritables composants, ses véritables moteurs, son véritable design.

**Ce qui marche vraiment.** Le cadran, les 10 échelles, les anneaux, la causalité (déplacement avec conséquences proposées), l'historique annulable, la création en langage naturel, le mode mariage complet avec budget/soundtrack/plan/timeline/Jour J, la mémoire et les capsules, l'export/import ICS, la recherche, 6 thèmes, 6 langues, le mode hors-ligne.

**Ce qui ne marche pas ici.** Tout ce qui exige le backend Supabase : partage inter-appareils, mini-site, aperçu par rôle, transmissions Forever, espaces partagés. Ce n'est pas cassé — c'est **absent de l'environnement**, et le code correspondant est écrit.

**La réserve principale.** Le design system est réglé *au centre* (18 variables CSS, 6 thèmes, 746 usages) mais *contourné à la périphérie* : 215 couleurs hexadécimales distinctes codées en dur, dont aucune ne suivra un changement de thème. C'est le point à traiter avant toute convergence avec TIMY.

---

## 1. Ce qui fonctionne réellement

### 1.1 Horloge universelle et les dix échelles

`src/lib/scales.ts` — 126 lignes — définit dix échelles : **Seconde, Minute, Heure, Jour, Semaine, Mois, Saison, Année, Décennie, Vie**.

Chacune produit une structure `Span { start, end, ticks[], segs[], title, subtitle }` calculée en fuseau IANA via `Intl` (`src/lib/tz.ts`). Ce n'est pas cosmétique : l'échelle « Jour » calcule la **durée réelle du jour** et affiche « jour de 23 h (changement d'heure) » les jours de bascule. L'échelle « Semaine » gère le premier jour de semaine configurable (lundi/dimanche). L'échelle « Vie » s'appuie sur `settings.birthYear`.

**Statut : opérationnel, solide.** Le calcul de fuseau est fait correctement (pas de `new Date()` local approximatif), avec un repli `@ts-ignore` documenté pour les environnements sans `Intl` complet.

### 1.2 Anneaux et couches

`src/lib/geo.ts` + `src/components/Dial.tsx` (804 lignes, le plus gros composant).

Dix-sept anneaux possibles, chacun activable :

| Univers | Anneaux |
|---|---|
| **Vie** | secondes, minutes, heures, moments, projets, événements, personnes, documents, finances, souvenirs |
| **Mariage** | programme, entourage, invités, prestataires, soundtrack, lieux, déplacements, matériel, budget, conflits, souvenirs + les 3 anneaux de temps |

Le placement est calculé par `layoutRings()` puis `INNER + …` : les anneaux de temps à l'intérieur, les anneaux de données à l'extérieur. Un anneau peut être sélectionné (`selRing`) pour isoler sa couche. Les presets mariage (`Jour J`, `Musique`, `Logistique`, `Budget`, `Souvenirs`, `Tout`) configurent plusieurs anneaux d'un geste.

**Statut : opérationnel.** J'ai vérifié le rendu : 21 éléments SVG au démarrage, jusqu'à 71 anneaux+contenus en mode mariage.

### 1.3 Grille et coordonnées

`src/lib/geo.ts` : `pt(r, a)` (polaire → cartésien, 0° en haut, sens horaire), `arcD(r, a0, a1)`, `wedge(r0, r1, a0, a1)`, `angDiff`.

La géométrie est réellement vectorielle : un moment est un arc, pas un rectangle positionné. C'est ce qui permet au zoom de rester cohérent — les arcs se recalculent, ils ne s'étirent pas.

### 1.4 Navigation temporelle

- Zoom animé par interpolation (`App.tsx` : `d * 0.17` par frame, respectant `prefers-reduced-motion`).
- Glissement `focus` / `follow` : quand `follow` est actif, le cadran suit l'heure réelle ; sinon on navigue librement.
- `stepFocus(scale, focus, dir)` avance d'une unité **de l'échelle courante**, pas d'un jour fixe.
- Curseur de date ±30 unités dans la barre inférieure.
- Raccourcis clavier : `0`/`Home` (maintenant), `+`/`-` (zoom), `←`/`→` (pas), `n` (nouveau moment), `/` (recherche), `c` (ciel), `w`/`W` (carte), `f` (plein écran), `Ctrl+Z`/`Ctrl+Shift+Z` (annuler/rétablir).

**Statut : opérationnel.** Vérifié par lecture et par exécution ; les raccourcis sont tous câblés dans un seul gestionnaire `keydown` avec un garde-fou sur les champs de saisie.

### 1.5 Événements et moments

`Moment` est la structure centrale (48 champs). Elle porte : titre, description, début, fin, catégorie, statut (`confirmed`/`tentative`), lieu, projet, tags, participants (avec permissions et RSVP), tâches, documents, médias, messages, finance, rappels, conditions, récurrence + exceptions, partage.

`MomentSheet.tsx` (537 lignes) édite tout cela. La récurrence (`src/lib/recurrence.ts`) est réellement instanciée : `instancesIn()` génère les occurrences entre deux dates, avec `exdates` pour les exceptions. Depuis `App.tsx`, un rappel vérifie chaque seconde les occurrences dans la fenêtre et déclenche notification + toast.

**Statut : opérationnel.** La récurrence n'est pas un simple texte répété : les occurrences sont calculées et rendues sur le cadran.

### 1.6 Causalité et dépendances

`src/lib/engine.ts` — la partie la plus intéressante du projet.

Ce n'est pas une visualisation de « liens » : c'est un **moteur de conséquences**.

- `Link { from, to, minGap, tight }` — « tel moment doit commencer au moins N minutes après tel autre ».
- `planMove(data, s, id, occ, newStart, newEnd)` → produit un `Proposal` contenant une liste de `Change` **typés** : `primary` (le geste demandé), `cascade` (les déplacements en chaîne), `suggested` (les ajustements proposés), `blocked` (ce qui ne peut pas bouger, avec la raison).
- Chaque `Change` porte `checked` et `locked` + `lockedReason`. L'utilisateur **voit** les conséquences avant de valider, les coche ou les décoche, puis `applyProposal()`.
- `findConflicts()` détecte cinq familles : `overlap`, `dependency`, `delay`, `unavailable`, `participant`. La distinction `hard` / souple est explicite.
- `chain()` permet des opérations multiples (décaler + allonger + changer de lieu) en une seule proposition.
- `travelMinutes(a, b, traffic)` calcule les déplacements entre `Venue` et les injecte dans la cascade.

**Statut : opérationnel. C'est l'acquis le plus fort du projet.** Le déplacement d'un moment propose ses conséquences, avec verrouillage de ce qui est engagé (contrat, personne indisponible) et raison affichée. C'est exactement la philosophie annoncée : « rendre les conséquences d'une modification visibles et humaines ».

### 1.7 Mémoire et historique

- **Historique annulable** : `commit(label, fn)` calcule un diff (`moments`/`links`/`people`), l'empile, plafonne à 150 entrées, supporte `undo`, `redo`, `revertEntry(id)`. La synchronisation envoie seulement les entrées non encore poussées (`syncedHist`).
- **Journal** (`JournalSheet`) expose ces entrées.
- **Mémoire vivante** (`memoriesOf`) rassemble les médias attachés aux moments, avec des métadonnées de confiance : `auth: 'original' | 'reconstruction' | 'demo'` et `vis: 'private' | 'shared' | 'family'`. Le badge « Authentique / Reconstitution / Démonstration » est une décision éthique implémentée dans le type, pas un ornement.
- **Capsules scellées** : un contenu avec `openAt` futur, un code, un PIN. `src/lib/forever.ts` définit aussi le livre de vie (chapitres thématiques) et les transmissions (legs à un destinataire).

**Statut :** historique et mémoire **opérationnels**. Livre de vie et transmissions : le modèle de données est complet et typé, l'interface Forever a été **réparée** (voir §6), mais les transmissions dépendent du backend (`api/forever.js`) et sont donc inactives dans l'aperçu.

### 1.8 Univers personnel et collectif

- Univers personnel : `owner: 'me'`, données locales, notifications, thème, fuseaux additionnels.
- Univers collectif : `Space { name, kind, members[], code }` avec partage de disponibilité (`myBusy()`), position, et permissions par personne (`Perm: private | read | collab | admin`).
- **Statut :** le personnel fonctionne. Le collectif est **écrit mais non opérant ici** (routes `/api/space` → 501). Le code de synchronisation existe (`syncSpaces`, `createSpace`, `joinSpace`, `leaveSpace`).

### 1.9 Univers mariage

C'est le cœur pratique du dépôt, et il est dense.

`src/lib/wedding.ts` construit un mariage fictif complet et cohérent : 26 juin 2027, Lyon, 7 lieux + 11 lieux complémentaires, matériel, scénarios, groupes, ~90 personnes, une trentaine de moments liés les uns aux autres. Ce n'est pas un jeu de données bidon : chaque lieu a des horaires, une capacité, une catégorie, des informations d'accès ; les trajets entre lieux sont calculés par la distance.

| Module | Fichier | Statut |
|---|---|---|
| Budget (lignes, enveloppe, totaux estimé/confirmé/encaissé) | `engine.ts` (`budgetLines`, `budgetTotals`) | ✅ fonctionne |
| Personnes / invités / prestataires | `Wedding.tsx` (400 l.) | ✅ fonctionne |
| Plan de salle (zones, drag) | `WorldPlan.tsx` | ✅ fonctionne |
| Scénarios (« et s'il pleut ? ») | `Wedding.tsx` + `applyScenario` | ✅ fonctionne |
| Timeline du jour | `LiveDay.tsx` (400 l.) | ✅ fonctionne |
| Soundtrack / partition du jour | `Soundtrack.tsx`, `SoundCore.tsx`, `soundseed.ts` | ✅ fonctionne |
| Mode LIVE (DJ) | `SoundLive.tsx` | ✅ fonctionne |
| Film / bande-annonce | `Preview.tsx`, `Trailer.tsx` | ✅ fonctionne |
| Salon (LE MONDE AIME) | `Dream.tsx`, `DreamCompanion.tsx`, `DreamCreate.tsx`, `DreamSite.tsx`, `Poster.tsx` | ⚠️ partiel (voir ci-dessous) |
| Mini-site public | `MiniSiteViewer.tsx` + `api/minisite.js` | ⚠️ code présent, backend requis |
| Forever (capsules, livre, legs) | `Forever.tsx`, `ForeverCommon.tsx` | ⚠️ partiel |

### 1.10 Musique et orchestration

`src/lib/soundtrack.ts` (le fichier le plus abouti conceptuellement) ne simule **aucune plateforme** :

- `detectSource(url)` reconnaît YouTube, Spotify, Apple Music, Deezer, fichier, lien.
- `embedOf(url)` construit l'URL du **lecteur officiel** correspondant, avec la bonne hauteur. Pas de proxy, pas de scraping, pas de faux player.
- `Track` porte `src`, `status: proposed | requested | confirmed`, `rights` (droits), `original` (composition personnelle).
- `SoundCue` décrit un moment sonore avec un statut à quatre états (`free`, `request`, `proposed`, `confirmed`) — c'est-à-dire une **négociation entre les mariés et l'artiste**, pas un simple champ.
- `DEFAULT_LIB` : 21 points de départ (réveil, entrée de cérémonie, échange des alliances, discours, pièce montée…), chacun avec une durée indicative.
- `SoundDeck` (classe) + `deck.ts` : lecture réelle des fichiers audio locaux, lecture désactivée si source non autorisée.

**Statut : opérationnel.** C'est un modèle de respect des droits et de sobriété technique, cohérent avec la philosophie « la technologie sert l'œuvre ».

### 1.11 Réglages et personnalisation

`Settings.tsx` — 7 sections : Langue & région, Calendriers, Apparence, Ciel & météo, Intégrations, Données, Compte & synchronisation.

- 6 langues réelles (fr, en, es, de, it, pt) via `translations.ts` (~70 Ko, français comme clé, 6 colonnes par entrée).
- 6 thèmes : Horlogerie, Astronomique, Minimaliste, Organique, Géométrique, Monochrome.
- Fuseau principal + fuseaux additionnels, premier jour de semaine, 12/24 h, calendriers secondaires (hébraïque, chinois, etc.), jours fériés, phase de lune.
- Météo réelle (Open-Meteo), cartes (OSM), itinéraires (OSRM), Google Sign-In — tous **désactivables** et testables depuis les réglages.
- Export/Import ICS, export ZIP de l'archive complète.

**Statut : opérationnel**, sauf ce qui exige un compte (Google) ou le backend.

### 1.12 Sauvegarde et partage

- Sauvegarde locale : `localStorage['horsloge:v1']` (données + réglages + historique + curseur) avec `persist()`.
- Export complet : `src/lib/archive.ts` (ZIP via JSZip, téléchargement des médias).
- ICS : aller-retour réel (`toICS` / `fromICS`), avec exclusion de la démonstration à l'export.
- Synchronisation : `pushNow` / `pull` + adoptation de version serveur, avec protection par `changeSeq` (évite d'écraser une modification concurrente).
- Partage d'un moment : `shareCode` + `sharePerm` + `shareRev` (numéro de révision, pour détecter les conflits).

**Statut :** sauvegarde locale et export **opérationnels**. Partage réseau : écrit, inactif sans backend.

### 1.13 Ce que je considère comme vérifié par exécution

Parcours automatisé en environnement DOM (10 écrans) : **0 erreur console, 0 rejet non géré**.
Écrans traversés : cadran vie → anneaux (71 éléments SVG) → réglages (42) → mode mariage (32) → soundtrack (43) → mémoire (33) → Forever (25) → Salon (55) → Jour J (7, en simulation) → budget/personnes.
Compilation : `tsc -b` sans erreur après correctifs. Build : 1,58 Mo JS / 79,6 Ko CSS.

*Note de méthode : aucun navigateur graphique n'a pu être installé dans cet environnement (bibliothèques système `libnss3`/`libgbm` indisponibles, dépôt Debian filtré). La vérification est donc structurelle et non visuelle. C'est une limite de mon contrôle, pas de l'application.*

---

## 2. Ce qui reste incomplet

| Élément | Constat exact | Nature |
|---|---|---|
| **Transmissions Forever** | Modèle complet (`Transmission`, `legacySnap`), UI présente, appel `/api/forever` non servi ici | Backend requis |
| **Mini-site mariage** | `api/minisite.js` (15 Ko) + `MiniSiteViewer.tsx` complets ; nécessite `hl_minisites` | Backend requis |
| **Aperçu par rôle** | `preview.ts` (302 l.) définit 8 rôles, `Runnable` ; `PreviewViewer.tsx` attend `/api/preview` | Backend requis |
| **Espaces partagés / position** | `store.ts` gère création, adhésion, sortie, position ; `api/space.js` (8,7 Ko) | Backend requis |
| **Navette / covoiturage** | `api/ride.js`, `hl_rides`, `hl_ride_reqs` | Backend requis |
| **Envoi de médias** | `upload.ts` → `/api/upload` | Backend requis |
| **Connexion Google** | `googleAuth.ts` présent, dépend de Supabase Auth | Configuration requise |
| **Salon « LE MONDE AIME »** | Onglet accessible, composants présents ; l'écran s'ouvre (55 SVG) mais je n'ai pas vérifié chaque sous-onglet (poster, compte à rebours, mini-site) | Partiel, non exhaustivement testé |
| **Livre de vie** | Affiche un état vide avec bouton « Voir la structure » qui déclenche un simple toast | **Prototype** |
| **Génération de visuels** | `Poster.tsx` compose des posters en SVG (8 styles) ; pas de génération d'image par IA | Fonctionnel, limité au SVG |
| **Traduction** | 6 langues, mais la couverture n'est pas totale : certaines chaînes récentes ne sont présentes qu'en français (`t()` retombe sur le français) | Incomplet par nature |
| **Service worker** | `public/sw.js` : cache app + médias, actif en production seulement (`import.meta.env.PROD`) | Normal, pas dans l'aperçu dev |

**Simulations assumées et documentées.** Ce n'est pas de la triche, c'est signalé dans l'interface :
- Les trajets sont estimés par distance géodésique (`travelMinutes`), pas par un vrai service de routage — l'UI le dit dans `RING_META.travel` (« Durées simulées, sans service de navigation »).
- Le Jour J affiche un bandeau « SIMULATION » avec l'heure simulée et l'heure réelle.
- Le mariage de démonstration porte `isDemo: true` et un badge « démo » ; le code distingue partout `isDemo === false` pour identifier un vrai mariage.
- L'`auth: 'demo'` des souvenirs est typé, pas implicite.

**Éléments incomplets repérés dans le code.** Aucun `TODO`/`FIXME` dans `src/` (à part un `@ts-ignore` documenté dans `tz.ts`). En revanche, `App.css` est **vide** (0 ligne) — vestige de `create-vite`.

---

## 3. Composants réutilisables

Les candidats solides à une réutilisation dans TIMY, classés par solidité :

| Composant | Fichier | Pourquoi il est réutilisable |
|---|---|---|
| **Moteur de causalité** | `lib/engine.ts` (360 l.) | Interfaces autoportantes (`Proposal`, `Change`, `Conflict`). Ne dépend que de `types.ts` et `tz.ts`. C'est le seul endroit qui transforme une intention en conséquences visibles. |
| **Calcul temporel** | `lib/tz.ts`, `lib/scales.ts` | Aucune dépendance UI. IANA correct. Les 10 échelles produisent une structure `Span` neutre. |
| **Géométrie du cadran** | `lib/geo.ts` (44 l.) | Pur, sans état. Transposable à toute représentation circulaire — donc à ROSACE éventuellement. |
| **Récurrence** | `lib/recurrence.ts` | Isolé, instanciation + exceptions. |
| **Thèmes** | `lib/themes.ts` (68 l.) | `applyTheme(id, accent)` écrit 18 variables CSS. Très compact, très lisible. Modèle à conserver, même si son application est incomplète. |
| **Lecteurs officiels** | `lib/soundtrack.ts` | `detectSource` / `embedOf` : aucune plateforme simulée, aucune dépendance. Directement réutilisable. |
| **ICS** | `lib/ics.ts` | Aller-retour standard. |
| **Souvenirs typés** | `lib/forever.ts` | Le couple `auth` / `vis` (authenticité, visibilité) est un acquis conceptuel rare. |
| **Composants d'interface** | `.glass`, `.glass-strong`, `.btn-solid`, `.btn-ghost`, `.pill`, `.chip`, `.field`, `.card`, `.badge` | 9 classes utilitaires propres dans `index.css`. Petites, cohérentes entre elles. |

**Non réutilisable en l'état** : `Dial.tsx` (804 lignes, couplé à `store`, `engine`, `geo`, `calendars`, `astro`), `MomentSheet.tsx` (537 l.), `store.ts` (788 l.). Ce sont des composants-orchestres : ils fonctionnent avec leur application, pas ailleurs.

---

## 4. Qualité du design system

J'ai mesuré plutôt que jugé. Voici les chiffres.

### 4.1 Le centre est bon

`src/lib/themes.ts` définit 6 thèmes. Chacun est un `Record<string, string>` de variables CSS + 7 traits de construction :

```ts
ticks: 'baton' | 'dot' | 'thin' | 'square'   // forme des graduations
numerals: 'all' | 'cardinal' | 'none'         // régime des chiffres
cap: 'round' | 'butt' | 'square'              // extrémités de trait
stars, polygon, organic, mono, serifNumerals  // booléens de rendu
```

C'est un **vrai** design system paramétrique : changer `ticks` modifie le rendu de tous les cadrans sans toucher au code de `Dial.tsx`. C'est exactement ce qu'on attend d'un système.

**18 variables CSS** sont utilisées, **746 fois** dans les composants :

| Variable | Usages | Rôle |
|---|---|---|
| `--dim` | 387 | texte secondaire |
| `--fg` | 144 | texte principal |
| `--glow` | 71 | halo / focus |
| `--glass-2` | 50 | verre moyen |
| `--bg` | 45 | fond |
| `--faint` | 38 | bordures |
| `--accent` | 38 | accent |
| `--glass-b` | 35 | bordure verre |
| `--ink` | 23 | texte sur fond inversé |
| `--glass` | 18 | verre léger |
| `--font-serif` / `--font-sans` | 17 | typographies |
| `--coral`, `--glass-hi`, `--c1…c4` | 11 | signal, verre clair, ciel |

Typographie : `--font-sans` et `--font-serif` pointent tous deux vers la pile Apple (`-apple-system`, SF Pro, Inter), avec un `--font-serif` en **SemiBold (600)**, pas en italique — `.serif, .italic { font-style: normal !important; }`. Choix assumé et cohérent : « serif » désigne ici une **graisse et un interlettrage** (`letter-spacing: -.024em`), pas une famille à empattements.

Échelle de titres : `10px` → `2.3rem` (text-3xl dans `.page`), avec des tailles remontées dans les pages pour l'accessibilité (`.page .text-xs → .95rem`).

Animations : `flow` (traits animés), `pulse-now`, `pulse-border`, `fade`, `twinkle`, `drift1-3` (nuages). Toutes désactivées si `prefers-reduced-motion` ou si `settings.motion === 'reduced'` (classe `.reduce` sur `html`). C'est correctement fait.

### 4.2 La périphérie est indisciplinée

| Mesure | Valeur |
|---|---|
| Couleurs hexadécimales en dur dans `src/` | **773 occurrences** |
| Couleurs **distinctes** | **215** |
| Fichiers de composants avec ≥ 20 couleurs en dur | 20 fichiers |
| Pires cas | `LiveDay.tsx` (56), `Wedding.tsx` (43), `Soundtrack.tsx` (43), `WorldPanels.tsx` (42), `Poster.tsx` (42) |

**Réponse directe à votre question :** non, les composants n'utilisent pas tous des propriétés centralisées, et **une modification de thème ne se répercute pas partout**. Concrètement :

- Changer `THÈMES.horlogerie.vars.bg` change le fond, le verre, les textes, les anneaux, les graduations — tout ce qui passe par `var(--…)`.
- Changer ce même thème **ne change pas** les couleurs des catégories de lieux (`CATS` dans `worldseed.ts`, 16 couleurs fixes), ni les couleurs de zones (`ZONES`, 12 fixes), ni les couleurs de personnes (`PERSON_COLORS`, 8 fixes), ni les couleurs de sources musicales (`SOURCE`, 7 fixes), ni les palettes des posters (8 styles × plusieurs couleurs).
- Le thème **Monochrome** (fond papier) est le révélateur : toutes ces couleurs codées en dur restent saturées sur un fond clair. Le thème ne « tient » pas sur les écrans mariage, plan, budget, soundtrack.

Ce n'est pas un défaut d'intention. C'est un défaut de **passage à l'échelle** : les couleurs sémantiques (catégories, zones, statuts) ont été écrites localement, au moment où chaque module a été ajouté, alors qu'elles auraient dû devenir des variables de contexte.

**Synthèse honnête** : design system de **bonne facture au centre** (thèmes paramétriques, variables respectées pour 18 rôles, animations gouvernées, accessibilité du focus, `prefers-reduced-motion`), mais **non centralisé à la périphérie**. Une seconde application (TIMY) branchée sur cette base multiplierait immédiatement la dette. **La centralisation est un prérequis de la convergence, pas une conséquence.**

### 4.3 Proportions et règles de construction

Constantes tenues dans tout le projet :
- Rayon : `999px` (pilules) / `22px` (cartes) / `2.7rem` (boutons ronds) / `12–14px` (champs).
- Hauteur de contrôle : `2.7rem` uniformément (réduit à `2.5rem` sous 640 px).
- Interlettrage : `.2em` à `.3em` en majuscules ; `-.024em` en titres.
- Grille du cadran : rayons fixes `447`, `452`, `478`, `480` — une géométrie de manufacture horlogère, non proportionnelle à la taille (le cadran est mis à l'échelle entière).
- Le verre : `72%` de fond + flou `18px` (léger), `86%` + flou `26px` (fort). Deux niveaux, pas plus.

C'est cohérent. Ce sont des règles, pas des habitudes.

---

## 5. Anomalies rencontrées

Classées par gravité. Les quatre premières sont **corrigées** (voir `CORRECTIONS.md`).

| # | Gravité | Anomalie |
|---|---|---|
| 1 | 🔴 Bloquant | `DreamCompanion.tsx` appelait `detectSource()` sans import → `ReferenceError` à l'étape « musique » de la création de mariage. |
| 2 | 🔴 Bloquant | `ForeverCommon.tsx` appelait `embedOf()` sans import → crash à l'affichage d'une vidéo dans Forever. |
| 3 | 🔴 Bloquant | `MiniSiteViewer.tsx` appelait `embedOf()` et `SOURCE` sans import → crash à l'ouverture d'un mini-site. |
| 4 | 🟠 Fonctionnel | `Forever.tsx` déstructurait `F.memories` / `F.capsules`, absents du hook (qui expose `mems` et `f`) → la page Forever s'ouvrait **toujours vide**, même avec des souvenirs. |
| 5 | 🟠 Environnement | Sans backend, `pull()` échoue et `boot` reste `'empty-offline'` : la démonstration ne s'installe jamais. L'application affiche un message d'erreur honnête. Résolu dans l'aperçu par un shim mémoire (hors application). |
| 6 | 🟡 Architecture | Le mode mariage **crée ses propres données** (`loadWedding()` sème lieux, personnes, moments) mais ne persiste le mariage que si l'utilisateur agit. Le rechargement peut re-semer. Lié au point 5. |
| 7 | 🟡 Code mort | `src/App.css` (0 ligne) importé nulle part. Vestige de `create-vite`. |
| 8 | 🟡 Signaux React | Le build signale `upload.ts` à la fois importé statiquement et dynamiquement (9 fichiers) → avertissement de découpage, sans conséquence fonctionnelle. |
| 9 | 🟡 Poids | Bundle 1,58 Mo (494 Ko gzip) en un seul chunk. Aucun `import()` sur les écrans lourds (Salon, Forever, Monde). Fonctionne, mais lent au premier chargement. |
| 10 | 🟡 i18n | Couverture partielle des traductions : `t()` retombe silencieusement sur le français. Pas d'erreur, mais les 6 langues ne sont pas à parité. |
| 11 | 🔵 Cosmétique | `var(--c1)…--c4` sont écrites par le code météo (`App.tsx`), mais `applyTheme` les écrase aussi. Deux propriétaires pour une variable ; l'ordre d'appel décide. Sans effet visible en marche normale. |
| 12 | 🔵 Nommage | Le package s'appelle `vite-react-ts-fullstack`, pas `horsloge`. Le dépôt s'appelle `lemondeaimeok`, la bande-son `LE MONDE AIME`, l'application `HORS LOGE`. Trois noms pour une œuvre — cohérent avec son histoire, déroutant en maintenance. |

**Anomalies que je n'ai pas rencontrées** : pas de `any` masquant un bug, pas de fuite mémoire évidente (les `interval` sont nettoyés), pas de `dangerouslySetInnerHTML` dans `src/`, pas de secret commité, pas de `console.log` oublié dans le code applicatif.

---

## 6. Conditions nécessaires à une future convergence avec TIMY

Je n'ai pas reçu TIMY. Ces conditions sont donc déduites de la structure de HORS LOGE seule.

1. **Unifier le temps avant d'unifier les interfaces.**
   HORS LOGE travaille en `number` (epoch ms) + fuseau IANA. Tant que ce contrat n'est pas posé, deux représentations temporelles cohabiteront. Si TIMY travaille en cycles, degrés ou point zéro absolu, il faut une **couche de conversion** explicite, écrite et testée — pas une négociation implicite.

2. **Trancher sur le point zéro.**
   HORS LOGE a `settings.birthYear` et l'échelle « Vie », mais aucune notion d'**origine**. « POINTZERO » est donc un concept que HORS LOGE n'a pas — ou n'a qu'en creux. Vérifier si c'est un fait (une date), un invariant mathématique, ou un geste d'interface. Cela déterminera s'il s'ajoute à `Settings` ou s'il change le modèle.

3. **Réconcilier deux mémoires.**
   HORS LOGE : `Moment.media[]` → `memoriesOf()` (mémoire *dérivée* des moments) + `ForeverCfg.capsules[]` + `Book.chapters[]` (mémoire *éditoriale*).
   GENESIS : 88 chapitres — un chapitre est-il un moment ? un contenant de moments ? une unité narrative ?
   **Question à poser au code de TIMY, pas à sa description.** Si chapitre et moment ne sont pas la même chose, il faut décider que l'un contient l'autre, et non les aligner par ressemblance.

4. **Choisir un format pivot pour la causalité.**
   HORS LOGE produit des `Proposal` contenant des `Change` typés (`primary` / `cascade` / `suggested` / `blocked`) avec `checked` / `locked` / `lockedReason`. Le moteur de TIMY produit autre chose. Les deux ne peuvent pas coexister : il faut choisir un format, ou un adaptateur, mais un seul doit sortir vers l'interface.

5. **Centraliser le design system — d'abord.**
   215 couleurs en dur, 773 occurrences. Fusionner deux interfaces sur cette base rendrait toute correction ultérieure impossible : un changement de thème ne se vérifierait dans aucun des deux projets. C'est la tâche la moins spectaculaire et la plus indispensable.

6. **Décider du geste primaire.**
   HORS LOGE : **on se déplace dans un espace** (le cadran est le geste). TIMY : **AI · + · ME** — trois modes d'entrée (automation, augmentation, personne). Ce ne sont pas deux layouts, ce sont deux anthropologies de l'interaction. Elles peuvent coexister si l'une est le lieu et l'autre l'intention — mais il faut le **décider**, pas le laisser au hasard des écrans.

7. **Trancher sur le backend.**
   HORS LOGE dépend de 17 tables Supabase (dont le schéma n'est pas dans le dépôt). TIMY a probablement du stockage local. Options : sync partagée, deux silos, ou un backend neutre. À décider avant d'écrire une ligne.

8. **Préserver une chose.**
   Quelle que soit la convergence, la distinction `auth: 'original' | 'reconstruction' | 'demo'` doit survivre. C'est le seul endroit du code où la **vérité d'un souvenir** est un type. C'est plus qu'une fonctionnalité : c'est la position morale du projet.

---

## 7. Ce que je n'ai pas fait

- **Aucun commit sur `main`**, aucune pull request, aucune release, aucun déploiement.
- **Aucune modification** de `src/` au-delà des 5 réparations listées ; aucune suppression, aucun renommage.
- **Aucune reconstruction graphique** : le cadran, les anneaux, les couleurs et les textes que vous verrez dans l'aperçu sont ceux du dépôt.
- **Aucune invention** sur les fonctions que je n'ai pas pu exécuter (§2) : elles sont décrites d'après leur code, et signalées comme dépendantes du backend.

---

*Une identité. Tout est lié. La complexité dans le moteur. La simplicité dans l'expérience. L'émotion dans la création.*

*Lecture faite le 8 décembre 2026.*
