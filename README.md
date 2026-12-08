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

## Déploiement — Cloudflare Workers + Static Assets

Préproduction locale, sans inscription réelle ni backend métier actif.
Le projet Cloudflare unique est `aime-officiel`. La procédure Pages précédente est remplacée par Workers + Static Assets.

| Paramètre | Valeur |
|---|---|
| Dépôt | mattmezstitchlab/lemondeaimeok |
| Branche de déploiement | main (après validation) |
| Répertoire | racine du dépôt |
| Build | npm run build |
| Déploiement | npx wrangler deploy |
| Assets | dist |
| Variables de build | NODE_VERSION=22, VITE_AIME_DEPLOYMENT=preproduction |

Les variables VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY restent vides en préproduction. Ne pas configurer l'ancien proxy Google (VITE_GOOGLE_CLIENT_ID et VITE_GOOGLE_AUTH_PROXY). Aucune clé secrète dans VITE_* ou NEXT_PUBLIC_ : elles sont intégrées au JavaScript public.

Le Worker minimal renvoie un JSON 404 pour /api et /api/*. Les fichiers api/*.js au format Vercel/Netlify ne sont pas encore portés. Le reste est servi depuis dist, avec repli SPA. public/_headers et public/robots.txt sont conservés ; robots.txt ne protège pas l'accès.

La préproduction est protégée par HTTP Basic sur HTTPS, sans activation Zero Trust. Toutes les requêtes passent par le Worker ; sans secrets ou identifiants valides, le serveur répond 401. Créer PREPROD_USER et PREPROD_PASS comme secrets d'exécution dans Cloudflare (jamais dans Git ni VITE_*). Utiliser un mot de passe aléatoire long. Ne pas partager de données personnelles réelles ; le service worker et le stockage local peuvent conserver des copies après accès autorisé. Aucune modification du domaine principal ou des anciens projets. Supabase reste le backend cible, avec RLS et tests d'isolation obligatoires avant les inscriptions.

Voir [la transmission infrastructure](_TRAVAIL/CLOUDFLARE-WORKERS.md) pour les vérifications, limites et étapes manuelles.
