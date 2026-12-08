# HORS LOGE — reprise dans Arena

**L'application tourne dans l'aperçu.** Elle est servie par Vite depuis `src/` : c'est le code du dépôt, pas une imitation.

---

## Ouvrir l'application

Le serveur `preview/dev.mjs` est lancé et écoute sur le port **5173**.
L'aperçu apparaît dans votre navigateur sous le nom **HORS LOGE**.

Sans lui, l'application démarre mais affiche « Hors connexion : la démonstration n'a pas pu être chargée ».
C'est normal : le dépôt d'origine dépend d'un backend Supabase (dossier `api/`) qui n'est pas dans l'environnement.
`preview/api-shim.mjs` reproduit ce backend **en mémoire** pour que la démonstration s'installe réellement.

```bash
node preview/dev.mjs      # ← ce qui tourne
```

---

## Par où commencer

| Geste | Ce que vous verrez |
|---|---|
| la molette / `+` `-` | **zoom à travers les 10 échelles** — de la seconde à la vie. C'est le geste fondateur. |
| la barre `Seconde · Minute · Heure · … · Vie` | saut direct d'échelle |
| clic sur un anneau (rail → **Anneaux**) | activer/désactiver les couches : moments, projets, personnes, budget, soundtrack… |
| `n` ou **Nouveau moment** | créer un moment, puis le **déplacer** — la cascade de conséquences s'affiche avant validation |
| `/` ou **Rechercher** | écrire « rendez-vous vendredi à 14 heures » : le langage naturel est compris |
| rail → **Mode Mariage** | le mariage fictif complet (26/06/27) : 17 anneaux, budget, plan, soundtrack, Jour J |
| rail → **Soundtrack** | la partition du jour, les négociations mariés/artistes, les lecteurs officiels |
| rail → **Jour J** | le mode LIVE en simulation horaire |
| `Ctrl+Z` / `Ctrl+Shift+Z` | l'historique annule/rétablit réellement |
| **Réglages → Apparence** | 6 thèmes, 6 langues |

---

## Les trois documents

| Fichier | Contenu |
|---|---|
| **`_TRAVAIL/RAPPORT-HORSLOGE.md`** | Le rapport demandé : ce qui marche, ce qui manque, les composants réutilisables, la qualité du design system, les anomalies, les conditions de convergence. |
| **`_TRAVAIL/CORRECTIONS.md`** | Les 5 corrections minimales appliquées (5 lignes) et tout ce que l'aperçu local ne peut pas faire. |
| **`_TRAVAIL/CONTINUITE-HORSLOGE-TIMY.md`** | L'architecture de travail pour étudier les deux projets indépendamment. |

Pour la comparaison future : `_TRAVAIL/_commun/axes.md` (8 axes, colonne TIMY vide).
Pour TIMY : `_TRAVAIL/timy/` (réservé, vide, avec le protocole d'ouverture).

---

## Ce qui a été corrigé, en une phrase

Cinq réparations seulement — quatre imports manquants qui faisaient planter trois écrans, et une déstructuration qui vidait la page Forever.
Aucune autre ligne de `src/` n'a été touchée. `git diff --stat src/` le confirme : **5 insertions, 2 remplacements**.

Rien n'a été poussé sur `main`, ni ailleurs qu'à cette branche de session. Aucun déploiement.

---

## Les limites, dites franchement

- **Pas de rendu visuel vérifié par capture d'écran.** Aucun navigateur graphique n'a pu être installé ici (bibliothèques système indisponibles). La vérification est structurelle : rendu DOM réel, 10 écrans parcourus, **0 erreur console**. Le cadran affiche bien ses 24 heures, ses labels d'anneaux et son horloge centrale vivante.
- **Tout ce qui exige Supabase ne fonctionne pas** dans l'aperçu : partage, mini-site, aperçu par rôle, espaces, transmissions. Le code existe ; le backend non.
- **Le design system est bon au centre, dispersé à la périphérie** : 18 variables CSS utilisées 746 fois, mais 215 couleurs en dur. Détail dans le rapport, §4.
