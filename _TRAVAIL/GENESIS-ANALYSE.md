# GENESIS · ROSACE · TIMY
## Lecture indépendante, critique et conclusions — avant toute réalisation

**Statut éditorial** (à la manière du corpus lui-même)

- **Nature** : note d'analyse indépendante. Aucune ligne de code applicatif n'a été modifiée.
- **Corpus examiné** : `LA-MEMOIRE-INVISIBLE-88-CHAPITRES.pdf` (46 p., 4 livres × 22 ch. + annexe `connaissance-commune.md`), `rosace.rosace-758.workers.dev` (3 vues), dépôt `mattmezstitchlab/rosace` (107 fichiers, moteur TypeScript lu), `earth-hazel-yonder-heart.grok.me/design-system` (12 sections), capture d'écran du brief AIME.
- **Méthode** : confronter chaque doctrine du corpus au code réel d'AIME — pas à ce que j'en pense, à ce qu'il fait. Chaque affirmation ci-dessous est vérifiée dans les fichiers cités.
- **Limites** : le dépôt `POINTZERO` (344 fichiers) n'a été lu qu'en surface ; le livre SOUFFLE est un récit, non une spécification — il est traité comme tel.
- **Ce que ce document n'est pas** : une feuille de route. C'est une opinion, avec ses refus.

---

## 0 — Le verdict en un paragraphe

AIME n'est pas en retard sur GENESIS. **Sur les quatre points qui comptent pour un mariage, il est déjà devant.** Le moteur de causalité, les permissions, les silences, la transmission : tout cela existe, tourne, et applique déjà les règles de gouvernance que le design system TIMY énonce de son côté. Ce qui manque n'est pas une architecture : c'est **trois actes d'honnêteté très petits**, dont deux concernent directement le Jour J. Le reste du corpus est une réserve de vocabulaire — précieuse pour nommer ce qui existe, dangereuse si on la prend pour un cahier des charges.

Mon avis franc : le plus grand risque de ce projet n'est pas de mal intégrer GENESIS. C'est de **le prendre au sérieux comme plan**, et de construire une application qui documente sa propre architecture au lieu de servir un mariage.

---

## 1 — La découverte centrale : la convergence a déjà eu lieu

Le corpus décrit la convergence comme un avenir. Elle est déjà dans le code, sans que personne ne l'ait nommée. Quatre preuves.

### 1.1 TIMY §10, et la pilule AIME disent la même chose

| Le design system TIMY écrit | AIME le fait déjà |
|---|---|
| « L'agent propose. Il ne valide pas. » | `promptfill.ts` ne crée rien : il remplit un brouillon et délègue à `openDraft()`. Le formulaire reste le seul lieu de création. |
| « Une simulation n'écrit rien. » | Le « + » appelle `findFree()` : il *montre* un créneau libre. `store.ts` commente : « aucune création implicite ». |
| « ME : personnaliser, retrouver, conserver, transmettre. Aucun compte obligatoire. » | `data` vit en `localStorage` ; les espaces partagés sont optionnels ; l'export ZIP + JSON fonctionne sans compte. |
| « Pas d'IA distante obligatoire. » | Il n'y a **aucun appel à un modèle de langage** dans l'application. Zéro. L'« AI » d'AIME est déterministe. |

Quatre convergences sur quatre, obtenues sans lire TIMY. Ce n'est pas une coïncidence heureuse : c'est la preuve que la contrainte « l'outil s'efface » produit les mêmes formes quand elle est tenue sérieusement. **Il n'y a donc rien à rajouter pour « converger ».**

### 1.2 Les six règles de gouvernance de TIMY §12, appliquées à AIME

| Règle du design system | État dans AIME |
|---|---|
| Ne pas introduire une deuxième palette | **Tenue.** Un seul jeu de tokens (`index.css`, l. 4-7) + les accents de thème déclarés comme exception. Exactement l'« exception nommée » que TIMY demande. |
| Ne pas créer une troisième géométrie | **Tenue, et à tenir.** AIME a *une* géométrie de lecture (le cadran, `geo.pt`) + *une* géométrie de lieu (la carte). La rosace serait la troisième. |
| Ne pas appeler le générateur pour redessiner la mémoire | **Tenue** (aucun générateur). |
| Ne pas lier un chapitre à un dépôt | **Tenue** (aucun lien de ce type). |
| Ne pas prendre une règle écrite pour une fonction réalisée | **Enfreinte trois fois** — voir §6. C'est la seule vraie dette. |
| Ne pas contourner un verrou par une exception non nommée | **Tenue.** `isLocked()` + le tag `blocked` dans `ProposalModal` nomment chaque verrou. |

