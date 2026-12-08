# HORS LOGE — Le moteur du temps

> *Le temps n’est plus une mesure. C’est un espace.*  
> Horloge universelle, causalité, mémoire et temps partagé.

**HORS LOGE** est une expérience interactive qui reconfigure notre rapport au temps.  
Ce n’est pas un calendrier. Ce n’est pas un agenda. C’est un espace dans lequel on se déplace, on place des moments, on tisse des relations, on se souvient et on partage.

La bande-son porte le nom **LE MONDE AIME**.

## Philosophie (AIME)

- **Simplicité** dans l’expérience, **complexité** dans le moteur.
- **Évidence** : le cadran est le geste principal.
- **Causalité** : chaque élément a une source unique et des relations.
- **Émotion** et **intemporalité**.
- **Utilité réelle** : chaque interaction a une raison d’exister.
- La technologie sert l’œuvre, elle ne la précède pas.

## Architecture

- **Cadran universel** : navigation continue des secondes à la vie (SECOND → LIFE).
- **Anneaux** : Moments, Projets, Événements, Personnes, Déplacement…
- **Mémoire vivante** et historique des modifications.
- **Monde** : carte intégrée, lieux, trajets, présence.
- **Bande-son** : cues temporels, playlists, ambiances, interventions live.
- **Univers** : Vie / Mariage (avec Dream, Forever, capsules, livre…).
- **Création naturelle** : barre de commande + NLP (« Rendez-vous vendredi à 14 heures »).
- **Partage et synchronisation** (espaces, propositions, comptes).

## Stack

- React 19 + TypeScript + Vite
- Zustand (état)
- Tailwind CSS 4 + Framer Motion
- Supabase (sync optionnelle)
- Design system multi-thèmes (Horlogerie, Astronomique, Minimaliste, Organique…)

## Démarrage

```bash
npm install
npm run dev
```

## Principes de contribution

1. Préserver la métaphore du temps-espace.
2. Ne jamais dupliquer une information.
3. Rendre les conséquences d’une modification visibles et humaines.
4. Privilégier le geste direct sur le cadran.
5. Garder la complexité dans le moteur.

---

*Une identité. Tout est lié.*  
*La complexité dans le moteur. La simplicité dans l’expérience. L’émotion dans la création.*

## Vérifier avant de livrer

```bash
npm run verify
```

Construit l’application puis rejoue **trois parcours** — les trois temps de la doctrine.
**56 vérifications, aucune erreur console attendue.**

| Parcours | Ce qu’il vérifie |
|---|---|
| `npm run verify:memoire` | personnes, liens réciproques et privés, générations, constellation, étendue des vies |
| `npm run verify:vivre` | vécu déclaré, risque assumé puis réexaminé, fiche A4 du Jour J, empreinte juste et fausse, livre composé, dossier de transmission relu |
| `npm run verify:preparer` | 10 échelles, 10 dimensions, 15 panneaux, mini-site, salon, import ICS, causalité, historique réversible |
| `npm run verify:csp` | l’export d’archive survit sans `unsafe-eval` : la CSP stricte ne casse rien |

Les parcours vivent dans `preview/parcours/`. Ils ont besoin de `jsdom`, qui n’est **pas**
une dépendance du projet : le harnais l’emprunte là où il se trouve. La commande échoue
(non-zéro) si une vérification tombe.

---

## Déploiement — Cloudflare Pages

L’application est **une page unique** (`?p=`, `?site=`, `#`), 100 % statique :
elle fonctionne sans aucune variable d’environnement. C’est ce qui permet de déployer
la préproduction dès maintenant, avant que le backend existe.

### Paramètres exacts du projet Cloudflare

| Champ Cloudflare | Valeur |
|---|---|
| Type de projet | **Pages** → *Connect to Git* |
| Dépôt | `mattmezstitchlab/lemondeaimeok` |
| Branche de production | `main` |
| Framework preset | **Aucun** (ou *Vite*, revient au même) |
| Commande de build | `npm run build` |
| Répertoire de sortie | `dist` |
| Version de Node | `22` (variable `NODE_VERSION=22`) |
| Répertoire racine | `/` |

> `wrangler.toml` est présent pour les déploiements en ligne de commande
> (`npx wrangler pages deploy dist --project-name aime`) et pour fixer
> `VITE_AIME_DEPLOYMENT=preproduction`. Il ne contient **aucun secret**.

### Variables d’environnement

À poser dans **Settings → Environment variables**, séparément pour
*Production* et *Preview*. Laisser vide tant que Supabase n’est pas commandé.

