# Structure de travail — HORS LOGE × TIMY

> Préparée le 8 décembre 2026. **Aucune fusion n'a été effectuée.**
> Les deux projets sont étudiés **indépendamment**, chacun dans sa bulle.

---

## Principe

```
/hors-loge/          ← le dépôt existant, intact (source de vérité)
/timy/               ← l'archive ZIP à venir, isolée, non exécutée
/_commun/            ← le vocabulaire partagé (comparaison seulement)
_RAPPORTS/           ← les comptes rendus d'observation
```

Trois règles :

1. **On n'importe pas.** TIMY entre comme archive décompressée, jamais comme dépendance.
2. **On ne mélange pas les états.** Chaque projet garde son store, ses types, ses moteurs.
3. **On compare au niveau des concepts**, pas du code — d'où `_commun/`.

---

## 1. HORS LOGE — état des lieux

| | |
|---|---|
| **Emplacement** | `/home/user/lemondeaimeok` (dépôt GitHub `mattmezstitchlab/lemondeaimeok`) |
| **Branche de travail** | `arena/00cec8d6-lemondeaimeok` (partie de `efe509c`) |
| **Stack** | React 19 · TypeScript · Vite 7 · Zustand 5 · Tailwind 4 · Framer Motion 12 |
| **Taille** | 11 199 lignes de TS/TSX · 77 fichiers source · 57 Mo d'assets |
| **Statut** | ✅ Compile, ✅ s'exécute, ✅ navigable en aperçu |
| **Backend** | Vercel serverless (`api/*.js`) + Supabase — **absent de l'aperçu local** (remplacé par un shim mémoire) |

**Lancement local :**
```bash
npm install
node preview/dev.mjs        # ← Vite + shim /api en mémoire
# ou, sans backend :
npm run dev                 # ← l'app démarre, les données de démo ne se chargent pas
```

**Corrections techniques appliquées** (minimales, documentées dans `CORRECTIONS.md`) : 4 imports manquants + 1 déstructuration erronée. Aucune modification de logique, de design ou de donnée.

---

## 2. TIMY — emplacement réservé

L'archive n'est pas encore arrivée. À réception :

```
/timy/
├── SOURCE/            ← archive décompressée telle quelle
├── META/
│   ├── ARCHIVE.md     ← nom du fichier, date, empreinte SHA-256
│   └── INVENTAIRE.md  ← arborescence, stack, dépendances, points d'entrée
└── NOTES/
    └── OBSERVATION.md ← GENESIS (88 chapitres), ROSACE, POINTZERO,
                          représentations temporelles, causalité, AI · + · ME
```

**Contrôles à effectuer à l'ouverture :**
- Ne pas lancer `npm install` dans un dossier partagé avec HORS LOGE (versions React/Tailwind potentiellement incompatibles).
- Vérifier si TIMY est statique (HTML/JS unique), Vite, Next, ou autre — cela détermine la stratégie de lecture.
- Extraire les **seuls moteurs** d'abord (le code de calcul), l'interface ensuite.

---

## 3. `_commun/` — le vocabulaire de comparaison

Un fichier par axe. Chaque axe reçoit, pour chaque projet : *ce qui existe*, *sous quelle forme*, *à quel degré de finition*, *le nom exact dans le code*.

| Axe | HORS LOGE (existant) | TIMY (à remplir) |
|---|---|---|
| Temps-espace | `src/lib/scales.ts` — 10 échelles SECOND→LIFE | ? |
| Représentation | `src/components/Dial.tsx` — cadran + anneaux SVG | ROSACE ? |
| Causalité | `src/lib/engine.ts` — `planMove`, `chain`, `findConflicts` | système de causalité ? |
| Mémoire | `src/lib/forever.ts` — `memoriesOf`, capsules, livre | GENESIS 88 chapitres |
| Point zéro | `settings.birthYear` + échelle « Vie » (partiel) | POINTZERO |
| Interface | cadran central + rail latéral + panneaux | AI · + · ME |
| Émotion | thèmes, ciel, bande-son, film | ? |

> Remplir la colonne TIMY **uniquement après lecture du code**, jamais d'après la description.

---

## 4. Ordre de travail proposé (à votre validation)

1. **Maintenant** — navigation HORS LOGE + rapport d'observation (fait).
2. **À réception TIMY** — inventaire isolé, sans exécution.
3. **Comparaison** — un tableau par axe dans `_commun/`, avec des exemples de code cités.
4. **Décision** — vous choisissez, axe par axe, quel acquis garder. Aucune ligne de code n'est écrite avant cette étape.
5. **Convergence** — seulement ensuite, et sur une branche dédiée.

---

## 5. Ce que la convergence exigera (constaté dès maintenant)

- **Un modèle de temps commun.** HORS LOGE travaille en `number` (epoch ms) + fuseau IANA. Si TIMY utilise des cycles, des degrés ou un point zéro absolu, il faudra une couche de conversion explicite — pas un remplacement.
- **Un modèle de données unique pour la mémoire.** HORS LOGE a `Moment.media[]` + `ForeverCfg.capsules[]` + `Book.chapters[]`. GENESIS a 88 chapitres : chapitres ≠ moments. Il faut décider si un chapitre *contient* des moments ou s'il est *un* moment d'une autre nature.
- **Deux moteurs de causalité ne cohabitent pas.** `planMove` produit des `Proposal` avec des `Change` typés. Le moteur de TIMY produit probablement une autre forme. Il faudra choisir un format pivot.
- **Le design system devra être centralisé avant toute fusion.** Voir le rapport : 215 couleurs distinctes codées en dur contre 18 variables CSS. Fusionner deux interfaces sur cette base multiplierait la dette.
- **L'interface AI · + · ME et le cadran sont deux gestes différents.** Ils peuvent coexister (le cadran comme espace, l'interface comme intention) mais pas se superposer sans décision explicite.
- **Le backend.** HORS LOGE dépend de Supabase (17 tables). TIMY a probablement un stockage local. La convergence doit trancher : sync partagée ou deux silos.
