# AIME® — Diagnostic stratégique et ordre de finalisation

> **Ce document est une observation. Aucun fichier de l'application n'a été modifié.**
> Branche `arena/ed5c9959-lemondeaimeok` @ `87d8233`. `main` `2e07de9` intact.
> 8 décembre 2026 — **13 jours ouvrés utiles** avant le 25 décembre.
> Toutes les valeurs ci-dessous sont relevées dans le code, fichier et ligne cités.

---

## 0. Les cinq constats qui décident du plan

Ils ne sont pas des opinions : chacun est vérifié, et chacun change l'ordre des
priorités. Les trois premiers font mal.

### 0.1 Il n'y a pas de landing. Il y a une application qui s'ouvre.

`src/main.tsx` ne connaît que trois entrées :

```
?galerie    → galerie privée     73 écrans décrits
?site=CODE  → mini-site public   dépend de /api/minisite
?p=CODE     → aperçu partagé     dépend de /api/preview
(aucun)     → <App />  →  LE CADRAN, immédiatement (App.tsx:181)
```

Un visiteur qui arrive sur AIME ne voit pas une promesse : il voit un cadran de
804 lignes qui suppose qu'il sait déjà ce qu'il regarde, avec un monde de
démonstration pré-rempli.

**Conséquence** : la demande n° 3 (« la landing devient le modèle du mini-site
personnel ») n'est pas une amélioration d'une landing existante. **C'est la
construction d'une pièce qui n'existe pas** — et c'est l'étape 1, parce que tout
le reste en dépend.

### 0.2 Les permissions ne sont pas réelles côté serveur. Le code `api/` n'est même pas exécutable sur Cloudflare.

C'est le point le plus grave, et il se lit en trois couches.

**Couche 1 — l'identité est autodéclarée.** Dans `api/space.js:16` :

```js
async function authorize(req, wid) {
  if (wid.startsWith('u_')) {           // ← le CLIENT décide s'il est vérifié
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!token) return 401;
```

Un espace anonyme (`a_…`, ce que crée l'application pour tout visiteur sans
compte, `store.ts:361`) **échappe à toute vérification par construction**. Le
jeton n'est contrôlé que si le client se déclare lui-même authentifié.

**Couche 2 — deux routes n'ont aucune autorisation.** `api/upload.js` reçoit son
dossier par le corps de la requête :

```js
const folder = sha256(workspace).slice(0, 20);   // workspace vient du client
```

N'importe qui peut écrire dans l'espace de n'importe qui. `api/share.js` compare
`row.owner_workspace === workspace` — une valeur que l'appelant fournit.
**`api/minisite.js` est le seul à mériter sa note** : liste blanche stricte,
budgets impossibles à stocker, PIN haché. C'est le modèle à généraliser, pas
l'exception.

**Couche 3 — le code `api/` n'est pas déployable en l'état.** Les dix fichiers
sont écrits pour **Vercel** (`(req, res)`, `req.body`, `node:crypto`), et aucun
n'a de `onRequest` — la signature que Cloudflare Pages Functions exige. Le
dossier `functions/` n'existe pas. Et le Worker, ligne 48, **intercepte tout
`/api/*` et répond 404 `API_NOT_AVAILABLE` avant même de regarder le disque
d'assets**.

**Ce que cela veut dire concrètement** : les problèmes 1 et 2 ont **zéro impact
public immédiat** — le code n'est pas exposé. Mais **les corriger ne suffira
pas**. `api/` doit être **porté sur Cloudflare** avant de pouvoir servir quoi
que ce soit. C'est une charge, et elle n'était dans aucun plan.

### 0.3 Le droit de publier un mini-site est aujourd'hui libre

`api/minisite.js` fait très bien son travail de **contenu** (liste blanche de
11 sections, jamais budget, contrats, coordonnées ni positions ; contributions
≤ 300 caractères, statut `approved`). Mais il ne vérifie pas **qui** publie.
N'importe qui peut réclamer un code, et l'espace anonyme `a_…` de n'importe qui
devient public.

C'est la seule faille qui **frapperait un vrai utilisateur dès l'ouverture**.

### 0.4 La lecture par rôle n'est pas « à relier » : elle n'existe pas

Le brief demande sept lectures. Le code n'en a **aucune**. Il a des briques :

