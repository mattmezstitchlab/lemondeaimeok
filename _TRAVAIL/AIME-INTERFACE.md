# AIME — l'interface signature

> `AI · + · ME` — une pilule blanche, centrée en bas. Un seul index pour toute l'application.
> Rien n'a été dupliqué : chaque entrée ouvre une fonctionnalité qui existait déjà.

---

## 1. Ce que j'ai lu avant d'écrire

L'application avait **deux index concurrents** de la même matière :

- la **barre du haut** (`TopBar.tsx`) : 6 à 8 entrées `LIFE_NAV` / `WED_NAV`, plus recherche, compte, météo ;
- le **rail latéral** (`SideRail.tsx`) : ~25 entrées rangées en 6 groupes (`Recherche`, `Cadran`, `Lieux`, `Mariage`, `Vivre`, `Mémoire`, `Réglages`), avec survol, focus, tiroir mobile, raccourcis clavier.

Plus les raccourcis clavier d'`App.tsx`, plus la commande universelle `/` (`CommandBar.tsx`, 25 actions), plus la barre d'échelle des 10 temps. **Cinq façons d'aller au même endroit.**

La faute à ne pas commettre était d'ajouter la pilule comme *sixième* chemin. J'ai donc fait l'inverse : **la pilule devient l'index**, et les deux autres disparaissent.

---

## 2. Le principe : trois régimes de temps, pas trois menus

Une pilule à trois entrées impose de trouver un axe de classement. Le plus évident aurait été fonctionnel (« créer / voir / partager »). Il aurait été faux : il aurait fallu ranger chaque fonctionnalité dans une seule case alors qu'elles touchent toutes les trois.

J'ai cherché un axe **ontologique** — qui répond à la question « d'où vient ce temps ? » :

| | Régime | Ce qu'on y trouve | Pourquoi |
|---|---|---|---|
| **AI** | Le temps qui **nous précède** | Ciel & météo, Conflits, THE WORLD, la carte au centre, Personnes, Carte & lieux, Film, Bande-annonce, Mode LIVE, Jour J | Le soleil, les autres, le monde physique, et ce que le moteur observe. On y vient pour **comprendre**, pas pour décider. |
| **+** | Le temps qu'on **inscrit** | 4 gestes (voir §3) | L'acte unique. Aucun sous-menu, aucune navigation. |
| **ME** | Le temps dont je suis **l'origine** | Anneaux, Soundtrack, Budget, Scénarios, Salon, Mémoire, Forever, Historique, Espaces, Origines, Réglages | Ce qui vient de moi : ce que je vis, ce dont je me souviens, ce qui me définit. |

**« Origines »** mérite un mot : c'est là que vit `settings.birthYear`, la borne de l'échelle « Vie ». Conceptuellement, c'est le point de départ de tout — l'endroit le plus « ME » de l'application. Il n'apparaît pas comme un réglage parmi d'autres, mais comme ce qu'il est : l'origine.

---

## 3. Le « + » ne devait pas être une page

C'est la décision la plus importante. Un `+` qui ouvre un formulaire plein écran aurait été une page de plus, et aurait cassé la métaphore du temps-espace : **on n'inscrit pas un point en quittant le cadran.**

Le `+` ouvre donc une **carte compacte** (430 px), au-dessus de la pilule, avec :

1. **Un champ d'intention** — « Rendez-vous vendredi à 14 heures ». Une proposition apparaît immédiatement sous le champ, prête à être ouverte dans le formulaire existant. `promptfill.ts` ne crée rien : il propose, et `openDraft()` fait le reste.
2. **« Un moment »** — le formulaire complet, celui qui existait déjà.
3. **« Un temps libre »** — le moteur cherche la première plage où personne ne vous attend (`findFreeSlot`), et propose de la poser.
4. **« Ce que vous venez de faire »** — inscrire un instant déjà vécu, la demi-heure qui vient de passer.

La rotation du `+` à 45° en `×` quand un moment est ouvert est le seul mouvement : elle signale qu'**on est en train d'inscrire**.

---

## 4. Ce qui n'a pas été dupliqué

C'est le point de vérification principal.

| Fonctionnalité | Où elle vivait | Où elle est passée |
|---|---|---|
| Recherche (25 actions + langage naturel) | barre du haut + `/` | inchangée ; le « + » y mène aussi |
| Réglages | rail | « ME → Réglages » **et** icône du haut |
| Ciel & temps | rail + raccourci `c` | « AI → Ciel & temps » **et** icône du haut |
| THE WORLD | rail + `W` | « AI → THE WORLD » |
| Conflits | rail | « AI → Conflits » |
| Anneaux | rail | « ME → Anneaux » |
| Budget, Scénarios, Personnes, Carte, Soundtrack, Salon, Jour J, LIVE, Film, Bande-annonce, Mémoire, Forever, Historique, Espaces | rail | « AI » ou « ME », selon leur régime — une seule fois chacun |
| Création de moment | `n` + « Nouveau moment » | « + » ; `n` continue de fonctionner |
| Mode Mariage | Réglages → Données (déjà existant) | inchangé ; la pilule s'adaptait déjà |