Cinq sur six. La sixième est un problème de tenue de registry, pas d'architecture.

### 1.3 Le passé d'AIME

`Moment.lived?: { start, end, at }` existe. `livedOf()` existe. `ReplayLayer` sait afficher « Horaire réellement vécu » (vert) ou « Horaire prévu, non confirmé » (ambre), et même « (prévu 15:00) » quand le réel a dérivé. Tout est écrit.

**Et rien, nulle part, n'écrit jamais `lived`.** Vérifié : `grep` sur tout `src/` — aucune affectation. Le passé d'AIME n'est donc pas un fait saisi : c'est **une déduction** (`m.end <= now`). L'application sait te dire ce qui *était prévu* ; elle ne sait pas te dire ce qui *s'est passé*.

Pour un mariage, c'est le seul témoignage que la journée produit et que rien d'autre ne peut produire.

### 1.4 Le passage existe, mais il ne s'imprime pas

`archive.ts` contient `printBook()` : mise en page livre, `@media print`, roman, figures, légendes. **Zéro appel dans toute l'interface.** La fonction a été écrite, puis la porte a été oubliée.

Pendant ce temps, ROSACE — qui est un atelier de broderie — a compris la chose la plus utile de tout le corpus : sa **fiche imprimable** (`worksheetHtml`, `exporters.ts` l. 195+). Elle porte l'empreinte, la légende des symboles, les fils, les métrages, les hypothèses textiles assumées (« Estimation, non mesure : la tension et les arrêts varient »), et elle est **réimportable** : un code de 36 caractères permet de retrouver la recette exacte. Un objet de papier qui contient sa propre provenance.

C'est ça, « regarder depuis la toile ». Pas la géométrie. **Le papier.**

---

## 2 — Les neuf thèmes

### Thème 1 · Passé, présent, futur

**La réserve** : TIMY distingue quatre futurs (confirmé / projeté / souhaité / à risque) et refuse de convertir une hypothèse en événement. Le livre DEMAIN ajoute : « une absence de donnée ne deviendra pas une disponibilité ».

**AIME aujourd'hui** : dix échelles de temps, un curseur passé/présent/futur, `focus` + `follow`, et `freeIntervals()` qui respecte déjà la règle : un jour hors disponibilité ne produit aucun créneau (aucune invention de liberté).

**L'écart** : AIME a *deux* futurs (confirmé / provisoire) et *zéro* passé saisi. Le manque n'est pas conceptuel — le champ existe (§1.3). Il est opérationnel : aucune surface ne demande « et finalement, ça s'est passé comment ? ».

**Verdict : intégrer, et c'est l'acte le plus utile du corpus.** Remplir `lived` depuis le Jour J, c'est faire entrer le réel dans l'application sans ajouter un écran : `ReplayLayer`, la mémoire vivante et le livre de vie savent déjà le lire.

---

### Thème 2 · Causalité et source unique

**La réserve** : DEMAIN ch.13-14 — « la création devient causale lorsque chaque choix peut être suivi » ; distinction ordre / corrélation / dépendance / causalité. TIMY : une modification temporelle déplace les suivantes, un verrou ne bouge pas.

**AIME aujourd'hui — et c'est son meilleur moteur** : `planMove()` calcule les conséquences, `chain()` les enchaîne sur l'état déjà modifié, `applyChanges()` / `previewMap()` séparent le calcul de l'écriture, `ProposalModal` étiquette chaque ligne `Votre action` / `Conséquence` / `Suggestion` / `Protégé`, et `confirmPeople` refuse d'imposer un nouvel horaire : « le moment passera en *provisoire* et leur réponse repassera « en attente » : le nouvel horaire leur est proposé, pas imposé. »

C'est **exactement** DEMAIN ch.8 : « l'analyse peut préparer la décision, mais elle ne doit pas la prendre seule. » AIME le fait depuis le premier jour.