| Brique | Où | Ce qu'elle fait |
|---|---|---|
| `Perm = private\|read\|collab\|admin` | `types.ts:3` | partage **d'un moment** |
| `MemPerm = private\|couple\|guests\|artists` | `types.ts:51` | visibilité **d'un média** |
| `SiteMode = private\|guest\|public` | `types.ts` | — |
| `Person.kind = couple\|family\|witness\|guest\|provider` | `types.ts` | catégorie **sociale**, pas un droit |
| `PreviewViewer` | 14 lignes | l'aperçu **d'un partage**, pas d'un rôle |

Et l'écran `preview-role` de la galerie (statut `backend`) est décrit comme
« voir le mariage tel qu'un invité, un témoin ou un prestataire le voit » —
**ce composant n'existe pas**. `PreviewOwner` (`Preview.tsx:382`) est un
**film du déroulé de la journée**, pas une simulation de rôle.

**Conclusion** : la « lecture par rôle » n'est pas une couche à brancher. C'est
un modèle de données à concevoir. Le prévoir à 2 jours était une erreur — voir §5.

### 0.5 La demande « 79 écrans » ne correspond à rien de mesuré

| Source | Nombre |
|---|---|
| Ce que la galerie affiche (`inv.total`) | **73** |
| Jeu d'écrans réellement déclaré (`ECRANS.length`) | **73** |
| Chiffre recopié dans les documents de travail | 79 |

Statuts réels : **35** fonctionnel · **21** non-testé · **10** backend ·
**6** inaccessible · **2** incomplet.

Le 79 est faux depuis un moment. Ce n'est pas grave en soi — mais il prouve
qu'un chiffre recopié au lieu d'être mesuré dérive. À corriger en une ligne.

---

## 1. L'état réel, mesuré

### 1.1 Le volume

| Ensemble | Lignes |
|---|---|
| Composants (`src/components/*.tsx`) | 7 575 |
| Logique (`src/lib/*.ts`) | 6 222 |
| API (`api/*.js`) | 831 |
| Worker Cloudflare | 63 |
| Design System (planche) | 5 481 |
| **Total `src/` + `api/` + `worker/`** | **~20 200** |

Le cadran seul : **804 lignes**. LiveDay : 469. Preview : 429. La pilule : 267.

### 1.2 Le poids livré — un chiffre d'alerte

```
dist/assets/index.js   2 418 Ko  →  737 Ko gzip
```

**2,4 Mo de JavaScript en un seul bloc.** Pas de `manualChunks` dans
`vite.config.ts` (vérifié), **zéro** `React.lazy` ou `import()` dans `src/`
(vérifié). Sur un téléphone en 4G, c'est 7 à 12 secondes avant le premier pixel
utile — avant la landing, avant tout. À comparer : la planche du Design System
ne pèse que 118 Ko quand on l'exporte.

Ce n'est pas de la performance fine. **C'est la première impression.**

### 1.3 Ce qui est réellement branché

| Moteur | Fichier | Branché ? | Verdict |
|---|---|---|---|
| Cadran, 10 dimensions | `Dial.tsx` (804 l.) | oui, `App.tsx:181` | **réel** |
| Pilule AI · ✦ · ME | `AimeBar.tsx` (267 l.) | oui, `App.tsx:177` | **réel** |
| Causalité | `engine.ts` (428 l.) | oui, via Dial | **réel** |
| DREAM | `Dream.tsx` | oui (onglet) | **réel** |
| FOREVER | `Forever.tsx` | oui (panneau) | **réel** |
| Constellation | `Constellation.tsx` | oui | **réel** |
| THE WORLD | `World.tsx` + `WorldMap` | oui | **réel** |
| Soundtrack / SoundLive | 306 + 88 l. | oui | **réel** |
| Mini-site public | `MiniSiteViewer.tsx` | `?site=` | **réel, API absente** |
| Landing | — | **n'existe pas** | **à construire** |
| Lecture par rôle | — | **n'existe pas** | **à concevoir** |

---

## 2. Les six fonctionnalités qui créent un attachement

Le brief demande d'identifier ce qui « provoque un véritable attachement ». Je
distingue trois natures, parce qu'elles n'ont ni le même coût ni la même preuve.

### 2.1 Attachement structurel — la raison de revenir

**1. Le cadran à dix dimensions.** Seul objet du marché qui permet de lire une
seconde, une heure et une vie dans la même forme. On ne l'oublie pas.
→ **CONSERVER**, ne pas toucher. Branché, fonctionne.

