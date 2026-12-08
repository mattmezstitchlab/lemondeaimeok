# MISSION 01 — LE CADRAN AIME®

> Branche `arena/ed5c9959-lemondeaimeok`. Aucune fusion dans `main`.
> Aucune API, aucun backend, Supabase, Cloudflare ni domaine touché.
> Aucun autre écran modifié. **Aucune fonctionnalité supprimée.**

---

## 0. Ce qui a changé, en une phrase

Le cadran ne borde plus une interface : **il porte ses commandes**. La barre
permanente de dix crans a quitté le bas de l'écran, les catégories ont un nom
posé à la distance de leur anneau, et le centre ne confond plus l'heure réelle
avec la date observée.

---

## 1. Les cinq défauts trouvés, et corrigés

Ils n'étaient pas tous visibles avant de mesurer. Chacun est démontré par une
capture, un test, ou les deux.

### 1.1 Le centre mentait

**Le défaut.** `Dial.tsx` affichait au centre la date **réelle**, en grand :
`fmt(now, …)`. Quand le cadran observait le 14 mars 2025, l'horloge disait bien
18 h 42 — mais le grand texte affichait toujours la date du jour. L'interface
affirmait une chose fausse. C'était exactement ce que le brief interdit :
« Ne confonds jamais l'heure réelle avec la date observée. »

**Correction.** Deux lignes distinctes, chacune nommée :

| Ce qu'on lit | Ce que c'est | Quand |
|---|---|---|
| `19:34` + secondes | l'heure réelle | toujours, elle ne s'arrête jamais |
| `mardi 8 décembre` | la période observée (vient de `scales.ts`) | toujours |
| `Vous observez` | l'état de lecture | seulement hors du présent |
| `mardi 8 décembre` (date du jour) | la date réelle | **seulement** au présent |

Hors du présent, la date du jour **disparaît** : elle serait fausse.

### 1.2 Le centre était une couche posée au-dessus du disque

**Le défaut.** `CenterClock` rendait un `<div>` positionné en absolu **par-dessus**
le SVG. Conséquences réelles, constatées en rendu :

- il ne se mettait pas à l'échelle avec le disque (tailles en pixels) ;
- il débordait du cercle intérieur sur téléphone ;
- il créait un `<button>` **dans** un `<button>` — une erreur de DOM que React
  signalait sans que rien ne la montre.

**Correction.** Le centre est un **groupe SVG** (`components/dial/Center.tsx`).
Il fait partie de la figure : il se met à l'échelle avec elle, il ne peut pas
en sortir, et il se vérifie comme le reste.

### 1.3 La tour d'icônes empilées

**Le défaut.** Les libellés des catégories de données s'empilaient verticalement
**au même angle**, au-dessus du centre. Quatre lignes de texte à l'endroit où
l'on doit lire l'heure. Et sous 44 unités d'épaisseur, l'anneau n'affichait plus
qu'une icône : une catégorie qu'on ne pouvait pas nommer.

**Correction.** Chaque nom est posé **à la distance même de son anneau**, sur
l'axe de six heures, en alternance à gauche et à droite pour que rien ne se
touche. La distance du nom **est** sa signification : plus le texte est loin du
centre, plus l'anneau est extérieur.

### 1.4 La barre permanente de dix crans

**Le défaut.** Une barre `grid-cols-10` au bas de l'écran, plus un curseur ±30
crans, plus deux gros boutons. Permanents, pour des gestes occasionnels.

**Correction.** Trois accès, aucun supprimé :

1. **Une pastille de dimension** dans le cadran, qui nomme la dimension active
   et ouvre un **sélecteur circulaire** — les dix dimensions en anneau, groupées
   en trois registres (court · raconté · une vie).
2. **Les dix dimensions en boutons**, sous le disque : un clic, comme avant.
3. **Une navigation contextuelle** dans la barre de bord : pas à pas, et un
   retour au présent nommé.

La **glissière de date reste sur téléphone** : c'est le seul moyen d'atteindre
une date lointaine au doigt, on ne la retire pas.

### 1.5 Le disque ne prenait pas la place disponible

**Le défaut.** `size = min(w, h) - 6` dans une zone dont on avait soustrait la
barre du haut (118 px) et le pied (environ 90 px) — mais calculée sur `h` plein,
donc jamais assez grande, et plafonnée par la droite à 34 % de largeur.

**Correction.** `lib/dial-ui.ts` calcule la géométrie à partir de la zone réelle.
Le cadran est borné par le plus petit des deux côtés utiles — jamais par un
plafond arbitraire.

---

## 2. Ce qui a été préservé, et comment le savoir

