# Déploiement Cloudflare — paramètres exacts

> État : `main` à `d88e9e2` (PR #1 fusionnée). Build validé depuis un clone propre.
> **Préproduction** : aucune inscription réelle n'est ouverte.

---

## 1. Le défaut de sécurité qui a été corrigé avant tout le reste

`index.html` contenait, **depuis le commit initial**, deux scripts d'instrumentation
de la plateforme de génération :

| Script | Ce qu'il faisait |
|---|---|
| `data-arena-recording` | enregistreur **rrweb** : clics, frappe (hors champs de saisie), mouvements de souris, enregistrement du DOM, envoi à un CDN tiers |
| `data-arena-views` | POST vers `designarena.ai` avec l'identifiant du visiteur |

**6 305 octets**, présents dans `dist/`. En production, ils auraient enregistré les
sessions des visiteurs de `lemondeaime.com` et transmis leurs interactions à un tiers.

**Retirés.** Vérification : le build ne contient plus aucune occurrence de `arena`,
`designarena` ou `rrweb`. Le README et la CI locale ne le signalent plus comme risque.

---

## 2. Paramètres Cloudflare Pages

Créer le projet : **Cloudflare Dashboard → Workers & Pages → Create → Pages →
Connect to Git**. Puis :

| Champ | Valeur exacte |
|---|---|
| Repository | `mattmezstitchlab/lemondeaimeok` |
| Branch | `main` |
| Framework preset | **None** |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | *(vide)* — laisser vide, pas `/` |
| Node version | `22` via la variable `NODE_VERSION` |

Commandes validées sur un clone propre : `npm ci` puis `npm run build` → **6,8 s**.

### Variables d'environnement

**Settings → Environment variables.** En préproduction, deux suffisent.

| Nom | Valeur | Environnements |
|---|---|---|
| `NODE_VERSION` | `22` | Production + Preview |
| `VITE_AIME_DEPLOYMENT` | `preproduction` | Production + Preview |

**Ne pas** renseigner `VITE_SUPABASE_URL` ni `VITE_SUPABASE_ANON_KEY` avant que
Supabase existe : l'application vaut `supabase = null` et reste entièrement locale.
C'est ce qui rend cette avant-première déployable dès maintenant.

### ⚠️ La règle qui évite une fuite de clé

`vite.config.ts` réinjecte dans le bundle **toute** variable préfixée `VITE_` ou
`NEXT_PUBLIC_` (via `define`). Une clé secrète ainsi nommée serait **publiée en
clair** dans le JavaScript téléchargé par les visiteurs.

| Interdit dans le projet Pages | Autorisé, côté serveur uniquement |
|---|---|
| `VITE_SUPABASE_SERVICE_ROLE_KEY` | `SUPABASE_SERVICE_ROLE_KEY` (dans un Worker) |
| `VITE_STRIPE_SECRET_KEY` | `STRIPE_SECRET_KEY` (dans un Worker) |
| `NEXT_PUBLIC_*_SECRET` | tout secret d'envoi d'e-mail |

`VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` sont, eux, conçus pour être publics.
La sécurité repose alors **entièrement sur les règles RLS** de Supabase : sans elles,
la clé `anon` laisse lire les données de tous les utilisateurs. RLS = préalable absolu
à l'ouverture des inscriptions.

---

## 3. Domaine `lemondeaime.com`

1. La zone `lemondeaime.com` doit être hébergée chez Cloudflare (serveurs de noms à
   remplacer chez le registrar).
2. Pages → projet → **Custom domains → Add** → `lemondeaime.com`.
3. Ajouter **`www.lemondeaime.com`** : Cloudflare redirige vers l'apex, et
   `_redirects` le garantit aussi si la redirection de zone est désactivée.
4. SSL/TLS → mode **Full (strict)**. Le certificat est émis automatiquement.

---

## 4. Ce que le dépôt applique

| Fichier | Effet |
|---|---|
| `public/_headers` | CSP stricte `script-src 'self'`, sans `unsafe-inline` ni `unsafe-eval` ; `X-Frame-Options: SAMEORIGIN` ; `nosniff` ; `Referrer-Policy` ; `Permissions-Policy` (caméra et micro fermés) ; cache : assets immuables, `index.html` jamais mis en cache |
| `public/_redirects` | repli SPA `/* → /index.html 200` ; **`/api/* → 404`** ; `www` → apex |
| `public/robots.txt` | avant-première non indexée |
| `wrangler.toml` | environnements production/préproduction, **aucun secret** |

### Pourquoi la CSP est si stricte (et pourquoi c'est vérifié)

- **`script-src 'self'`** : `index.html` ne contient **aucun** script inline — vérifié.
  Un script injecté ne peut donc pas s'exécuter.
- **Pas de `unsafe-eval`** : le bundle contient un `new Function` (polyfill
  `setImmediate` de JSZip). Il n'est appelé que si on lui passe une **chaîne**, ce que
  ce code ne fait jamais. **Prouvé** par le parcours `securite-csp`, qui simule une CSP
  sans `unsafe-eval` et vérifie que l'export d'archive fonctionne encore.
  → Si l'export d'archive casse un jour, regarder de ce côté **avant** d'ouvrir
  `unsafe-eval`.

---

## 5. Ouverture réelle : les trois gestes à faire le jour venu

1. Retirer les lignes `Disallow` de `public/robots.txt` (ou supprimer le fichier).
2. Renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.
3. **Activer les règles RLS** sur toutes les tables Supabase, puis vérifier avec la
   clé `anon` qu'un utilisateur ne lit pas les données d'un autre.

---

## 6. Backend : ce qui n'est pas déployé, et pourquoi

`api/*.js` est écrit en style **Vercel/Netlify** (`export default async function
handler(req, res)`). **Ces fichiers ne s'exécutent pas sur Cloudflare Pages.** Ils ne
sont pas déployés — et `_redirects` répond 404 sur `/api/*` pour que l'application ne
reçoive pas du HTML là où elle attend du JSON.

Pour les activer, il faudra les porter en Workers (`fetch(request, env)`) :

| Fonction | Fichier | Dépend de |
|---|---|---|
| Synchronisation multi-appareils | `api/workspace.js` | Supabase + RLS |
| Partage d'un moment (`?m=`) | `api/share.js` | table `hl_shared` |
| Mini-site mariage (`?site=`) | `api/minisite.js` | table `hl_minisites` |
| Aperçu par rôle | `api/preview.js` | table `hl_previews` |
| Transmissions Forever | `api/forever.js` | table `hl_legacies` |
| Espaces partagés / position | `api/space.js` | `hl_spaces`, `hl_space_locs` |
| Envoi de médias lourds | `api/upload.js` | Supabase Storage |
| Itinéraire calculé | `api/ride.js` | table + service de routage |
| Connexion Google | `src/lib/googleAuth.ts` | provider Supabase Auth |

**Authentification à venir** : `src/lib/supabase.ts` crée déjà le client si — et
seulement si — l'URL et la clé `anon` existent ; sinon il vaut `null`. C'est le point
d'accroche unique du futur système d'authentification : aucune autre surface à toucher.

---

## 7. Points d'attention (signalés, non modifiés)

- **Poids du site : 26 Mo**, dont ~24 Mo d'images de démonstration (`dist/demo` 17 Mo,
  `dist/dream` 7,4 Mo). Sous la limite Cloudflare (25 Mo par fichier — le plus gros
  fichier fait 2,9 Mo), mais le premier chargement peut être lent sur mobile. Ces
  images ne sont chargées **que** dans les données de démonstration, pas au démarrage.
  Les compresser ou les sortir du dépôt serait un chantier séparé.
- **`api/ride.js`** dépend d'un service de routage externe. Le moteur de trajets
  « simulés » du client, lui, reste annoncé comme estimé et fonctionne sans réseau.
- **Aucun workflow CI** dans le dépôt : le jeton de cette session n'a pas la permission
  `workflows` de GitHub. Les 56 vérifications sont donc lancées **localement**
  (`npm run verify`). Si vous voulez la CI, ajoutez le fichier depuis un compte ayant
  cette permission, ou accordez-la à l'application GitHub.

---

## 8. Validation faite depuis un clone propre de `main`

```
git clone → npm ci (0) → npm run build (6,8 s) → npm run verify → 56/56
dist/ : _headers, _redirects, _routes.json, robots.txt, assets/, index.html, sw.js
pistage : aucune occurrence de designarena / rrweb
```

*Une identité. Tout est lié.*