**2. La pilule AI · ✦ · ME.** Trois zones, un objet. Le geste dit : « je parle à
AIME, AIME me répond, je suis ici ». L'identité en un contrôle.
→ **CONSERVER.** Le ✦ est posé.

**3. Le mécanisme de mémoire et transmission (FOREVER).** **Le** moteur
d'attachement le plus fort : une capsule qui s'ouvre dans dix ans crée une raison
de revenir qui n'existe nulle part ailleurs.
→ **CONSERVER** — et c'est lui qui porte la promesse commerciale.

### 2.2 Attachement affectif — la raison de partager

**4. Le mini-site personnel.** Il existe, `?site=CODE` fonctionne — mais **on n'y
entre que si l'on connaît le code**. Sans landing qui mène à lui, c'est une pièce
sans porte.

**5. DREAM.** Émotionnellement le plus différenciant, et commercialement le moins
prouvé (hypothèse, §3.2).

**6. La constellation.** Relier personnes et moments en une forme lisible : ce
qui transforme un agenda en récit.

### 2.3 Ce qui n'attache pas, et qu'il faut assumer

**THE WORLD** (258 l. + `WorldMap`) : techniquement solide, mais c'est un usage
*pendant* le jour J, pas *avant*. Il ne crée pas de retour. → **MASQUER** au
lancement.

**SoundLive / Soundtrack** : très beau, très coûteux, ne convertit pas.
→ **MASQUER** au lancement.

---

## 3. Besoins établis contre hypothèses

C'est la partie la plus utile du diagnostic : elle décide de ce qu'on construit
avant Noël.

### 3.1 Besoins établis — ce qu'on sait sans étude

| Besoin | Preuve dans le code | Ce qui y répond |
|---|---|---|
| Voir « qui vient, quand » | `Wedding` 493 l., `Participant.rsvp` | cadran + panneau People |
| Partager un programme sans compte | `?site=` fonctionne | mini-site |
| Ne pas perdre ce qu'on a écrit | `LS` + `realData` + sync | persistance |
| Comprendre ce que verront les invités | demande explicite du brief | **à construire** (§0.4) |
| Retrouver un moment passé | FOREVER, journal | mémoire |

Ces cinq besoins sont démontrables. Ils portent le lancement.

### 3.2 Hypothèses — à étudier avant d'investir

| Hypothèse | Pourquoi elle n'est pas établie | Ce qu'il faut faire |
|---|---|---|
| « Les gens veulent un compagnon de rêve » | aucune preuve ; c'est une belle idée | 10 entretiens avant d'y remettre du temps |
| « On paiera pour FOREVER » | l'émotion est là, le prix n'est pas testé | une page de pré-commande, pas un développement |
| « Le cadran fait revenir chaque jour » | séduisant, non mesuré | instrumenter une fois ouvert |
| « Le mini-site remplace un site de mariage » | jamais confronté à Zola/Withjoy | 5 tests comparatifs |
| « Les prestataires veulent un espace » | le rôle existe, aucun parcours | après le lancement, jamais avant |

**Ce que ça change** : DREAM et SoundLive sont des investissements **après**
étude. Le mini-site, le partage sans compte et la mémoire sont des
investissements **avant** le 25.

---

## 4. L'ordre de finalisation

Je ne suis pas l'ordre de la galerie. Voici l'ordre des **dépendances réelles**,
et il est presque l'inverse de l'ordre de construction historique.

### Étape 0 — Le socle de vérité *(0,5 j)*

Corriger le chiffre (73), poser dans la galerie l'état réel de chaque écran.
Aucun code applicatif touché.

**Pourquoi d'abord** : piloter sur un chiffre faux produit des décisions fausses.
C'est aussi ce qui rend la galerie utilisable comme outil de pilotage — la
demande n° 6.

### Étape 1 — La porte *(4 j)*

La landing n'existe pas. Elle doit faire trois choses, dans cet ordre :

1. **Dire ce qu'est AIME en une phrase et un objet** — le cadran, en
   démonstration, pas en pièce maîtresse.
2. **Faire entrer sans compte** : un prénom, une date, et l'on voit son propre
   cadran. C'est déjà ce que fait `store` (workspace anonyme `a_…`).
3. **Montrer ce que verront les invités** — et ici il faut être honnête : la
   simulation de rôle n'existant pas (§0.4), l'étape 1 ne peut livrer qu'un
   **aperçu du mini-site**, pas un vrai aperçu par rôle.