Le brief est catégorique : « Ne supprime aucune fonctionnalité sous prétexte de
simplification graphique. » Voici la vérification, pas la promesse.

| Fonction | État | Preuve |
|---|---|---|
| Les dix dimensions temporelles | intactes, toutes accessibles | 10 boutons nommés + sélecteur circulaire · test |
| Le moteur temporel (`scales.ts`) | un seul changement, de libellé | diff |
| `stepFocus` (pas à pas, heure d'été) | intact, utilisé tel quel | appel direct |
| Le passé, le présent, le futur | accessibles | navigation pas à pas |
| Retour immédiat au présent | 2 chemins (centre, barre de bord) | test |
| Pilule AI · ✦ · ME | **non touchée** | aucun diff |
| Catégories | ni inventées ni réduites | `settings.rings` + `ringMeta` |
| Cliquer un anneau → le mettre en avant | conservé, et étendu à la bande entière | `data-rl` |
| Créer un moment par glisser | intact | non touché |
| Déplacer / redimensionner un moment | intact | non touché |
| La lune, les calendriers secondaires, les jours fériés | conservés | centre |
| Portrait cinématographique | conservé | non touché |

**Un seul écran du produit est modifié : le cadran.** Les panneaux, la pilule,
les pages, les API, le Worker, la galerie hors son nouvel onglet : inchangés.

---

## 3. La galerie privée — ce que le brief exigeait

Nouvel onglet **« Cadran · mission 01 »** (`src/galerie/Cadran.tsx`) :

- **l'écran d'origine**, rendu par le vrai composant, pas par une image ;
- **la proposition actuelle**, à côté ;
- **les commandes déplacées** et leur nouvelle accessibilité, en tableau ;
- **les comportements préservés**, un par un ;
- **les trois formats** : ordinateur, tablette, téléphone ;
- **ce que la mission ne règle pas** — écrit, pas caché.

---

## 4. Les preuves

### 4.1 Tests automatisés — 123/123

```
Mémoire            14/14
Vivre              25/25
Préparer           15/15   (dont les 10 échelles exposées)
CSP                 2/2
Galerie            47/47
Cadran (nouveau)   20/20
─────────────────────────
Total             123/123      aucune erreur console
```

Le parcours `preview/parcours/cadran.cjs` vérifie : l'onglet existe, le
comparatif s'ouvre, les dix dimensions sont présentes et **aucune ajoutée**, le
sélecteur propose exactement dix options avec une seule active, choisir une
dimension **change réellement l'échelle**, les anneaux déclarés sont intacts, la
barre permanente a disparu, et le vrai `Dial` est monté.

### 4.2 Vérification visuelle — les captures

Les rendus qui ont servi à trouver et corriger les défauts sont dans
`_TRAVAIL/captures/` :

| Fichier | Ce qu'il montre |
|---|---|
| `cadran-avant.png` | l'état d'origine : centre vide, tour d'icônes, anneaux vides |
| `cadran-apres-desktop.png` | l'état final, 760 px |
| `cadran-apres-mobile.png` | l'état final, 380 px |
| `cadran-apres-tablette.png` | l'état final, 560 px, échelle Semaine |
| `cadran-selecteur.png` | le sélecteur circulaire ouvert |

### 4.3 Vérification visuelle — ce que les tests ne peuvent pas faire

jsdom **ne calcule pas la mise en page**. Un texte peut déborder d'un disque et
passer tous les tests. J'ai donc rendu le cadran en image, à trois tailles, et je
l'ai regardé. Chaque défaut corrigé au §1 a d'abord été **vu**, pas déduit.

Ce que ces rendus montrent, à l'état final :

- **ordinateur (760 px)** : heure lisible, quatre catégories nommées et alignées
  à leur anneau, rien ne se chevauche ;
- **téléphone (380 px)** : composition identique, plus petite — c'est le but ;
  les quatre noms tiennent sans se toucher ;
- **tablette (560 px)** : la semaine affiche ses sept jours.

### 4.4 Ce qui reste à valider par un humain — et qui ne l'est pas

Je ne peux pas remplacer votre œil. Ce que j'ai vérifié est le rendu d'un
moteur, pas la sensation d'usage :

1. **La cible tactile** de la pastille de dimension mesure 23 unités du disque,
   soit environ 9 mm sur téléphone. C'est au-dessus du minimum, mais c'est à
   confirmer au doigt, pas à la règle.
2. **Le confort de lecture** à 380 px : les tailles sont proportionnelles, donc
   cohérentes, mais « cohérent » n'est pas « confortable ».
3. **La transition** entre deux dimensions (fondu et zoom) : elle n'a pas été
   évaluée en mouvement.
4. **Le sélecteur circulaire** sur écran tactile : deux rayons alternés, cela
   tient-il sous le pouce ?

---

## 5. Défauts connus, non corrigés, et pourquoi

| Défaut | Pourquoi il reste | Gravité |
|---|---|---|
| Sur tablette, les libellés de semaine (`SAM 13`) sont rognés au bord du disque | le disque sature sa zone ; cela demande d'ajuster le rayon du bezel, un réglage qui touche toutes les échelles | **moyenne** — lisible, mais pas propre |
| La langue suit celle du navigateur au premier chargement | comportement d'origine, non modifié par cette mission | faible |
| Le sélecteur nomme ses registres en très petit (7,2 unités) | placés au bord, ils manquent de place | faible |
| Sur ordinateur, le cadran est borné par la hauteur de la fenêtre | c'est voulu : il ne doit jamais recouvrir les commandes | — |
| Le bundle a grossi de **+5 Ko gzip** (737 → 742) | les six nouveaux modules du cadran ; c'est le prix du sélecteur et de la légende | faible, mais **il faudra le réduire** (étape 4 du plan) |

---

## 6. Une erreur que je dois signaler

En voulant corriger le chiffre « 79 écrans » de l'inventaire, **j'ai écrit 73**
dans quatre fichiers. C'était faux. Le vrai nombre est **79**, et la galerie le
rend réellement : 79 vignettes, 79 noms distincts.

Mon erreur venait d'un comptage textuel (`grep`) sur un fichier dont la
déclaration `FAMILLES` précède `ECRANS` : ma tranche était vide, et j'ai lu un
compte partiel. J'ai corrigé par une **mesure** — le rendu de la galerie — puis
rétabli 79 partout.

**Conséquence** : le diagnostic du 8 décembre affirmait que « le chiffre 79 est
faux depuis un moment ». Cette affirmation est elle-même fausse. Elle est
corrigée ici. C'est exactement pourquoi la méthode impose de mesurer avant
d'écrire.

Effet de bord assumé : la coquille « assemblbages » de la planche est corrigée
au passage (`assemblages`), puisqu'elle était sur la ligne que je touchais.

---

## 7. Ce que cette mission ne fait pas

Elle ne commence pas la mission 02. Elle ne touche pas :

- la landing (qui n'existe toujours pas) ;
- la lecture par rôle (qui n'existe toujours pas) ;
- `api/` et son portage Cloudflare ;
- l'autorisation serveur ;
- le poids du bundle (737 Ko gzip, inchangé) ;
- la pilule AI · ✦ · ME ;
- aucun autre écran que le cadran.

---

## 8. Fichiers

**Nouveaux**

| Fichier | Rôle |
|---|---|
| `src/lib/dial-ui.ts` | géométrie du cadran, registres, règle d'observation |
| `src/components/dial/Center.tsx` | le centre, dans le disque |
| `src/components/dial/Legende.tsx` | les catégories à la distance de leur anneau |
| `src/components/dial/Selecteur.tsx` | le sélecteur circulaire des dix dimensions |
| `src/components/dial/Dimensions.tsx` | les dix dimensions en boutons |
| `src/components/dial/Voyage.tsx` | navigation contextuelle + retour au présent |
| `src/galerie/Cadran.tsx` | le comparatif avant/après |
| `preview/parcours/cadran.cjs` | 20 vérifications de comportement |

**Modifiés**

| Fichier | Ce qui change |
|---|---|
| `src/App.tsx` | la barre permanente retirée, `Voyage` posé, taille via `cadranGeom` |
| `src/components/Dial.tsx` | centre intégré, légende intégrée, tour d'icônes retirée |
| `src/lib/scales.ts` | **une ligne** : le libellé « heure » échange titre et sous-titre |
| `src/galerie/Galerie.tsx` | un onglet de plus |
| `src/galerie/design/Familles3.tsx` | une coquille |
| `package.json` | `verify:cadran`, intégré à `verify:tout` |

---

## 9. Ce que j'attends de vous

**La validation visuelle.** Ouvrez `?galerie`, onglet **Cadran · mission 01**,
et regardez les trois formats. Ce que je ne peux pas juger :

- la pastille de dimension est-elle assez grosse sous le doigt ?
- le centre est-il lisible sans effort sur votre téléphone ?
- les catégories nommées à leur anneau se lisent-elles « d'un coup d'œil », ou
  faut-il les chercher ?
- le sélecteur circulaire est-il évident, ou faut-il l'expliquer ?

Tant que cet écran n'est pas validé, la mission 02 ne commence pas.

---

*AIME® — Une source. Plusieurs expressions. Du chaos à l'harmonie.*
