# Transmission infrastructure — AIME / Cloudflare Workers

Décision du 8 décembre 2026, après l'audit de l'agent Cloudflare et la consolidation Arena.
Base : `d88e9e2b25f2b08f3c95ab00a7a3514f5aaa4d1a` (main, PR #1). Arena annonce 56 vérifications locales réussies sur cette base. Ces résultats ne sont pas un test de la présente PR.

## Périmètre

- Un seul Worker nommé `aime-officiel`, Workers + Static Assets.
- Supabase reste la cible pour Auth, Postgres, RLS, Realtime et Storage. Aucun service Supabase n'a été créé ni connecté par cette PR.
- Aucun changement dans src/, api/, les tests existants ou le design.
- Retrait de public/_redirects et public/_routes.json (configuration Pages).
- Les routes /api et /api/* passent en priorité par un Worker minimal : JSON 404, sans cache. Pas d'API métier active.
- Les autres requêtes utilisent les assets et le repli SPA. Les en-têtes statiques restent dans public/_headers.
- Les URL de versions supplémentaires sont désactivées (preview_urls=false), pour réduire les surfaces publiques. L'URL workers.dev principale nécessite une protection Access réelle.
- Aucun domaine, DNS, ancien Worker, compte, base ou secret modifié.

## Workers Builds

Compte : celui qui détient lemondeaime.com (à confirmer dans le dashboard).
Dépôt : mattmezstitchlab/lemondeaimeok. Branche : main APRÈS fusion autorisée.
Nom : aime-officiel. Racine : racine du dépôt.
Build : npm run build. Déploiement : npx wrangler deploy.
Variables de BUILD : NODE_VERSION=22, VITE_AIME_DEPLOYMENT=preproduction.
Ne pas définir VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_GOOGLE_CLIENT_ID ni VITE_GOOGLE_AUTH_PROXY pendant cette préproduction.
Ne jamais placer de secrets dans VITE_* ou NEXT_PUBLIC_*.
Configurer Cloudflare Access sur ce Worker uniquement, idéalement avant le premier déploiement public ; sinon utiliser une procédure de déploiement protégée validée par l'administrateur. Le robots.txt n'est pas une protection.
Ne pas rattacher lemondeaime.com ni www pour l'instant.

## Vérifications avant publication

1. npm ci ; npm run build ; npm run verify (jsdom requis selon le harnais existant).
2. npx wrangler deploy --dry-run (sans déploiement) ; vérifier les assets et la configuration.
3. En environnement protégé, vérifier /, /?site=..., une navigation SPA inconnue, /api, /api/workspace.js et les assets existants.
4. /api et /api/* : JSON 404, no-store, jamais index.html ; les routes API Vercel restent inactives.
5. Contrôler CSP, en-têtes, export ZIP, cache/service worker, navigation mobile et absence des scripts de pistage Arena.
6. Tester Access avec un navigateur non connecté ; vérifier aussi les URL de version et l'absence de fuite par les anciens raccordements.
7. Avant inscriptions : nouveau contrôle du proxy OAuth hérité (event.origin, state, PKCE), préférer Supabase Auth natif, RLS et tests inter-comptes, stockage privé, portage des API, puis e-mails transactionnels via un prestataire existant.

## Limites / décisions

- La redirection www vers l'apex sera configurée lors du futur rattachement de domaine, pas aujourd'hui.
- Le Worker n'est pas un backend métier. L'authentification, les mini-sites distants, les archives partagées et les inscriptions ne sont pas activés.
- CI GitHub, optimisation des images, choix exact du service d'e-mail et portage des API restent à traiter.
- Ne pas activer Email Routing ni modifier MX/DKIM, anciens Workers ou zones DNS.
- Le service worker existant conserve des caches locaux : à réexaminer avant d'accueillir des données personnelles et lors des tests Access.
- L'agent Cloudflare a indiqué ne pas avoir accès en écriture à GitHub, Workers Builds et Zero Trust. L'intégration et l'activation Access nécessitent une intervention autorisée dans le dashboard.
- Cette PR ne prétend pas avoir exécuté le build ou les 56 tests. Validation nécessaire avant merge.