**Dépendance** : aucune API nouvelle. **Aucune donnée ne part sur le réseau.**

### Étape 2 — Le backend qui existe enfin *(3,5 j)*

Deux chantiers, dans cet ordre :

- **porter `api/` sur Cloudflare** (signature `onRequest`, `req.json()`,
  `crypto.subtle` au lieu de `node:crypto`) — 6 des 10 fichiers ;
- **appliquer `authorize()` partout**, et faire que le `workspace` **ne vienne
  jamais du client** quand un jeton est présent : il se déduit du jeton, serveur.

**Le test de validation est un test d'attaque**, pas d'interface : appeler
`/api/upload` avec le workspace d'un autre doit renvoyer **401**.

**Point de vigilance** : Supabase est aujourd'hui **non configuré** si
`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` sont absentes (`supabase.ts`).
Dans ce cas `supabase` vaut `null`, et le chargement du compte plantera.

### Étape 3 — Cinq rôles, un seul modèle *(1,5 j, portée réduite)*

Voir §5 : ce n'est pas une couche à brancher, c'est un modèle à poser. Au
lancement, **cinq rôles et une seule ligne de vérité** : ce que produit le
mini-site est public, ce qui reste dans l'espace est privé — et cela se décide
**serveur**, à l'étape 2.

### Étape 4 — Le poids *(1,5 j)*

737 Ko gzip en un bloc. Découper : cadran, DREAM, FOREVER, THE WORLD chargés à la
demande. Objectif mesurable : **premier rendu utile sous 2 s en 4G**, landing
sous 200 Ko.

### Étape 5 — Le parcours de l'invité *(2 j)*

Un invité reçoit un lien, ouvre `?site=CODE`, voit son programme, confirme sa
présence. L'écran existe ; il n'a **jamais** été testé avec une vraie donnée.

**Critère de validation** : un invité muni du lien ne peut **rien** modifier
d'autre que son RSVP et sa contribution.

### Étape 6 — La clôture *(0,5 j)*

Les 6 `inaccessible` : décider, un par un. Les 21 `non-testé` : couvrir ou
assumer. Pas de zone grise au lancement.

---

## 5. Les charges, chiffrées — et le verdict de faisabilité

Chaque estimation est fondée sur le volume de code mesuré (§1.1). Une personne à
temps plein.

| # | Étape | Écrans concernés | Charge | Indispensable ? |
|---|---|---|---|---|
| 0 | Socle de vérité | — (galerie) | **0,5 j** | oui |
| 1 | La porte | `—` (nouveau), `minisite-views` | **4 j** | oui |
| 2 | Backend Cloudflare + autorisation | `account`, `spaces`, `upload`, `share`, `minisite` | **3,5 j** | oui |
| 3 | Cinq rôles | `minisite-*`, `preview-*` | **1,5 j** | oui |
| 4 | Poids | tous | **1,5 j** | oui |
| 5 | Parcours invité | `ext-site`, `minisite-views` | **2 j** | oui |
| 6 | Clôture | 27 écrans | **0,5 j** | oui |
| | **Total** | | **13,5 j** | |
| 7 | DREAM / WORLD / Sound | 3 familles | 6 j | **non** |

### Le verdict qu'il faut entendre

```
Jours ouvrés utiles (8 → 24 décembre) :  13
Charge indispensable :                  13,5
Marge :                               −0,5
```

**Le plan complet ne tient pas, à une demi-journée près — et sans compter que
le 25 est férié, que la vérification visuelle n'est pas budgétée, et que
personne ne livre 100 % de son estimation.**

Ce n'est pas un échec : c'est ce qu'un diagnostic doit dire. Voici donc deux
scénarios **choisissables**, pas une moyenne.

### Scénario A — « AIME s'ouvre » *(9,5 j, 3,5 j de marge)*

Étapes **0 → 1 → 4 → 6**. Landing + poids + clôture.

**Ce qui est livré** : un site qui s'ouvre, qui va vite, où un visiteur entre
sans compte et voit son cadran. Aucune promesse de publication.

**Ce qui n'est pas livré** : ni compte, ni publication de mini-site, ni invité.
`/api/*` reste en 404 — **et c'est cohérent** : rien n'appelle l'API.