**La faille, réelle** : `Moment.conditions` (ex. « contrat signé », « météo favorable ») s'édite dans `MomentSheet` l. 250-257, s'affiche avec une case à cocher… et **le moteur ne la lit jamais** : `grep "conditions" engine.ts` → 0 occurrence. Une condition décochée ne bloque rien. C'est précisément la règle n°5 de TIMY enfreinte : une règle écrite prise pour une fonction.

**Verdict : ne rien intégrer ; réparer la cohérence.** Soit le moteur lit les conditions, soit on cesse de les présenter comme des conditions. Je préfère la première : c'est la seule forme de causalité qui manque vraiment, et elle est déjà dans les données.

---

### Thème 3 · La précision géométrique de ROSACE

**La réserve** : une grille carrée impaire, centre `(size-1)/2`, six familles géométriques, un RNG à graine, un contrôle de brodabilité qui retire les croix isolées **sauf** si elles forment une paire miroir (« le nettoyage ne doit pas retirer un détail volontaire »), un métrage et un temps estimé avec taux annoncé (« 100–200 croix/h, surcoût 40 % »).

C'est du très bon travail. Et c'est **inapplicable** ici.

**AIME aujourd'hui** : une géométrie de lecture (le cadran), une géométrie de lieu (la carte). Les anneaux du cadran *ressemblent* à une rosace — c'est une homonymie, pas une parenté. Les anneaux sont une **surface de lecture** ; `generateRosace` est un **moteur de production**. Les brancher produirait la « démonstration mathématique » que tu as explicitement écartée, et violerait la règle « ne pas créer une troisième géométrie » — y compris celle de TIMY.

**Ce qu'il faut garder, en revanche, et c'est beaucoup** : la *justification de la mesure*. ROSACE ne dit jamais « 26 h 17 » sans dire sur quoi c'est fondé. AIME non plus — `travelMinutes()` est commentée « Durée de trajet SIMULÉE », et l'app affiche « Trajet simulé : la durée vient de la distance entre les lieux, sans service de navigation connecté » (`MomentSheet` l. 211). **AIME fait déjà ce que ROSACE fait.** La seule différence : ROSACE l'écrit *sur le papier que l'on emporte*.

**Verdict : refuser la géométrie. Retenir une seule chose — publier l'hypothèse là où l'on agit, pas seulement à l'écran.** Cela mène directement à l'acte 2 (§3).

---

### Thème 4 · Symboles, couleurs, correspondances

**La réserve** : TIMY — « lire sans dépendre de la couleur » ; les formes viennent de la légende textile, elles ne reçoivent pas de signification universelle ; les hex sont « des approximations d'écran, pas des mesures sur fil ». ROSACE distingue 489 références DMC Mouliné, donne code + nom + fonction + quantité, et signale que la correspondance écran/fil reste une approximation matérielle.

**AIME aujourd'hui** : la couleur porte beaucoup — couleurs de catégories, d'anneaux, de statuts, et un point rose dans `TopBar` pour les conflits durs. Mais AIME a aussi, sans le dire, la bonne pratique : le statut d'un moment est redondant sur le cadran (**pointillé** en plus de la teinte, `Dial.tsx` l. 251) et dans `ReplayLayer` (vert/ambre + texte). Redondance forme + mot : c'est la règle TIMY, appliquée.

**L'écart** : il n'existe **aucune légende**. Le point rose, les pointillés, les couleurs d'anneaux ne sont expliqués nulle part dans l'interface. Un invité ne peut pas lire l'écran.

**Verdict : pas de nouvelle symbolique. Une légende — sur la fiche papier.** C'est le seul endroit où une légende est vraiment utile, parce que c'est le seul endroit où quelqu'un d'autre que toi lit l'écran.

**Refus explicite** : le nuancier DMC. 489 fils, métrages, échevettes, brins — c'est superbe et cela n'a aucun sens pour un mariage. L'économie d'AIME est le temps, l'argent, les personnes ; pas le fil.

---

### Thème 5 · Point zéro et propagation

**La réserve** : le point zéro n'est pas une heure, c'est un **repère choisi** ; plusieurs sont possibles ; il faut conserver lequel. Et : « distinguer la propagation d'une modification, d'une contribution, d'un calcul et d'une animation ».

