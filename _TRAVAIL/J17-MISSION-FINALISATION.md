# AIME — J-17 · Mission de finalisation

> **Ce document est une observation.** Aucun fichier de l'application n'a été modifié.
> Base : `main` @ `2e07de9` (PR #1 et PR #2 fusionnées), branche de session
> `arena/ed5c9959-lemondeaimeok`, branche de `main` **sans travail antérieur**.
> Date d'observation : 8 décembre 2026 — **J-17** avant le 25 décembre.

---

## 0. Ce que je constate sur l'acquis (vérifié, pas supposé)

| Élément | État réel |
|---|---|
| Worker `aime-officiel` + Static Assets | `run_worker_first = true` — **toutes** les requêtes passent par le Worker |
| HTTP Basic préproduction | fail-closed : pas de secrets → 401. Comparaison à temps constant (SHA-256 + XOR). `Authorization` retiré avant les assets. |
| `/api` et `/api/*` | JSON 404 explicite après authentification — **pas de HTML à la place de JSON** |
| CI GitHub Actions | 56/56 + garde anti-pistage + `tsc --strict` du Worker + `wrangler --dry-run` |
| Supabase | volontairement **non raccordé** (`supabase = null`) |
| Design / cadran / 10 dimensions / DREAM / FOREVER | préservés, aucune régression |

**Deux réserves que je dois signaler franchement :**

1. **`/api` répond 404 à tout, y compris en développement local.** Le Worker n'est pas
   dans le chemin local (`npm run dev`), mais en production **toutes** les routes API
   sont fermées — y compris `api/minisite.js` dont dépend le mini-site. C'est cohérent
   avec « aucun backend », mais cela signifie que **le mini-site est déjà dégradé en
   préproduction**, avant même de commencer.
2. **Le service worker met en cache `/` et les ressources** malgré `no-store` du Worker
   (documenté dans `CLOUDFLARE-WORKERS.md`). Avec des données personnelles, c'est un
   risque réel : des copies subsistent après fermeture de session, dans un profil
   partagé. À traiter **avant** toute inscription.

---

## 1. MISSION 1 — Cartographie intégrale

### 1.1 Le squelette réel de l'application

Un seul point d'entrée décide **avant React** de ce qui s'affiche (`src/main.tsx`) :

```
?site=CODE     → MiniSiteViewer   (le mini-site événementiel public)
?p=CODE        → PreviewViewer    (aperçu par rôle / invitation d'aperçu)
sinon          → App              (l'application complète)
```

C'est **la** découverte structurante : le mini-site n'est pas un écran de
l'application, c'est un **autre rendu du même moteur**, servi à la même adresse.
La mission 2 (« une seule architecture ») n'a donc pas à être inventée : elle
existe déjà à 80 %. Ce qui manque est l'**articulation** entre les deux.

### 1.2 Les 21 panneaux (déclarés dans le store)

| Panneau | Fichier | Univers | État |
|---|---|---|---|
| `rings` — Anneaux / 10 dimensions | `Panels.tsx` | tous | ✅ fonctionnel |
| `settings` — Réglages | `Settings.tsx` | tous | ✅ fonctionnel |
| `journal` — Historique | `Panels.tsx` | tous | ✅ fonctionnel |
| `conflicts` — Conflits & risques | `Panels.tsx` | tous | ✅ fonctionnel (+ risque assumé) |
| `memory` — Mémoire | `Panels.tsx` | tous | ✅ fonctionnel |
| `search` — Recherche universelle | `Panels.tsx` | tous | ✅ fonctionnel |
| `sky` — Ciel & temps | `Sky.tsx` | tous | ✅ fonctionnel (météo réseau, repli schématique) |
| `account` — Compte | `Panels.tsx` | tous | ⚠️ dépend du backend (Google/Supabase) |
| `spaces` — Espaces partagés | `Panels.tsx` | tous | 🔒 dépend du backend (`/api/space`) |
| `people` — Personnes | `Wedding.tsx` | mariage | ✅ fonctionnel (état dégradé hors mariage) |
| `person` — Fiche personne | `Wedding.tsx` | mariage | ✅ fonctionnel (relations, générations) |
| `map` — Carte & lieux | `Wedding.tsx` | mariage | ✅ fonctionnel (tuiles OSM) |
| `budget` — Budget | `Wedding.tsx` | mariage | ✅ fonctionnel (déclaratif) |
| `scenarios` — Scénarios | `Wedding.tsx` | mariage | ✅ fonctionnel |
| `dream` — DREAM (4 onglets) | `Dream.tsx` | mariage | ✅ fonctionnel |
| `forever` — FOREVER (4 onglets) | `Forever.tsx` | mariage | ✅ fonctionnel |
| `soundtrack` — LE MONDE AIME | `Soundtrack.tsx` | mariage | ⚠️ existant, partiel |
| `menu` | — | tous | ❌ **déclaré, jamais monté** |
| `timeline` | — | tous | ❌ **déclaré, jamais monté** |

### 1.3 Les 10 surfaces plein écran (drapeaux, hors panneaux)

| Surface | Déclencheur | État |
|---|---|---|
| **Cadran** (TimeDial, 10 échelles) | racine | ✅ cœur de l'app |
| **Jour J** (`LiveDay`) | `horsLoge` + mariage | ✅ fonctionnel (13 actions, journal réel/simulé) |
| **Salon / Monde** (`World`) | `worldOpen` | ✅ fonctionnel (carte, présence, trajets) |
| **Film des souvenirs** (`Preview`) | `film` | ✅ fonctionnel |
| **Replay** (« Vécu · 15:10–15:55 ») | `replayOpen` | ✅ fonctionnel |
| **Constellation de vie** | `constellationOpen` | ✅ fonctionnel (générations, liens privés) |
| **Sound Live** | `soundLive` | ⚠️ existant, dépend du mariage |
| **Bande-annonce** (`Trailer`) | `trailerOpen` | ⚠️ démonstration |
| **Création DREAM** (`DreamCreate`) | `dreamCreate` | ✅ fonctionnel (assistant) |
| **Art / Trailer overlay** | `art` | ⚠️ état visuel |

### 1.4 Les fenêtres et modales

| Fenêtre | Fichier | État |
|---|---|---|
| Fiche du moment | `MomentSheet.tsx` | ✅ (vécu déclarable, provenance ICS) |
| Proposition de résolution | `ProposalModal.tsx` | ✅ (une proposition ne s'applique jamais seule) |
| Créer (+) — `aime-card` | `AimeBar.tsx` | ✅ |
| Barre AIME (AI ✦ ME) | `AimeBar.tsx` | ✅ — **26 commandes** |
| Capture / CommandBar | `Capture.tsx`, `CommandBar.tsx` | ✅ (langage naturel) |
| Portails FOREVER | `ForeverCommon.tsx` | ✅ |
| Mini-site : formulaire de contribution | `MiniSiteViewer.tsx` | 🔒 dépend de `/api/minisite` |

### 1.5 Les 11 sections du mini-site (le futur événement AIME)

`SiteSection` : `poster` · `couple` · `countdown` · `program` · `info` · `venues` ·
`rsvp` · `photos` · `music` · `messages` · `contrib`

Actives par défaut : poster, couple, countdown, info, rsvp.
**Inactives par défaut** : program, venues, photos, music, messages, contrib.

→ Le mini-site sait déjà faire : affiche, compte à rebours (J-365 → JOUR J),
RSVP, contributions, messages, photos, programme, lieux, musique. **Tout ce que la
mission 3 demande existe en mécanisme.** Ce qui manque est l'accès (API) et
l'articulation avec la landing.

### 1.6 Les 4 modes et 2 univers

- **Univers** : `life` (défaut) et `wedding`. Le passage d'univers change les anneaux.
- **Modes d'affichage** : `landing` ❌ **déclaré, jamais rendu** (`setLanding` ne fait rien),
  `dreamCreate` (assistant), `horsLoge` (Jour J), `soundLive`.
- **Déploiement** : `VITE_AIME_DEPLOYMENT=preproduction` — lu par personne dans `src/`.

### 1.7 Le bouton central + → ✦

Constat : le bouton `aime-core` de `AimeBar.tsx` est un **`<svg>` avec deux traits**
(`M10 4v12M4 10h12`). Le passer en étoile à quatre branches (✦) est un changement
**localisé, d'une seule balise**, qui conserve exactement la forme du plus. Aucun
impact sur le moteur. C'est le seul point de « design » que la mission demande, et il
est trivial — je le traite comme une demande explicite, pas comme une initiative.

### 1.8 Ce qui est inaccessible ou mort — et pourquoi

| Élément | Nature |
|---|---|
| `panel: 'menu'` / `'timeline'` | déclaration orpheline (aucun composant) |
| `landing` | état orphelin (`setLanding` inerte) |
| `VITE_AIME_DEPLOYMENT` | variable jamais lue |
| `printBook()` | 0 appelant (remplacé par la fiche du Jour J) |
| `api/*.js` (9 fichiers) | style Vercel/Netlify — **ne s'exécutent pas** sur Workers |
| Proxy OAuth `VITE_GOOGLE_AUTH_PROXY` | voir § 5 (risque de sécurité) |
| `MiniSiteViewer` en production | atteignable, mais **dégradé** (API fermée) |

---

## 2. MISSION 2 — Une seule architecture

### 2.1 Ce qui existe déjà (à réutiliser, pas à refaire)

| Brique | Où | Réutilisable pour AIME-Noël |
|---|---|---|
| Mini-site événementiel | `MiniSiteViewer`, `SiteView`, `DreamSite` | ✅ tel quel |
| Sections configurables (11) | `DEFAULT_SECTIONS` | ✅ activer `program`, `rsvp`, `contrib` |
| Compte à rebours + jalons | `DEFAULT_MILESTONES` | ✅ J-17 → JOUR J déjà prévu |
| Aperçu par rôle | `PreviewViewer`, `api/preview.js` | ⚠️ mécanisme là, API fermée |
| RSVP, groupes, tables | `Person.rsvp`, `group`, `table` | ✅ moteur présent |
| Contributions / cadeaux | `contrib`, `foyer` | ✅ présent |
| Relations déclarées | `Person.rel`, `REL_PAIRS` | ✅ présent |
| Confiance / permissions | `Perm`, `AUTH_LABEL` | ✅ présent (4 niveaux) |

### 2.2 Ce qui manque réellement

| Manque | Bloquant pour Noël ? |
|---|---|
| **API portée en Worker** (`/api/minisite`, `/api/preview`, `/api/share`) | 🔴 **oui** — sans elle, pas de mini-site en ligne |
| **Supabase + RLS** | 🔴 **oui** — sans elle, pas d'identité ni de données persistées |
| **Lien magique** (zéro mention dans `src/`) | 🔴 **oui** — c'est l'entrée du parcours demandé |
| **Landing = mini-site d'AIME** (`landing` inerte) | 🟠 non (l'app fonctionne), mais c'est la mission |
| **Lecture des permissions côté serveur** | 🔴 **oui** — « pas seulement des boutons masqués » |
| E-mails transactionnels | 🟠 après le premier parcours |
| Import photo à l'inscription | 🟢 mécanisme de média déjà là |

### 2.3 La lecture des permissions, sans mensonge

`Perm` existe avec 4 niveaux. `AUTH_LABEL` les nomme. Mais **la vérification est
aujourd'hui côté client** : `api/*.js` (écrit) vérifie l'autorisation, il n'est
simplement pas exécuté.

**Règle que je propose et qui ne se négocie pas** : tant que le Worker ne vérifie pas
lui-même `perm` + appartenance, **aucune donnée n'est persistée côté serveur**. Le
mode actuel (tout en local) est sûr *parce qu'il est vide* : il n'y a rien à voler.
Dès qu'une donnée réelle entre, la vérification serveur devient la condition d'existence.

C'est exactement ce que le propriétaire doit pouvoir lire :

| Vue | Qui | Ce qu'il voit |
|---|---|---|
| **Visiteur** | anonyme | poster, compte à rebours, info publique |
| **Invité** | lien magique validé | + programme, RSVP, sa table, ses contributions |
| **Collaborateur** | rôle délégué | + invités, budget (selon permission accordée) |
| **Propriétaire** | créateur | tout, + ce que personne ne voit : brouillons, notes privées, liens privés, risques assumés |

---

## 3. MISSION 3 — La Naissance d'AIME (25 décembre 2026)

### 3.1 Ce que le moteur sait déjà faire pour Noël

Les 11 mécanismes demandés, confrontés au code :

| Mécanisme demandé | Existe ? | Détail |
|---|---|---|
| Invitations et liens magiques | ❌ | le partage existe (`?site=`, `?p=`), le **lien magique** non |
| Portraits et profils | ✅ | `Person.photo`, `Avatar`, génération, `memorial` |
| Présences et disponibilités | ✅ | `rsvp`, `freeIntervals` |
| Participants sur le cadran | ✅ | anneau « personnes » |
| Relations et affinités déclarées | ✅ | `Person.rel` + constellation |
| Plans de table | ⚠️ | `Person.table` (numéro) ; **proposition de placement** absente |
| Repas et besoins alimentaires confidentiels | ⚠️ | `Person.diet` existe ; **confidentialité non appliquée** |
| Cadeaux, cagnottes, contributions | ✅ | `contrib`, `foyer` |
| Musique et moments partagés | ⚠️ | `Soundtrack` partiel ; `messages` du mini-site |
| Programme, organisation, souvenirs | ✅ | programme, `LivedPanel`, FOREVER |
| **Le mariage accessible progressivement** | — | à faire par **drapeaux de fonctionnalité**, pas par suppression |

**Le plan de table est le seul vrai manque fonctionnel.** `Person.table` est un
numéro ; il n'y a pas de proposition de placement. Deux options : le traiter (2-3 h)
ou l'assumer explicitement comme absent. Je recommande **absent + mieux** : un
placement automatique non vérifié serait pire qu'un numéro de table honnête.

### 3.2 La bascule mariage ↔ rassemblement générique

Aujourd'hui `Universe = 'life' | 'wedding'`. Le mot « mariage » est partout dans
l'interface. La demande dit : « un individu, un couple, une famille, une association
doivent utiliser le même moteur ».

**Ne pas renommer `Universe`** (rupture). Ajouter **un libellé d'événement** dans
`WeddingCfg` (`eventKind: 'mariage' | 'anniversaire' | 'naissance' | 'association'` +
`eventLabel`) et faire lire l'interface sur ce libellé. Le moteur ne change pas ;
seul l'habillage des mots change. C'est le chemin le plus court et le moins risqué.

---

## 4. MISSION 4 — Chemin critique et rétroplanning

### 4.1 Le chemin critique (dans l'ordre des dépendances)

```
SEMAINE 1 (J-17 → J-13) — RENDRE VISIBLE, PUIS OUVRIR LE SOCLE
 ① Galerie privée / planche de direction artistique    ← mission 1, aucune dépendance
 ② Étoile ✦ (bouton central)                          ← indépendant, 10 min
 ③ Supabase : projet, schéma, RLS, tests d'isolation   ← BLOQUE TOUT LE RESTE
 ④ Auth Supabase natif (remplace le proxy hérité)      ← dépend de ③
 ⑤ Lien magique (invitation → session)                 ← dépend de ④

SEMAINE 2 (J-12 → J-8) — UNE SEULE ARCHITECTURE
 ⑥ Portage /api/minisite + /api/preview en Worker      ← dépend de ③④
 ⑦ Landing = mini-site d'AIME (événement du 25/12)     ← dépend de ⑥
 ⑧ Permissions lues côté serveur + vues par rôle        ← dépend de ⑥
 ⑨ Lecture « ce que voient mes visiteurs / invités / collaborateurs »

SEMAINE 3 (J-7 → J-1) — LA NAISSANCE
 ⑩ Événement réel AIME-Noël : programme de découvertes quotidiennes
 ⑪ RSVP + import photo + identité
 ⑫ Ouverture progressive par drapeaux de fonctionnalité
 ⑬ Bascule mariage → rassemblement générique (libellé)
 ⑭ Recette complète : 56 tests + parcours invité de bout en bout
```

### 4.2 Ce qui est indispensable pour le 25, et ce qui peut attendre

| Indispensable | Peut attendre |
|---|---|
| Supabase + RLS testé (⑩ dépend de tout) | Plan de table automatique |
| Auth native + lien magique | Application mobile / PWA fine |
| Mini-site API en Worker | E-mails soignés (un simple lien suffit d'abord) |
| Landing = mini-site AIME | Optimisation du poids des images (26 Mo) |
| Permissions serveur | Musique collaborative |
| 56 tests rejoués à chaque étape | Rangement `panel: menu/timeline` |
| Galerie (pour *voir* avant d'ouvrir) | Fiche A4, archive — déjà faits |

### 4.3 Les blocages identifiés

| Blocage | Gravité | Contournement |
|---|---|---|
| **Aucun accès Supabase** dans cet environnement | 🔴 | vous fournissez l'URL + clé `anon` **publiques** ; les secrets restent dans Cloudflare |
| **23 jours / 17 jours** | 🟠 | le chemin ci-dessus tient *si* ③ démarre cette semaine |
| **Quota Workers Free 100 000 req/jour** | 🟠 | suffisant pour une naissance ; à surveiller, pas à payer |
| **Service worker + cache** | 🟠 | à resserrer avant la première inscription |
| **Redirection domaine non faite** | 🟢 | valider à part, hors de ma portée |

### 4.4 Ce que je refuse de faire, et pourquoi

1. **Publier des inscriptions sans RLS testé.** Une clé `anon` est publique : sans
   RLS, elle lit tout. La date du 25 ne justifie pas une fuite.
2. **Brancher le proxy OAuth hérité.** Voir § 5 — il est dangereux.
3. **Inventer un écran pour masquer un manque.** La galerie montrera les états vides.
4. **Renommer `Universe`.** Rupture inutile ; un libellé d'événement suffit.

---

## 5. Sécurité — ce que j'ai trouvé en lisant, avant toute modification

### 5.1 🔴 Le proxy OAuth hérité est dangereux tel quel

`src/lib/googleAuth.ts` (39 lignes) :

| Défaut | Conséquence |
|---|---|
| `state = btoa({ origin, appName, supabaseUrl, **supabaseAnonKey** })` | la clé part **en clair dans l'URL** vers Google et dans l'historique |
| **aucun `code_challenge`** (pas de PKCE) | un code intercepté est rejouable |
| `event.source !== popup` **uniquement** — pas de `event.origin` | n'importe quelle fenêtre peut envoyer `google-auth-success` avec des jetons forgés |
| `setSession({ access_token })` depuis un message | **prise de contrôle de session** si l'origine n'est pas vérifiée |

**Recommandation forte : ne pas l'activer, et préférer Supabase Auth natif**
(`signInWithOAuth` + PKCE intégré). Le README dit déjà de ne pas configurer
`VITE_GOOGLE_CLIENT_ID` ni `VITE_GOOGLE_AUTH_PROXY` — c'est la bonne consigne.
Si l'on garde le fichier, il doit au minimum être **neutralisé explicitement** plutôt
que laissé disponible par simple ajout de variables.

### 5.2 🟠 Le service worker survivra à la fermeture de session

`no-store` du Worker ne neutralise pas les `caches` du navigateur. Avant toute donnée
personnelle : soit restreindre le SW aux assets statiques, soit purger à la
déconnexion. À traiter en même temps que ④ (auth).

### 5.3 ✅ Ce qui est solide, et que je ne toucherai pas

- Comparaison à temps constant (SHA-256 + XOR) — 17 tests, `fail-closed`.
- `Authorization` supprimé avant délégation aux assets.
- `/api/*` → JSON 404, jamais du HTML.
- CSP `script-src 'self'` sans `unsafe-inline` ni `unsafe-eval` (prouvé).
- Zéro secret en dur, `.env*` ignoré, `VITE_*` = public par construction.
- Garde CI anti-pistage (l'enregistreur rrweb ne peut pas revenir).

---

## 6. Proposition d'intervention n°1 — la galerie privée

**Ce que je propose de construire** (après votre validation, sans toucher au reste) :

Une page privée `?galerie` (derrière le HTTP Basic), qui affiche **de vrais aperçus**,
regroupés en 6 familles, avec un statut par écran :

`Fonctionnel ✓` · `Incomplet ◐` · `Dépend du backend 🔒` · `Inaccessible ⊘` · `Non testé ?`

**Choix technique décisif — et c'est ce qui distingue une vraie galerie d'une maquette :**

Chaque vignette est **le composant réel**, rendu dans un cadre réduit (iframe
`srcdoc` sur la même origine, ou `transform: scale()` dans un conteneur), **piloté par
le vrai store**. Cliquer sur « Ouvrir » déclenche **la vraie action** (`setPanel`,
`setHorsLoge`, `setConstellation`…) : on arrive sur l'écran réel, pas sur une copie.

Conséquence importante : **je n'écris aucun écran.** La galerie est un index ; elle
n'a de contenu que ce que l'application contient déjà. Si un écran est vide, la
vignette est vide — et c'est l'information.

**Ce que je ne ferai pas dans cette intervention** : aucune modification de `src/`
en dehors du nouveau composant et de sa route. Les 56 tests doivent rester verts.

---

## 7. Ce que j'attends de vous avant d'écrire une ligne

1. **Validation de l'intervention n°1** (galerie) — périmètre ci-dessus.
2. **Accès Supabase** : URL du projet + clé `anon` **publiques**, à poser comme
   variables d'environnement. Je ne les mettrai jamais dans Git. (Aucun secret.)
3. **Décision sur le proxy OAuth** : neutralisation explicite (ma recommandation) ou
   remplacement direct par Supabase Auth natif.
4. **Confirmation** que le 25 décembre peut être un événement **privé par lien**
   (pas d'inscription publique ouverte) — c'est le chemin le plus sûr et il tient en 17 jours.

---

*Une identité. Tout est lié.*
*Aucune fonctionnalité non sécurisée ne sera publiée pour tenir une date.*