**Pourquoi c'est honnête** : c'est le seul scénario où **tout ce qui est visible
fonctionne réellement**. Le brief dit « aucun faux bouton ».

### Scénario B — « AIME se partage » *(12,5 j, 0,5 j de marge)*

Étapes **0 → 1 → 2 → 5 → 4 → 6**. Ajoute le backend Cloudflare, l'autorisation,
et le parcours invité — le vrai différenciateur.

**Ce qui est livré** : un mini-site vraiment partageable, décemment sécurisé.

**Pourquoi c'est risqué** : 0,5 j de marge sur 12,5. Le port de `api/` sur
Cloudflare est la seule tâche dont je ne peux pas garantir le volume avant de
l'avoir ouverte — elle touche 6 fichiers, un modèle de données et une
configuration Supabase que je n'ai pas encore vue.

### Ma recommandation

**Scénario A.** Puis étapes 2, 3 et 5 en janvier, sans date.

Raison : le seul risque irréversible est de livrer une **permission apparente**
sur des données partagées le 25. Le scénario A n'en contient aucune. Le scénario
B peut sortir à moitié et produire exactement ce qu'il faut éviter.

---

## 6. Ce qui peut sortir le 25

### 6.1 Dès la première ouverture — sans compte, sans Supabase

- La landing, et l'espace anonyme (`a_…`, déjà en place)
- Le cadran et ses dix dimensions
- La pilule AI · ✦ · ME
- Le mini-site en **aperçu local** — pas publié
- Une démonstration du mini-site avec des données d'exemple

**Rien de tout cela n'appelle le réseau.** L'application fonctionne déjà hors
ligne (`horsloge`).

### 6.2 Après Supabase et authentification réelle

- Le compte Google (`googleAuth.ts` existe)
- La publication d'un mini-site (`/api/minisite`, **porté et autorisé**)
- Le partage d'un moment par code (`/api/share`)
- FOREVER (capsules, envoi)

### 6.3 Après permissions et tests de sécurité

- Les contributions d'invités (`hl_contribs`, `vis: shared`)
- Le partage de position en direct (`/api/space`, `locshare`)
- L'upload de médias (`/api/upload` — **à sécuriser avant d'exister**)
- Tout ce qui touche à l'argent (`finance`, déjà retiré de `share`)

### 6.4 Privé ou expérimental

- La galerie privée — **déjà derrière le Basic Auth du Worker**, à garder
- La planche du Design System — seulement par `?galerie`
- THE WORLD, SoundLive, DREAM : **aucune porte publique** au lancement

### 6.5 Activation progressive

DREAM → SoundLive → THE WORLD → Prestataire → Administrateur. Chacun derrière un
drapeau, **mesuré avant d'être annoncé**.

---

## 7. Cloudflare — ce qui doit être coordonné, et ce qui ne doit pas bouger

**Rien n'est modifié aujourd'hui.** Respect strict : ni DNS, ni anciens projets,
ni secrets, ni protections de préproduction.

| Quand | Quoi | Pourquoi | Risque |
|---|---|---|---|
| Étape 2 | Porter `api/` en Pages Functions (`functions/api/`) **ou** dans le Worker | le code `api/` actuel n'est exécutable nulle part sur Cloudflare | toucher au routage du Worker, c'est toucher à la protection |
| Étape 2 | Vérifier que les secrets Supabase du Worker existent | `authorize()` en a besoin côté serveur | un secret mal posé est lisible |
| Étape 5 | Une règle de cache sur `/api/minisite` | un mini-site est lu par des invités | un cache mal réglé sert un RSVP périmé |
| Après | Retirer le Basic Auth pour un public | seule façon d'ouvrir | **l'action la plus risquée** : doit être réversible en une minute |

**Le Worker actuel est correct** : `safeEqual` compare par SHA-256 puis XOR
(protection raisonnable contre les attaques temporelles), `no-store`, `noindex`.
Il fait honnêtement son travail de barrière. **On ne le retire qu'au moment où
l'on sait ce qu'il y a derrière.**

---

## 8. Sélection — les verdicts

Le brief demande un verdict par écran. Les 73 seraient illisibles ; voici les 24
qui décident. **Le reste est `CONSERVER` par défaut — et rien n'est supprimé
sans votre validation.**

### 8.1 CONSERVER — ne pas toucher