**AIME aujourd'hui** : il y a au moins quatre points zéro, et ils sont tous implicites —
`focus`/`follow` (le curseur), `birthYear` (l'échelle « Vie », exposée comme « Origines »), la date du mariage (compte à rebours, jalons), et `now` quand suit le direct. Aucune surface ne dit **depuis quoi tu es en train de lire**. Or c'est précisément l'ambiguïté que TIMY signale.

La propagation, elle, est déjà exemplaire : `rules.propagate`, `minBuffer`, cascade, `blocked`, historique annulable. Rien à ajouter.

**Verdict : un mot.** Nommer le repère courant, une fois, là où l'on regarde. C'est l'ajout au meilleur rapport valeur/coût de tout le corpus : zéro donnée nouvelle, zéro écran nouveau, et cela lève une confusion réelle.

---

### Thème 6 · Relations humaines et intergénérationnelles

**La réserve** : DEMAIN ch.3 (racines, tronc, branches) ; TIMY (couches relationnelles, constellation) ; le corpus insiste : un lien ne prouve pas que deux choses racontent la même histoire.

**AIME aujourd'hui — et c'est le point le plus instructif de tout cet audit.** AIME possède déjà :
`Person.rel[]` (liens typés, avec `private`), `REL_SUGGEST` (10 libellés : Parent, Enfant, Grand-parent, Frère/Sœur, Famille choisie, Témoin, Parrain/Marraine…), `Person.gen`, `Person.born`, `Person.memorial` (une personne décédée, déclarée par quelqu'un), `edgesOf()` (graphe de relations, avec les liens privés retirés), `layout(people, edges, byGen)` (disposition par générations, commentée : « aucune hiérarchie n'est imposée ; l'option « générations » n'est utilisée que si l'utilisateur la définit »).

**Statut de ces cinq fonctions : écrites, jamais appelées.** `edgesOf` → 0 usage. `byGen` → 0 usage hors de son propre fichier. `REL_SUGGEST` → 0 usage. `lifeBounds` → 0 usage. `gen` n'est rempli que par le jeu de démonstration. Et `Person.memorial` n'est créé par aucune interface — il n'apparaît que dans l'archive exportée.

Conséquence, et elle est un peu cruelle : **l'archive ZIP est plus avancée que l'écran.** Elle exporte déjà les relations et les défunts ; l'application, elle, affiche une liste alphabétique.

Second symptôme : dans `MemorySheet`, le bouton « Explorer la constellation de ma vie » se contente de `zoomTarget: 9`. Un mot de promesse, aucun objet derrière.

**Verdict : micro-acte, pas de graphe.** Le corpus milite pour un arbre ; je m'y oppose. Un arbre serait un **second index** en concurrence avec la pilule, et TIMY lui-même interdit de déplacer les coordonnées pour comparer. Ce qui manque n'est pas une vue : c'est **une ligne lisible**. Dans la fiche d'une personne, « Fils de X, marié à Y » ; dans une capsule, « de X à Y, ouverte le… ». Les données sont là ; l'interface les cache.

*Et une conséquence à assumer :* si nous n'affichons pas les relations, alors le bouton « constellation » doit cesser de promettre une constellation. L'honnêteté est moins coûteuse que la vue.

---

### Thème 7 · Inclusion et transmission

**La réserve** : DEMAIN ch.9, « l'éthique de l'invisible » — plusieurs silences : source absente, personne qui n'a pas autorisé la diffusion, document confidentiel, question sans réponse. Et : « une mémoire qui ne sait jamais dire non produit une continuité trompeuse ».

**AIME aujourd'hui : c'est son domaine le plus abouti, et de loin.** Capsules scellées avec `openAt`, `author` → `to`, `perm: 'author' | 'recipient' | 'couple' | 'family'` ; transmissions révocables (`revokedAt`) ; `MemVis` (privé / partagé / famille) ; `MemPerm` sur le son ; `consent: boolean` sur chaque média audio ; `MemAuth` distinguant « Authentique (vécu) » / « Reconstitution » — le choix de formulation est en soi une leçon d'honnêteté ; `memorial` pour les absents ; régime alimentaire, table, +1, RSVP.

Les mécanismes du « silence » existent donc déjà en totalité. Ce que le corpus apporte ici, c'est **la phrase qui les justifie** : « une mémoire commune ne peut être commune que si elle respecte les personnes dont elle conserve les traces. » Cette phrase devrait figurer dans la documentation, pas dans le code.

**Verdict : n'intégrer rien.** AIME n'a pas besoin de GENESIS pour la transmission ; sur ce thème précis, il est plus avancé que le corpus. Le seul risque serait de le simplifier en croyant l'enrichir.

---

### Thème 8 · Organisation collaborative d'un mariage

**La réserve** : la « partition collective » — chaque personne garde sa ligne, les lignes se rencontrent sans se fondre, « une même date peut signifier un commencement pour l'un et une mémoire pour l'autre ». Et la conclusion, qui est la plus belle du corpus : « la synchronisation deviendrait une écoute, pas une obligation d'être identique ».

**AIME aujourd'hui** : les espaces partagés implémentent exactement cela. Les disponibilités des autres arrivent comme des moments `remote: true` titrés « Occupé·e » — **le contenu n'est pas partagé, seulement l'occupation** ; les invités rejoignent par code avec une permission (`Perm`) ; `SpaceMember` porte `online` et `until` ; le mini-site a trois modes (privé / invité / public) ; `freeIntervals()` croise les agendas *sans jamais fusionner les données*.

Et la règle de la partition est respectée à la lettre : quand on déplace un moment partagé, le code ne l'impose pas — il le repasse en « provisoire » et remet la réponse « en attente ». Le nouvel horaire est **proposé**.

**Verdict : citer, ne pas construire.** Le corpus ne peut rien ajouter à un mécanisme qui le dépasse déjà. Retenir une phrase pour la doc, et se méfier de toute future fonctionnalité qui « synchroniserait » vraiment.

---

### Thème 9 · Le potentiel de AI · + · ME

**La réserve** : DEMAIN ch.1 donne aux trois signes un sens de **co-lecture** : AI lit ce qui lui est transmis et rend visible la source d'une relation ; le + est « la responsabilité de leur rencontre » ; ME garde « le pouvoir de confirmer, corriger, refuser ou laisser ouverte une interprétation ».

**AIME aujourd'hui** : les mêmes trois signes y désignent des **régimes de temps** — ce qui nous précède (AI), ce qu'on inscrit (+), ce dont je suis l'origine (ME) — sous la triade que tu as écrite : Comprendre / Créer / Être.

**Le risque, que je nomme clairement** : ce sont les mêmes marques avec deux significations. Si l'on importe la lecture de GENESIS dans l'interface, on perd celle d'AIME — et celle d'AIME est la seule qui soit **opérationnellement fondée** (chaque entrée de la pilule est un objet réel du moteur). Ce serait une régression déguisée en enrichissement.

**Verdict : garder le sens d'AIME ; adopter les trois devoirs du corpus comme charte, pas comme interface.**
— AI lit, et ne parle pas à la place des œuvres.
— + est la responsabilité de la rencontre, pas un bouton décoratif.
— ME confirme, corrige, refuse, ou laisse ouvert.

Ces trois phrases décrivent déjà, mot pour mot, ce que fait le code. Elles n'ont donc rien à ajouter à l'écran. Elles ont leur place dans `_TRAVAIL/AIME-INTERFACE.md`.

**Et il faut le dire sans détour** : l'« AI » d'AIME n'est pas une intelligence artificielle générative. C'est un moteur déterministe, local, sans clé d'API, sans réseau. TIMY appelle cela une qualité (« pas d'IA distante obligatoire »). Je suis d'accord — mais alors il ne faut jamais laisser croire autre chose. Le jour où l'on branche un modèle de langage sur cette pilule, quatre des cinq convergences du §1.1 tombent d'un coup.

---

## 3 — Ce que je propose : deux actes, une règle, un mot

Rien d'autre. Classé par valeur ÷ surface ajoutée.

### Acte 1 — Enregistrer le vécu *(le plus utile)*

Le Jour J, une seule question posée une seule fois : **« Ça s'est passé comme prévu ? »** Trois réponses — *comme prévu* / *décalé de N min* / *autrement*. Cela écrit `Moment.lived`.

Pourquoi c'est le bon acte :
- **Zéro écran nouveau** : c'est un état de `Moment`, pas une fonctionnalité.
- **Tout le reste sait déjà le lire** : `ReplayLayer`, `livedOf`, la mémoire vivante, le livre de vie, l'archive.
- **C'est le seul contenu que la journée produit et que rien ne peut reconstituer après.**
- Cela répond au thème 1 (passé réel vs prévu), au thème 2 (le fait, pas la projection) et au thème 5 (un second point zéro, nommé).

### Acte 2 — La fiche du Jour J, sur papier

Une page A4, imprimable, qui contient : le déroulé heure par heure, les personnes et leurs rôles, les lieux et les numéros, les prestataires avec l'heure d'arrivée, **la légende des statuts**, et — comme ROSACE le fait — **les hypothèses assumées** : « les durées de trajet sont estimées à vol d'oiseau, sans navigation connectée ». Plus une empreinte du document (date de génération, version des données) pour savoir laquelle circule.

Pourquoi c'est le bon acte :
- `printBook()` et son CSS existent déjà et ne sont jamais appelés : on ne crée pas, on **termine**.
- C'est « regarder depuis la toile » appliqué à un mariage : le seul objet qui fonctionne quand le téléphone n'a plus de batterie.
- C'est le seul endroit où la légende (thème 4) et la source (thème 3) servent à quelqu'un d'autre que toi.
- Cela tient dans la phrase du brief : « quelques informations, des personnes, des dates, des chiffres, des relations » — c'est littéralement la liste.

### Règle — Une seule grammaire des statuts

AIME parle aujourd'hui **six dialectes** pour la même idée :

| Surface | Vocabulaire | Ce qu'il veut dire |
|---|---|---|
| Moment | `confirmed` / `tentative` → affiché « provisoire » | tenu / pas encore tenu |
| Son (piste) | `requested` / `proposed` / `confirmed` → « Demande des mariés » / « Proposé par l'artiste » / « Confirmé par l'artiste » | qui a bougé |
| Son (cue) | `free` / `request` / `proposed` / `confirmed` | idem, autre échelle |
| Budget | `estime` / `confirme` / `encaisse` → « Estimé / Confirmé / Payé » | engagé / réglé |
| Direct | `ready` / `playing` / `done` / `late` / `unavailable` | où l'on en est |
| Divers | `simulated`, `isDemo`, `remote`, `draft`, `lived` | d'où vient l'info |

Chaque dialecte est localement juste ; il n'y a pas de **langue commune**. Or c'est exactement là que le legs de TIMY est réel : quatre états du futur — **confirmé / projeté / souhaité / à risque** — plus un état du passé — **vécu**. Cinq mots, une légende, et les six dialectes deviennent des traductions au lieu d'être des langues.

Coût : un lexique + une légende. Aucune fonctionnalité. Et cela **corrige une branche morte** au passage (§6).

### Mot — Le risque assumé

AIME traite aujourd'hui le risque comme un **défaut à réparer** : `findConflicts` produit une liste, chaque conflit a un bouton « résoudre ». Or un mariage contient des risques irréductibles : la météo, la santé d'un proche, un train. TIMY les nomme « futur à risque » — un état légitime du futur, pas une erreur.

Un mot suffit : permettre à un conflit d'être **assumé** (« nous le savons, nous le vivons avec ») au lieu d'être seulement résolu. Cela change une chose importante : l'application cesse de te reprocher le réel.

---

## 4 — Ce que je refuse d'intégrer, et pourquoi

| Objet du corpus | Refus | Raison |
|---|---|---|
| `generateRosace` (6 géométries, twist, wave, RNG à graine) | **Non** | Moteur de production, pas de lecture. Serait la troisième géométrie. Produirait la « démonstration mathématique » que tu écartes. |
| Nuancier DMC (489 fils), métrages, échevettes | **Non** | Aucun rapport avec l'économie d'un mariage : temps, argent, personnes. |
| Grille 400 / 441 cases, `cellOf`, origine coin haut-gauche | **Non** | Troisième géométrie, et TIMY l'interdit explicitement à ses propres agents. |
| Format `.timy`, PASSPORT, signature numérique, fréquence musicale, clé | **Non** | DEMAIN ch.21 dit lui-même que ce sont trois choses distinctes à ne pas confondre. C'est de l'infrastructure sans besoin utilisateur. |
| Arbre de la connaissance (racines / tronc / branches) comme navigation | **Non** | Second index concurrent de la pilule. Contredit « une seule porte ». |
| Mémoire commune inter-plateformes, continuité entre plateformes | **Non** | Suppose une infrastructure multi-app qui n'existe pas. Fiction documentée comme telle. |
| Cahier des charges universel (5 parties, grille, légende, instructions) | **Non** | AIME a déjà : documents, livre de vie, affiche, mini-site, fiche. Un sixième artefact serait un doublon. |
| Agent IA qui analyse, compare, propose | **Non** | Détruirait les quatre convergences du §1.1 (local, sans compte, sans clé, simulation n'écrit rien). |
| Partition musicale générée depuis la géométrie | **Non** | AIME a déjà une soundtrack *négociée* (demande / proposition / confirmation). Générer remplacerait la négociation — c'est-à-dire l'inverse du but. |

---

## 5 — Ce que j'ai trouvé dans le code (audit, rien n'a été corrigé)

Parce que la confiance se mesure à la capacité de dire ce qui ne va pas.

1. **`Soundtrack.tsx` l. 40** — `c.status === 'tentative'` : `CueStatus` ne contient pas `'tentative'`. La comparaison est toujours fausse ; le trait pointillé des cues non confirmés **ne s'affiche jamais**. Branche morte.
2. **`MemorySheet` l. 236** — « Explorer la constellation de ma vie » fait `zoomTarget: 9`. Une promesse sans objet.
3. **`edgesOf`, `layout`, `REL_SUGGEST`, `lifeBounds`, `Person.gen`, `Person.born`, `Person.memorial`** — écrits, jamais appelés (§2, thème 6).
4. **`printBook()`** — écrit, jamais appelé.
5. **`Moment.conditions`** — éditables, cochables, **ignorées par le moteur**. Une case qui ne bloque rien.
6. **`ForeverTab`** déclare 8 vues (`memories`, `replay`, `rings`, `capsules`, `constellation`, `book`, `map`, `transmit`) ; `ForeverPage` en rend 3.
7. **Trois mots pour une idée** : « provisoire » (moment), « proposé » (cue), « proposé par l'artiste » (piste).

Aucun de ces points n'est grave. Tous relèvent de la même règle : *ne pas prendre une règle écrite pour une fonction réalisée*. Les points 1 à 4 se réparent en une ligne ; les points 5 à 7 sont des décisions, pas des bugs.

---

## 6 — Ma critique du corpus GENESIS

Tu demandes un avis indépendant ; en voici un, sans ménagement.

**Ce qui est remarquable.** Le corpus **se déclare** fiction prospective. Le statut éditorial de DEMAIN, son chapitre 10 (« ce que l'on ne développera pas aujourd'hui ») et la page « Statuts de connaissance » de l'annexe constituent une discipline que très peu de projets tiennent : distinguer le fait documenté, le témoignage déclaré, l'interprétation, l'intention future et la limite. C'est plus rigoureux que la plupart des spécifications techniques que j'ai lues — y compris celle d'AIME.

**Ce qui est fragile.**

1. **Le corpus est une œuvre, pas un plan.** 88 chapitres dont un seul dit « on ne fera pas ça maintenant » — c'est le chapitre le plus utile. Les 87 autres décrivent un système qui n'existe pas et dont l'existence est démentie par la page de statut. Prendre cela pour une feuille de route, c'est construire une application qui parle de sa propre architecture.
2. **Le nombre de concepts dépasse le nombre d'usages.** GENESIS, arbre, intelligences temporelles, partition, mémoire commune, continuité, patron, cahier des charges, grille, légende, instructions, ordre d'exécution, ROSACE, partition musicale, fréquence, signature, clé. Dix-sept notions pour zéro utilisation vérifiable. Une architecture qui produit plus de vocabulaire que de gestes finit par se contempler.
3. **« AI / + / ME » y a deux sens.** Co-lecture dans DEMAIN ch.1, régimes de temps dans AIME. Ce n'est pas anodin : c'est le seul point du corpus qui *contredit* une décision déjà prise et vérifiée dans le code. Il faut trancher, et trancher pour AIME.
4. **La géométrie attire l'attention au mauvais endroit.** Le corpus consacre trois chapitres (19, 20, 21) à la grille et à la rosace, et une phrase à la fiche imprimable. L'expérience montre l'inverse : ce qui se transmet est le papier.
5. **Le point zéro y est mieux pensé que chez nous.** Une seule chose où le corpus me corrige franchement : un repère doit être *nommé*, et il peut y en avoir plusieurs. AIME en a quatre et n'en nomme aucun.

**Ce que je retiens finalement du corpus, en cinq lignes :**

> Une absence de donnée n'est pas une disponibilité.
> Une projection n'est pas une promesse.
> Un lien ne prouve pas l'identité.
> Une mémoire qui ne sait pas dire non produit une continuité trompeuse.
> Une règle écrite n'est pas une fonction réalisée.

Cinq règles. AIME en applique déjà quatre. La cinquième est notre dette, et elle est petite.

---

## 7 — Ma conclusion indépendante

**Sur le fond :** les trois œuvres ne convergent pas parce qu'elles se ressemblent, mais parce qu'elles **butent sur la même limite** — la différence entre ce qui est prévu et ce qui a lieu. ROSACE la résout par une fiche qui porte ses hypothèses. TIMY la résout par quatre futurs nommés. SOUFFLE la raconte : « le souvenir changeait de couleur et revenait comme une nuance ». AIME la rencontre au seul endroit où elle blesse vraiment : un mariage, où tout est prévu et où rien ne se passe comme prévu.

C'est là qu'il faut aller. Pas vers l'architecture.

**Sur la méthode :** l'erreur serait de croire qu'un corpus de 88 chapitres appelle une réalisation à sa mesure. Il appelle **cinq règles et deux gestes**. Le reste est de la lecture — et la lecture n'a pas besoin d'écran.

**Sur ce que je ferais si je décidais seul :**
1. L'acte 1 (le vécu), parce que c'est le seul contenu qui disparaît à jamais si on ne le saisit pas le jour même.
2. L'acte 2 (la fiche papier), parce que c'est le seul objet qui survive à une batterie vide.
3. La règle (les cinq statuts), parce qu'elle ne coûte rien et rend tout le reste lisible.
4. Le mot (le risque assumé), parce que l'application doit cesser de reprocher le réel.
5. Puis **rien**, pendant un moment. Vérifier sur un vrai mariage que ces quatre choses servent. Le corpus ne risque pas de s'évaporer.

**Sur le risque principal, que je nomme une dernière fois :** AIME est aujourd'hui une application *juste* — locale, déterministe, sans compte, sans promesse qu'elle ne tient pas. Le corpus, lui, est un projet de *mémoire universelle entre plateformes*. Les deux sont compatibles en vocabulaire et **incompatibles en échelle**. Toute intégration qui augmente l'échelle d'AIME — plus de sources, plus de formats, plus d'agents — fera perdre ce qui fait sa valeur. La règle que je propose d'écrire noir sur blanc, et qui vaut mieux que les 88 chapitres :

> **On n'ajoute à AIME que ce qui tient sur une page A4 et se comprend sans explication.**

---

## 8 — La décision que je te demande

Rien n'a été modifié. Aucun écran, aucun fichier applicatif. Ce document est le seul ajout, et il est dans `_TRAVAIL/`.

Trois réponses possibles, et je n'en attends qu'une :

- **« Les deux actes »** — le vécu + la fiche du Jour J. C'est ce que je recommande.
- **« La règle d'abord »** — les cinq statuts nommés + la légende, avant tout geste. Plus prudent, et cela rend les deux actes plus simples à écrire.
- **« Rien pour l'instant »** — l'analyse reste au dossier, on observe un vrai mariage, on décide après. C'est une réponse parfaitement recevable, et c'est même celle que le corpus recommande dans son chapitre 10.

Dans tous les cas, je ne toucherai pas : au cadran, aux dix échelles, à la pilule, aux moteurs, aux données, aux parcours, ni à la géométrie.
