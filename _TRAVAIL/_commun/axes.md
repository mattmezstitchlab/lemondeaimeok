# Axes de comparaison — HORS LOGE × TIMY

> Un axe par section. Colonne TIMY remplie **uniquement après lecture de son code**, jamais d'après une description.
> Une cellule vide n'est pas un oubli : c'est une observation qui n'a pas encore été faite.

---

## A1 · Modèle de temps

| | HORS LOGE | TIMY |
|---|---|---|
| Unité de base | `number` — epoch en millisecondes | |
| Fuseaux | noms IANA via `Intl`, `src/lib/tz.ts` | |
| Granularité | 10 échelles : seconde → vie (`scales.ts`) | |
| Représentation | arc sur cercle, angle proportionnel à la durée | |
| Origine | aucune (le temps est absolu, le « maintenant » est `Date.now()`) | |
| Point zéro | **absent** — `settings.birthYear` sert seulement de borne à l'échelle « Vie » | |

**Question ouverte :** TIMY a « POINTZERO » — un fait, un invariant, ou un geste ? La réponse change le modèle.

---

## A2 · Représentation temporelle

| | HORS LOGE | TIMY |
|---|---|---|
| Nom | Cadran (+ 17 anneaux) | ROSACE |
| Géométrie | `pt(r,a)`, `arcD`, `wedge` — polaire pur, 0° en haut | |
| Superposition | oui : anneaux de temps (intérieurs) + anneaux de données (extérieurs) | |
| Zoom | continu, 10 crans, interpolation animée | |
| Interactivité | sélection d'anneau, clic sur arc, glisser un moment | |

---

## A3 · Causalité

| | HORS LOGE | TIMY |
|---|---|---|
| Nom | liens + moteur de conséquences | système de causalité |
| Sortie typée | `Proposal { changes: Change[] }` | |
| Typologie | `primary` / `cascade` / `suggested` / `blocked` | |
| Verrouillage | `locked` + `lockedReason` (contrat, personne indisponible) | |
| Validation | l'utilisateur coche/décoche chaque conséquence avant `applyProposal` | |
| Conflits | 5 familles, distinction `hard` / souple | |

**Cette section décidera tout le reste.** Deux moteurs de conséquences ne cohabitent pas : il faut un format pivot.

---

## A4 · Mémoire

| | HORS LOGE | TIMY |
|---|---|---|
| Unités | `Memory` (dérivé des moments) · `Capsule` · `BookChapter` | GENESIS, 88 chapitres |
| Origine de la mémoire | dérivée : `memoriesOf()` lit les médias des moments | |
| Éditorial | oui : chapitres thématiques (`BookTheme`, 9 thèmes) | |
| Scellé temporairement | oui : `Capsule.openAt` + code + PIN | |
| Authenticité | typée : `auth: 'original' \| 'reconstruction' \| 'demo'` | |
| Transmission | `Transmission` (legs à un destinataire, révocable) | |

**Question ouverte :** un chapitre GENESIS *contient* des moments, ou *est* un moment d'une autre nature ?

---

## A5 · Interface et geste

| | HORS LOGE | TIMY |
|---|---|---|
| Geste primaire | **se déplacer** — le cadran est un instrument | AI · + · ME |
| Entrées | cadran, rail latéral, panneaux, barre de commande (`/`) | |
| Création | langage naturel (`nlp.ts`) : « Rendez-vous vendredi à 14 heures » | |
| Modes | vie / mariage / Jour J / Monde / Film / Salon | |
| Périphérie | verre, nuages, halos | |

---

## A6 · Design system

| | HORS LOGE | TIMY |
|---|---|---|
| Nombre de thèmes | 6 | |
| Variables CSS utilisées | 18 rôles, 746 usages | |
| Couleurs en dur | **215 distinctes, 773 occurrences** | |
| Centralisation | bonne au centre, rompue à la périphérie | |
| Animations gouvernées | oui (`.reduce`, `prefers-reduced-motion`) | |
| Accessibilité | focus-visible, `aria-*` abondants, tailles remontées dans `.page` | |

**Constat pour la convergence :** la centralisation est un **prérequis**, pas une conséquence.

---

## A7 · Données et persistance

| | HORS LOGE | TIMY |
|---|---|---|
| Local | `localStorage['horsloge:v1']` (données + réglages + historique + curseur) | |
| Serveur | Supabase, 17 tables `hl_*` (schéma absent du dépôt) | |
| Export | ZIP (`archive.ts`), ICS (`ics.ts`) | |
| Conflits | `changeSeq`, `shareRev`, adoptation de version | |
| Hors-ligne | service worker (prod), fonds de carte et médias mis en cache | |

---

## A8 · Philosophie appliquée

Vérifier, pour chaque principe, s'il se lit **dans le code** — pas dans le README.

| Principe | HORS LOGE | TIMY |
|---|---|---|
| Une identité | Cadran unique, un seul geste, 6 thèmes qui redessinent le même objet | |
| Tout est lié | `Link` + cascade + participants + lieux + musique : tout moment peut en appeler un autre | |
| Complexité dans le moteur | `engine.ts` (360 l.), `preview.ts` (302 l.), `nlp.ts` (296 l.) pour un cadran qui se déplace au doigt | |
| Simplicité dans l'expérience | 4 contrôles visibles : rail, cadran, barre d'échelle, panneau | |
| Émotion dans la création | verre, nuages, ciel réel, cinéma, posters, bande-son | |