| Écran | Pourquoi |
|---|---|
| `dial`, `dial-labels` | le cœur, 10 dimensions, fonctionne |
| `aimebar`, `aime-ai`, `aime-me` | la signature |
| `rings`, `settings` | navigation de base |
| `journal`, `memory` | la mémoire, moteur d'attachement |
| `forever` | le retour à dix ans |
| `constellation` | transforme l'agenda en récit |
| `dim-*` (11) | la promesse est tenue |

### 8.2 AMÉLIORER

| Écran | Ce qui ne va pas | Correction |
|---|---|---|
| *(landing)* | **n'existe pas** | étape 1 |
| `account` | l'auth existe, pas l'autorisation | étape 2 |
| `spaces` | `owner` est un booléen client | étape 2 |
| `upload` / `sheet` | identité fournie par le client | étape 2 |
| `minisite-views` | jamais testé avec une vraie donnée | étape 5 |
| `preview-role` | **le composant n'existe pas** | étape 3 |
| `dial` (poids) | 2,4 Mo dans un seul bloc | étape 4 |

### 8.3 FUSIONNER

| Écrans | Redondance | Fusion |
|---|---|---|
| `search` + `commandbar` | deux recherches indistinguables (écart V1) | l'une « Dire une intention », l'autre « Chercher » |
| `people` + `person` | deux panneaux pour la même entité | `person` devient une vue de `people` |
| `dream` + `dreamcreate` | le second est un sous-parcours du premier | `dreamcreate` devient un état de `dream` |

### 8.4 MASQUER — intéressant, pas prioritaire

`world`, `world-dock`, `rail` · `soundlive`, `soundtrack` · `film`, `replay`,
`trailer` · `art` · `scenarios` · `budget`.

Un drapeau les rend invisibles. Rien n'est supprimé.

### 8.5 COMPLÉTER

| Élément | Pourquoi c'est indispensable |
|---|---|
| **La landing** | il n'y a pas de porte |
| **Un aperçu du mini-site** | la demande n° 3 ; l'aperçu *par rôle* attendra (§0.4) |
| **Une page de permissions lisible** | une phrase par rôle, pas une matrice |
| **Le découpage du bundle** | 737 Ko gzip empêche l'entrée sur mobile |
| **Un modèle de rôle serveur** | rien n'existe aujourd'hui |

### 8.6 ÉCARTER — proposition, jamais appliquée d'office

| Élément | Pourquoi | Ce qui est préservé |
|---|---|---|
| `panel-menu`, `panel-timeline` | déclarés, jamais montés (écart V1) | le code reste, l'entrée disparaît |
| 19 anneaux pour 10 échelles | trois vocabulaires pour un objet (écart V1) | le cadran, un seul vocabulaire |
| Le thème monochrome **public** | beau, personne ne l'attend | il reste au laboratoire |
| Les six sections de mini-site désactivées | décision non prise | à trancher en étape 5 |

---

## 9. Le parcours, repensé — et son honnêteté

Le brief demande : le propriétaire doit **immédiatement** comprendre ce que
voient ses invités. Voici l'état réel, rôle par rôle, et **où la décision est
prise**.

| Rôle | Ce qu'il voit aujourd'hui | Ce qu'il verra au lancement | Décidé par |
|---|---|---|---|
| **Visiteur** | le cadran, sans explication | landing → cadran de démonstration → son espace | client, sans compte |
| **Propriétaire** | tout, sans distinction | tout + **un bandeau permanent** « vous êtes dans votre espace privé » | local — **aucun secret** |
| **Couple** | rien de distinct | à spécifier (étape 3) | serveur |
| **Invité** | rien de distinct | mini-site, RSVP, contribution | serveur |
| **Collaborateur** | partage par moment (`Perm`) | inchangé | serveur (`share.perm`) |
| **Prestataire** | rien | *non livré* | — |
| **Administrateur** | rien | *non livré* | — |

**La vérité à dire clairement** : tant que l'étape 2 n'est pas faite, un
« aperçu par rôle » affiché dans l'interface serait **une simulation**. Le brief
interdit le faux bouton. Donc :

- **avant l'étape 2**, l'interface ne montre **aucun** sélecteur de rôle ; elle
  explique le modèle en une phrase et en un dessin ;
- **après l'étape 2**, l'aperçu devient réel — mais **seulement** pour les rôles
  que le serveur sait réellement distinguer.

**La règle de sécurité, non négociable** : une permission affichée ne remplace
jamais une autorisation serveur.

---