**Aucune page n'a été modifiée.** `MomentSheet`, `Panels`, `Settings`, `Wedding`, `Soundtrack`, `Forever`, `World`, `Sky`, `CommandBar` : intacts. La pilule ne fait qu'appeler leurs fonctions d'ouverture existantes (`setPanel`, `openWorld`, `setFilm`…).

Une seule fonctionnalité a été ajoutée à l'état : `findFree`, pour le « temps libre ». Elle réutilise `findFreeSlot` du moteur — **aucun calcul nouveau**.

---

## 5. Les transitions

| Geste | Ce qui se passe |
|---|---|
| clic `AI` / `ME` | la feuille monte de 14 px en ressort (stiffness 460), la pilule s'efface (`opacity .28`) sans bouger |
| clic sur une entrée | la feuille se ferme, la page existante s'ouvre ; **la pilule disparaît** — une page est déjà un autre monde |
| retour au cadran | la pilule revient. Elle ne clignote jamais : elle est là ou elle n'est pas |
| `Échap` | ferme la feuille **avant** le cadran (le gestionnaire global l'aurait sinon consommée) |
| clic hors de la pilule | ferme la feuille |
| `AI` puis `ME` | bascule directe, la pilule ne bouge pas d'un pixel |
| moment sélectionné | `+` devient `×`, la pilule passe à `opacity .28` et devient inerte : on ne crée pas un point en en regardant un |

La pilule s'efface aussi pendant `film`, `worldOpen`, `horsLoge`, `soundLive`, `trailerOpen`, `dreamCreate` et le plein écran — tous les états où l'application est déjà une œuvre.

---

## 6. Le design

Blanc sur noir, sans couleur. Aucune variable de thème, aucune teinte d'accent : c'est le seul objet de l'application qui ne suit pas la palette. C'est voulu — une signature ne se décline pas.

- pilule : `#fff`, rayon `999px`, `padding 4px`, ombre `0 18px 48px -18px`
- `+` : cercle `#111` de 48 px
- feuille : `var(--bg)` à 96 %, flou 30 px, rayon 26 px
- masque : rien. Pas de voile sombre derrière la feuille — on continue de voir le cadran.

Trois exceptions assumées :
- thème **Monochrome** (fond papier) : la pilule s'inverse en noir, pour rester une signature lisible ;
- `prefers-reduced-motion` : plus d'interpolation, les feuilles apparaissent directement ;
- mobile (`< 520 px`) : les feuilles prennent la largeur, les 4 gestes passent sur une colonne.

---

## 7. Ce qui a été retiré

- `SideRail` : plus monté. Le fichier reste (aucune suppression de code existant), mais l'index est la pilule.
- `TopBar` : réduit à ce qui n'a pas sa place dans AI · + · ME — le nom **AIME**, la recherche, le ciel, les réglages, le compte, le point de synchronisation.
- Les marges gauches réservées au rail (`md:pl-[4.5rem]`, `md:left-[4.2rem]`) : retirées de `Page`, `Sky`, `Dream`, `Wedding`, `World`.
- `nConf` et `wideNav` dans `App.tsx` : devenus inutiles.
- Le nom affiché : **LE MONDE AIME** → **AIME**. Le titre de l'onglet et le manifest suivent. La bande-son garde son nom (LE MONDE AIME est le nom de la musique, pas de l'application).

---

## 8. Vérifications

Parcours automatisé (DOM réel, 1280 × 760) :

- pilule présente, `AI` / `ME` / `+` cliquables — **0 erreur console** ;
- `AI` → Conflits → page « Conflits & indisponibilités » → retour → pilule revenue ;
- `ME` → Anneaux → page « Anneaux » ;
- mode Mariage : `AI` = 10 entrées, `ME` = 11 entrées, groupes « Ce que je vis · Ce dont je me souviens · Ce que je partage · Ce qui me définit » ;
- carte `+` : 4 gestes ; « Rendez-vous vendredi à 14 heures » → *ven. 11 déc. · 14:00 → 15:00, 1 h* ; « pendant deux heures demain » → 2 h ; « ce soir » → 20:00 ; « appeler maman » → aucune proposition (pas d'heure) ;
- « Un temps libre » → *mar. 8 déc. · 10:15 — 1 h de temps libre* + bouton « Poser ce moment » ;
- `Échap` ferme la feuille, clic hors ferme la feuille ;
- `tsc -b` sans erreur ; `npm run build` : 1,59 Mo JS / 87,5 Ko CSS.

Deux défauts trouvés et corrigés pendant la mise au point :
1. un sélecteur zustand qui créait un objet neuf à chaque rendu → boucle infinie (React #185). Corrigé en ne sélectionnant que des valeurs primitives.
2. `sheetPlus` lu via `getState()` après un `return null` → le composant ne se réabonnait jamais, la carte ne pouvait pas s'ouvrir. Corrigé par un abonnement réel.

---

## 9. Ce que je n'ai pas fait

- Aucune fonctionnalité existante n'a été réécrite, déplacée dans un autre fichier, ni simplifiée.
- Aucune couleur de l'application n'a été changée : la pilule est le seul objet blanc-sur-noir.
- Rien n'a été poussé sur `main` ; aucun déploiement.