| Variable | Portée | Valeur |
|---|---|---|
| `NODE_VERSION` | build | `22` |
| `VITE_AIME_DEPLOYMENT` | build | `preproduction` |
| `VITE_SUPABASE_URL` | build | *(vide pour l’instant)* |
| `VITE_SUPABASE_ANON_KEY` | build | *(vide pour l’instant)* |

**⚠️ Règle de sécurité, sans exception.** `vite.config.ts` réinjecte dans le bundle
toute variable préfixée `VITE_` ou `NEXT_PUBLIC_` (via `define`). Une clé secrète
ainsi nommée serait **publiée en clair** dans le JavaScript.

- `VITE_*` et `NEXT_PUBLIC_*` → publiques par construction. Ne jamais y mettre de secret.
- `SUPABASE_SERVICE_ROLE_KEY` (contourne toutes les règles RLS) et toute clé de
  paiement ou d’envoi d’e-mail → **exclusivement côté serveur**, dans un Worker,
  jamais dans le projet Pages.

Un modèle commenté est fourni : `.env.example`. `.env*` est exclu par `.gitignore`.

### Domaine `lemondeaime.com`

1. Cloudflare → **Pages → aime → Custom domains → Add** : `lemondeaime.com`.
2. Ajouter aussi `www.lemondeaime.com` ; Cloudflare redirige vers l’apex
   (`_redirects` le garantit même si la redirection de zone est désactivée).
3. La zone `lemondeaime.com` doit être hébergée chez Cloudflare : les serveurs de
   noms fournis par Cloudflare se remplacent chez le registrar du domaine.
4. Attendre l’émission du certificat SSL (automatique, quelques minutes).
5. SSL/TLS → mode **Full (strict)**.

### Ce que `public/_headers` applique

- **CSP stricte** : `script-src 'self'` — aucun script inline n’existe dans
  `index.html`, donc aucune injection ne peut s’exécuter. Les origines ouvertes
  sont nommées une par une (cartes OpenStreetMap, météo Open-Meteo, Supabase,
  lecteurs Spotify/Apple/Deezer/YouTube-nocookie, Google Fonts).
- `X-Frame-Options: SAMEORIGIN`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`
  (géolocalisation pour vous seul, caméra et micro fermés).
- Assets versionnés immuables, `index.html` jamais mis en cache (sinon une mise à
  jour reste invisible).

### Avant-première : aucune inscription réelle

`public/robots.txt` demande aux moteurs de ne pas indexer le site. **Retirer les
deux lignes `Disallow` et supprimer ce `robots.txt`** le jour de l’ouverture réelle.
Aucun formulaire d’inscription n’est actif : sans Supabase, l’application
fonctionne uniquement dans le stockage du navigateur.

### Ce qui n’est pas encore déployable (backend)

Les fichiers `api/*.js` sont écrits dans le style **Vercel/Netlify**
(`export default async function handler(req, res)`). **Ils ne s’exécutent pas sur
Cloudflare Pages tel quel** — c’est volontaire : ils ne sont pas déployés.

Il faudra les porter en Workers (API `fetch(request, env)`) et fournir :

| Fonction | Fichier | Dépend de |
|---|---|---|
| Synchronisation multi-appareils | `api/workspace.js` | Supabase + RLS |
| Partage d’un moment (`?m=`) | `api/share.js` | table `hl_shared` |
| Mini-site mariage (`?site=`) | `api/minisite.js` | table `hl_minisites` |
| Aperçu par rôle | `api/preview.js` | table `hl_previews` |
| Transmissions Forever | `api/forever.js` | table `hl_legacies` |
| Espaces partagés / position | `api/space.js` | `hl_spaces`, `hl_space_locs` |
| Envoi de médias lourds | `api/upload.js` | Supabase Storage |
| Itinéraire calculé | `api/ride.js` | table + service de routage |
| Connexion Google | `src/lib/googleAuth.ts` | provider Supabase Auth |

Tant que ces routes ne sont pas portées, `public/_redirects` répond **404** sur
`/api/*` — sans cette règle, la réécriture SPA renverrait du HTML et l’application
croirait parler à un serveur. L’application traite l’échec comme « fonction
indisponible » et reste entièrement locale : rien n’est présenté comme actif.

Les règles **RLS** (isolation par utilisateur) de Supabase sont la condition
**préalable** à toute ouverture des inscriptions : la clé `anon` est publique par
conception, seul le RLS empêche un visiteur de lire les données d’un autre.

### Authentification à venir

`src/lib/supabase.ts` crée déjà le client si — et seulement si — l’URL et la clé
`anon` sont fournies ; sinon il vaut `null` et l’application reste locale. Le futur
système d’authentification (Google via Supabase, ou autre) se branchera sur ce
point unique, sans toucher aux autres surfaces.

---

*Préproduction — aucune inscription réelle n’est ouverte.*