## 10. Le Design System, au service — pas au pouvoir

**Ce qu'il fait déjà, et qui sert les six étapes :**

- **103 vérifications** protègent les étapes 1 à 6 sans écrire une ligne de plus ;
- le registre des 12 écarts et des 3 anomalies explique **pourquoi** les boutons,
  rayons et contrastes sont ce qu'ils sont : c'est ce qui évite de les recasser ;
- le vérificateur de contraste est utilisable **maintenant**, sur la landing.

**Ce qu'il ne doit pas faire avant le 25 :**

- **aucune nouvelle famille** ;
- **aucune migration des 51 tailles de texte** — 3 jours, hors chemin critique ;
- **aucun réglage appliqué globalement** — le laboratoire reste dans la planche.

**Ligne rouge** : si l'étape 1 prend du retard, on coupe le DS, pas la landing.

---

## 11. Vérification — ce qui est testé, ce qui ne l'est pas

| Suite | Résultat | Portée |
|---|---|---|
| Mémoire | 14/14 | inchangé |
| Vivre | 25/25 | inchangé |
| Préparer | 15/15 | inchangé |
| CSP | 2/2 | inchangé |
| Galerie | 47/47 | dont 9 du Design System V2 |
| **Total** | **103/103** | aucune erreur console |

**Ce que ces 103 vérifications ne couvrent pas :**

- **Aucune n'est un test de sécurité.** Les failles du §0.2 ne sont détectées
  par rien : les tests vérifient que les écrans s'ouvrent, pas qui a le droit.
- **Aucune n'est un test de performance** réelle (hydratation, first paint).
- **Aucune n'observe le rendu visuel** : jsdom ne calcule pas la mise en page.
- **21 écrans** ne sont couverts par aucune vérification.
- **Aucune ne teste `api/`** — il n'y a **zéro** test sur les dix handlers.

---

## 12. La méthode, tenue jusqu'ici

**Observation → Proposition → Validation humaine → Modification → Tests →
Vérification visuelle → Commit.**

Ce document est l'**Observation** et la **Proposition**. Rien d'autre : **aucun
fichier de l'application n'a été modifié**, aucune vérification n'a été lancée
sur du code neuf, et les 103 sont celles d'avant — elles passent toujours.

Ce que j'ai corrigé en écrivant ce document, et qui mérite d'être dit, parce que
c'est exactement le risque que le brief nomme : **j'avais rédigé trois
affirmations fausses avant de les vérifier** — « le code `api/` tourne sur
Cloudflare » (il n'y a pas de `functions/`), « `PreviewOwner` permet l'aperçu par
rôle » (c'est un film du jour J), « 14 jours ouvrés » (il y en a 13). Un
diagnostic non mesuré aurait envoyé l'équipe dans le mur trois fois de suite.

---

## 13. Avant de commencer — quatre décisions

**1. Scénario A ou B ?** (voir §5)
A = 9,5 j, tout ce qui est visible fonctionne. B = 12,5 j, le partage réel, avec
0,5 j de marge. **Je recommande A.**

**2. Confirmez-vous que l'autorisation serveur passe avant toute interface de
rôles ?** C'est l'inversion la plus importante du plan : **on ne montre pas un
rôle avant de savoir le tenir.**

**3. Cinq rôles au lancement**, pas sept. Prestataire et administrateur restent
dans le code et hors des écrans publics.

**4. La première mission concrète que je propose** — et elle sert les deux
scénarios :

> **Étape 0 — Le socle de vérité.** *0,5 jour.*
> Mesurer et corriger l'inventaire : 73 écrans (et non 79), les statuts réels,
> l'écart `preview-role` (décrit, composant absent), les routes `api/`
> non déployables, marqués comme tels dans la galerie.
> **Aucun code applicatif touché. Aucune API. Aucun déploiement.**
> **Validation** : la galerie affiche des chiffres qui correspondent au code, et
> **vous pouvez piloter** les étapes suivantes sur des données vraies.

---

## 14. Ce que je ne ferai pas sans vous

- Supprimer un écran. Les `ÉCARTER` masquent, ils ne suppriment pas.
- Toucher au Worker, au DNS, aux secrets, aux protections de préproduction.
- Déployer quoi que ce soit de public.
- Déclarer une conformité, un gain ou une performance non mesurés.
- Fusionner dans `main`.
- Afficher un aperçu par rôle tant qu'il serait une simulation.
