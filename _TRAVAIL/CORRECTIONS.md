# Corrections techniques appliquées pour l'aperçu

> Portée : rendre le dépôt existant **exécutable et navigable**.
> Nature : uniquement des réparations de compilation qui provoquaient des **erreurs à l'exécution** (`ReferenceError`).
> Aucune ligne de logique, de design, de donnée ou de contenu n'a été modifiée.

---

## 1. Défauts réels dans le code source (bloquants)

Le dépôt ne compilait pas (`tsc -b` échouait) et, plus grave, certaines vues plantaient à l'ouverture.
Quatre d'entre elles appelaient des fonctions **jamais importées** → `ReferenceError` au premier rendu.

| # | Fichier | Défaut | Correction |
|---|---|---|---|
| 1 | `src/components/DreamCompanion.tsx` | appelle `detectSource()` sans l'importer → plante à l'étape « musique » de la création de mariage | ajout de `import { detectSource } from '../lib/soundtrack'` |
| 2 | `src/components/ForeverCommon.tsx` | appelle `embedOf()` sans l'importer → plante à l'affichage d'une vidéo dans Forever | ajout de `import { embedOf } from '../lib/soundtrack'` |
| 3 | `src/components/MiniSiteViewer.tsx` | appelle `embedOf()` et `SOURCE` sans les importer → plante à l'ouverture d'un mini-site mariage | ajout de `import { SOURCE, embedOf } from '../lib/soundtrack'` |
| 4 | `src/components/Forever.tsx` | déstructure `F.memories` / `F.capsules`, absents du hook `useForever()` (qui expose `mems` et `f`) → la page Forever s'ouvrait toujours **vide** | `F.memories` → `F.mems` · `F.capsules` → `F.f?.capsules` |

**Effet mesuré** : après correction, `tsc -b` passe sans erreur, `npm run build` réussit
(1,58 Mo JS / 79,6 Ko CSS), et un parcours automatisé de 10 écrans (cadran, anneaux,
réglages, mode mariage, soundtrack, mémoire, Forever, salon, jour J, budget, personnes)
ne produit **aucune erreur console**.

---

## 2. Infrastructure d'aperçu (ajoutée, hors application)

Le dépôt d'origine dépend d'un backend serverless (`api/*.js` → Supabase) indisponible localement.
Sans lui, `pull()` échoue, le mode démo ne s'installe pas et l'application affiche
« Hors connexion : la démonstration n'a pas pu être chargée ».

Deux fichiers **nouveaux**, dans `preview/`, jamais importés par l'application :

| Fichier | Rôle |
|---|---|
| `preview/api-shim.mjs` | Reproduit les réponses de `/api/workspace` (GET/POST/DELETE) **en mémoire**, avec le même contrat JSON, le même modèle `seeded` / `template`, et une seule offre de données de démonstration par espace — exactement comme la production. Les autres routes répondent `501` avec un message explicite plutôt que de planter. |
| `preview/dev.mjs` | Serveur Vite + middleware, lié à `0.0.0.0`, hôtes autorisés (nécessaire au proxy d'aperçu). Charge le **code source réel** de `src/`. |

`preview/vite.verify.config.mts` est un outil de diagnostic (bundle IIFE pour test hors navigateur). Il ne sert pas en production.

**Aucun fichier de `src/`, `api/`, `public/` n'a été touché par cette infrastructure.**

---

## 3. Ce qui reste indisponible dans l'aperçu (et pourquoi)

| Fonction | Cause | Conséquence |
|---|---|---|
| Synchronisation multi-appareils | Supabase (clés absentes) | tout reste local au navigateur |
| Partage d'un moment (`?m=`) | `api/share.js` + table `hl_shared` | réponse 501 explicite |
| Mini-site mariage (`?site=`) | `api/minisite.js` + `hl_minisites` | réponse 501 explicite |
| Aperçu par rôle (`api/preview`) | table `hl_previews` | réponse 501 explicite |
| Transmissions Forever (`api/forever`) | table `hl_legacies` | réponse 501 explicite |
| Espaces partagés / position | `hl_spaces`, `hl_space_locs` | réponse 501 explicite |
| Envoi de médias lourds | `api/upload` + Supabase Storage | réponse 501 explicite |
| Connexion Google | `googleAuth.ts` + Supabase | bouton présent, sans effet |
| Météo réelle / itinéraires | appels externes (Open-Meteo, OSRM) | dépend du réseau du navigateur ; repli silencieux sur un ciel schématique |

Tout le reste — cadran, 10 échelles, anneaux, causalité, mémoire, mariage, design system — fonctionne
sans backend, car il vit entièrement dans `src/lib/`.

---

## 4. Aucune publication

Rien n'a été poussé sur `main`, ni sur une autre branche que la branche de session.
Aucune release, aucun déploiement.
