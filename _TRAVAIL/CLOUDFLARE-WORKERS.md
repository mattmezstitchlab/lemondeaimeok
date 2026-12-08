# Transmission infrastructure — AIME / Cloudflare Workers

Décision du 8 décembre 2026, après l'audit de l'agent Cloudflare et la consolidation Arena.
Base : `d88e9e2b25f2b08f3c95ab00a7a3514f5aaa4d1a` (main, PR #1). Arena annonce 56 vérifications locales réussies sur cette base. Ces résultats ne sont pas un test de la présente PR.

## Périmètre

- Un seul Worker nommé `aime-officiel`, Workers + Static Assets.
- Supabase reste la cible pour Auth, Postgres, RLS, Realtime et Storage. Aucun service Supabase n'a été créé ni connecté par cette PR.
- Aucun changement dans src/, api/, les tests existants ou le design.
- Retrait de public/_redirects et public/_routes.json (configuration Pages).
- Toutes les requêtes passent en priorité par le Worker : barrière HTTP Basic, puis JSON 404 pour /api et /api/*. Pas d'API métier active.
- Les autres requêtes utilisent les assets et le repli SPA. Les en-têtes statiques restent dans public/_headers.
- Les URL de versions supplémentaires sont désactivées (preview_urls=false), pour réduire les surfaces publiques. L'URL workers.dev principale est protégée par HTTP Basic sur HTTPS, avec refus par défaut.
- Aucun domaine, DNS, ancien Worker, compte, base ou secret modifié.

## Workers Builds

Compte : celui qui détient lemondeaime.com (à confirmer dans le dashboard).
Dépôt : mattmezstitchlab/lemondeaimeok. Branche : main APRÈS fusion autorisée.
Nom : aime-officiel. Racine : racine du dépôt.
Build : npm run build. Déploiement : npx wrangler deploy.
Variables de BUILD : NODE_VERSION=22, VITE_AIME_DEPLOYMENT=preproduction.
Ne pas définir VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_GOOGLE_CLIENT_ID ni VITE_GOOGLE_AUTH_PROXY pendant cette préproduction.
Ne jamais placer de secrets dans VITE_* ou NEXT_PUBLIC_*.
Créer PREPROD_USER et PREPROD_PASS en secrets d'exécution pour ce Worker uniquement. Aucun secret dans Git ou les variables de build. Sans secrets, le Worker refuse tout accès. Zero Trust n'est pas nécessaire pour cette étape. Le robots.txt n'est pas une protection.
Ne pas rattacher lemondeaime.com ni www pour l'instant.

## Vérifications avant publication

1. npm ci ; npm run build ; npm run verify (jsdom requis selon le harnais existant).
2. npx wrangler deploy --dry-run (sans déploiement) ; vérifier les assets et la configuration.
3. Vérifier sans identifiants et avec identifiants invalides : /, /?site=..., navigation SPA, /api, /api/workspace.js, assets et sw.js doivent répondre 401. Puis rejouer avec les bons identifiants sur HTTPS.
4. Après authentification, /api et /api/* : JSON 404, no-store, jamais index.html ; les routes API Vercel restent inactives.
5. Contrôler CSP, en-têtes, export ZIP, cache/service worker, navigation mobile et absence des scripts de pistage Arena.
6. Tester la barrière HTTP Basic dans une fenêtre privée ; vérifier aussi l'absence d'URL de version et de fuite par d'anciens raccordements.
7. Avant inscriptions : nouveau contrôle du proxy OAuth hérité (event.origin, state, PKCE), préférer Supabase Auth natif, RLS et tests inter-comptes, stockage privé, portage des API, puis e-mails transactionnels via un prestataire existant.

## Limites / décisions

- La redirection www vers l'apex sera configurée lors du futur rattachement de domaine, pas aujourd'hui.
- Le Worker n'est pas un backend métier. L'authentification, les mini-sites distants, les archives partagées et les inscriptions ne sont pas activés.
- CI GitHub, optimisation des images, choix exact du service d'e-mail et portage des API restent à traiter.
- Ne pas activer Email Routing ni modifier MX/DKIM, anciens Workers ou zones DNS.
- Le service worker existant conserve des caches locaux : à réexaminer avant d'accueillir des données personnelles et lors des tests de protection.
- L'agent Cloudflare a indiqué ne pas avoir accès en écriture à GitHub, Workers Builds et Zero Trust. L'intégration GitHub et la saisie des secrets nécessitent une intervention autorisée dans le dashboard.
- Cette PR ne prétend pas avoir exécuté le build ou les 56 tests. Validation nécessaire avant merge.

## Addendum — préproduction privée sans Zero Trust (8 décembre 2026)

Le formulaire Zero Trust Free exige une autorisation de prélèvement en cas de dépassement. Décision : ne pas activer Zero Trust ; barrière HTTP Basic temporaire pour le petit groupe de test privé.

- assets.run_worker_first = true : toutes les requêtes réseau passent par le Worker, y compris les fichiers statiques. Aucun secret ou identifiant invalide => 401. Une fois authentifié, /api et /api/* => JSON 404 ; les autres requêtes sont déléguées aux assets.
- PREPROD_USER (identifiant sans deux-points), PREPROD_PASS (mot de passe aléatoire long, idéalement 32 caractères ou plus) : secrets d'exécution, pas de valeur dans Git. Ne pas utiliser un mot de passe réutilisé. Ne pas transmettre les identifiants dans une URL ni dans le journal.
- Les réponses authentifiées sont private, no-store ; la CSP des assets est préservée. Le Worker retire Authorization avant de transmettre la requête aux assets. Aucun code métier ajouté.
- Le stockage local et le service worker existant peuvent conserver des copies dans le navigateur, malgré no-store. Utiliser un profil privé dédié, fermer la session et effacer les données du site si nécessaire. Aucune donnée personnelle réelle à ce stade. Cette protection réseau ne permet pas de révoquer des copies déjà obtenues.
- Pas de compte individuel ni de révocation individuelle : faire tourner les secrets pour retirer un accès. Ce n'est pas l'authentification AIME et ne convient pas à l'ouverture publique. Ne pas contourner Supabase Auth/RLS pour le lancement.
- Toutes les requêtes réseau comptent désormais dans le quota Workers Free partagé (100 000/jour selon la documentation consultée). Confirmer le plan dans le dashboard ; ne pas passer en Paid. Un dépassement peut rendre le site indisponible.
- 17 tests isolés de la barrière exécutés sous Node 22 et TypeScript strict : absence de secrets, accès refusés, en-têtes invalides, API JSON 404 après authentification, délégation aux assets avec en-têtes préservés. Les assets étaient simulés ; aucun test réel Cloudflare ni build complet de la branche n'est déclaré réussi.
- Avant merge : rejouer npm ci, npm run build, npm run verify et wrangler deploy --dry-run. Après déploiement : vérifier routage, CSP, cache et authentification sur le vrai hostname.
- Documentation : https://developers.cloudflare.com/workers/static-assets/binding/ ; https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
