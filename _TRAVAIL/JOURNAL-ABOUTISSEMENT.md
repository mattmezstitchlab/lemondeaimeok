# Journal d'aboutissement — AIME

> **But de ce document** : garder la trace de ce qui a été *fini*, de ce qui a été
> *réparé* et de ce qui reste *incomplet* — sans présenter l'un pour l'autre.
> Une ligne « fait » n'est écrite qu'après un parcours vérifié sur l'application
> construite, jamais d'après la seule lecture du code.

Date de cette série : 2026-12-08 · Branche : `arena/00cec8d6-lemondeaimeok` · Aucune publication sur `main`.

---

## 0. La règle qui a guidé tout le reste

Le dépôt contenait beaucoup de **mécanismes écrits mais jamais appelés** : un graphe de
relations, une disposition de constellation, une fiche imprimable, une archive complète,
un livre de vie, une étendue de vie. Ce n'étaient pas des manques de moteur, c'étaient des
**mécanismes orphelins**. Le travail a consisté à les *brancher*, pas à en écrire d'autres.

Trois questions posées devant chaque fichier :

1. **Existe-t-il déjà ?** Alors on l'appelle, on ne le réécrit pas.
2. **Que dit-il du réel ?** Un état simulé, démonstratif ou proposé n'est jamais écrit comme un fait.
3. **Que voit la personne ?** Un mécanisme branché mais invisible n'est pas terminé.

---

## 1. La grammaire du temps — cinq états + « terminé »

| État | Sens | Couleur (existante) |
|---|---|---|
| **Vécu** | ce qui s'est réellement passé, déclaré | vert `#86efac` |
| **Confirmé** | prévu et tenu par tous | bleu |
| **Projeté** | prévu, une confirmation manque | ambre |
| **Souhaité** | une intention, pas un engagement | rose |
| **Risque** | une condition n'est pas remplie | corail `#ff6b57` |
| *Terminé* | l'heure est passée, personne n'a déclaré ce qui s'est passé | — |

**Gain décisif** : le passé ne se *déduit* plus de l'heure. Une chose passée n'est **pas**
« vécue » tant que quelqu'un ne l'a pas dit. C'est la différence entre une application qui
affirme et une application qui écoute.

Fichiers : `src/lib/speech.ts` (nouvelle source unique), `MomentSheet.tsx`, `LiveDay.tsx`.

---

## 2. Le passé réel se saisit

- `Moment.lived = { start, end, at }` — heures réelles, distinctes des heures prévues.
- **Fiche** : « Ça s'est passé comme prévu ? » → *Oui* / *Décalé de 15 min*, ou « modifier » pour retirer.
- **Jour J** : même geste depuis le direct, sans quitter la journée en cours.
- **Replay** (film des souvenirs) : affiche « Vécu · 15:10–15:55 (prévu 15:00) », et « Terminé, non confirmé » sinon.

Vérifié : déclaration, écriture, affichage décalé, retrait, absence d'erreur console.

---

## 3. Les conditions agissent dans la causalité

Le moteur calculait déjà les conflits. Les conditions non remplies n'étaient qu'un texte
dans une fiche. Elles sont devenues un **état** de premier plan :

- une pastille « À risque » avec son compte dans la barre AIME ;
- des filtres `Tout` / `À risque` dans « Conflits & risques » ;
- une seule source (`pendingConditions`) pour la pastille et la feuille — pas deux calculs.

**Le risque assumé** — dernière brique, et la plus humaine : un conflit que l'on **choisit**
de vivre. Il reste **toujours visible** (on ne masque pas le réel), ne compte plus dans
« À résoudre », n'est plus proposé à la résolution, et peut être réexaminé.

> Correction réelle trouvée pendant la vérification : en réexamen, `!risk` valait vrai pour
> chaque élément, donc le filtre *conservait* le risque au lieu de le lever. Le bouton
> semblait agir et ne faisait rien. Corrigé, puis prouvé par le diff de l'historique
> (`avant: [...] → après: []`).

---

## 4. Les relations existaient, on ne pouvait pas les créer

`Person.rel`, `edgesOf()`, `layout()`, `REL_SUGGEST` : tout était écrit, rien n'était saisissable.

- `addRel` / `removeRel` dans le store — réversibles (ils passent par `commit`), avec réciproque optionnelle (`Parent` ↔ `Enfant`), et liens **privés**.
- Dans la fiche personne : déclarer, nommer, marquer privé, retirer.
- La réciproque est une **proposition**, pas une invention : seuls les couples de libellés déclarés dans `REL_PAIRS` la créent.

Prouvé : 3 personnes, 6 liens (3 déclarés, 3 réciproques), retrait propre.

---

## 5. La constellation de vie — une lecture, pas une seconde application

Tout le mécanisme existait déjà ; aucun écran ne l'appelait. Un seul composant
(`Constellation.tsx`) l'utilise, sans réécrire ni disposition ni graphe.

Trois règles tenues :

1. **On ne déplace pas les coordonnées pour comparer.** Il n'y a qu'une disposition ; les
   options changent la *lecture*, jamais la place des personnes.
2. **Un lien ne prouve rien.** Il est dessiné comme une déclaration, avec son libellé et sa
   nature privée (trait discontinu).
3. **Rien n'est inventé.** Sans lien déclaré, la vue le dit et propose d'en créer un ; elle
   ne fabrique pas un arbre.

**Gains** : bouton « Explorer la constellation de ma vie » qui faisait `zoomTarget: 9` (sans
effet) ouvre maintenant la vue ; « Générations » affiche les rangs **réellement présents**,
nommés et comptés ; `lifeBounds` (0 appelant depuis sa création) cadre la vue sur l'étendue
réelle des vies — « 1962 — 2025 ».

> Défaut trouvé par le test : le filtre d'univers comparait `'life'` (sa valeur par défaut)
> à `undefined` (celle de l'app), donc la vue était **toujours vide**. Corrigé en reprenant
> la règle de la fiche Personnes.

---

## 6. La fiche du Jour J — l'objet qui survit à une batterie vide

`printBook()` existait, `#book-print-root` **n'existait pas** dans le DOM : la fonction
n'imprimait rien. La fiche est faite autrement, comme une fenêtre autonome A4 —
et elle suit le modèle qui avait le plus de valeur dans tout le corpus (la fiche ROSACE) :

- le **déroulé** (heures, lieux, personnes), les **prestataires**, les **numéros utiles** ;
- la **légende des états** — la fiche se lit sans distinguer les couleurs ;
- les **hypothèses réelles** : trajets estimés, conditions non remplies, fuseau… jamais une liste générique ;
- une **empreinte** courte et stable : si le programme change, la fiche qui circule ne ressemble plus à celle qui a été imprimée ;
- une phrase qui dit ce qu'elle est : « une lecture, pas une source ».

---

## 7. Le livre de vie ne se remplissait jamais

`chaptersOrdered` triait `book.chapters`, mais **aucune fonction n'en produisait** :
l'archive et la page écrivaient « Le livre ne contient pas encore de chapitre ».
`composeBook` compose les chapitres à partir de `memoriesOf` — aucun nouveau moteur.

- Le thème d'un souvenir est **lu** dans ce que la personne a déjà écrit (titre, texte, lieu,
  projet, contexte). À défaut : « Notre histoire ». Rien n'est inventé.
- **Reprise, pas écrasement** : un chapitre existant n'est pas dupliqué, un souvenir déjà
  placé n'est pas déplacé. Composer n'écrit **rien** dans les données.

---

## 8. Transmettre — le dossier qui se lit sans AIME

`buildArchive()` existait et n'était appelé **nulle part**. Un onglet « Conserver » l'appelle :

- un dossier qui s'ouvre dans un navigateur **sans l'application** : livre composé, médias,
  `data.json`, `LISEZMOI.txt` ;
- `data.json` porte désormais la **chronologie du vécu** (heures réelles, écart avec le prévu,
  ordre où les choses sont arrivées) et les **risques assumés** (conflit, raison, date) —
  ce sont les deux choses qu'un proche doit pouvoir lire ;
- trois avertissements écrits, non décoratifs : l'archive **contient** les contenus privés et
  les capsules scellées ; la conservation ne se délègue pas (trois copies, trois lieux) ;
  ce n'est **ni un testament ni un acte juridique**.

> Limite du harnais de test (et non du produit) : JSZip ne se résout pas dans jsdom sans
> `setImmediate`. Une fois fourni, le ZIP a été ouvert et relu : 3 fichiers, vécu et risques
> présents, page du livre remplie.

---

## 8 bis. Lire une empreinte — ce que le code ne peut pas prouver

Une empreinte n'est pas une signature. Elle dit seulement si deux versions du
programme **disent la même chose**. Trois réponses, jamais confondues :

| Réponse | Sens |
|---|---|
| *Même programme* | la fiche correspond à ce que contient AIME aujourd'hui |
| *Programme changé* | un horaire, un lieu, un état ou un vécu a bougé depuis l'impression |
| *Rien à comparer* | empreinte illisible, ou aucun mariage actif |

Prouvé : empreinte imprimée `GJBYHP` → « même programme » ; ajout d'un moment →
« programme changé ». La composition est stable (même programme ⇒ même code).

---

## 9. Tableau de bord des mécanismes orphelins

| Mécanisme | Appelants avant | Après | Ce qu'il produit maintenant |
|---|---|---|---|
| `Person.rel` / `edgesOf` / `layout` | 0 interface | fiche + constellation | liens lisibles et modifiables |
| `lifeBounds` | 0 | constellation | étendue réelle des vies |
| `printBook` / fiche | 0 | Jour J → info | fiche A4 imprimable avec empreinte |
| lecture d'empreinte | — | FOREVER → Conserver | la fiche dit si elle est encore vraie |
| provenance ICS | 0 (`source` absent) | import → fiche du moment | une heure importée se déclare comme telle |
| `buildArchive` | 0 | FOREVER → Conserver | dossier autonome réimportable |
| `chaptersOrdered` (livre) | 0 producteur | `composeBook` | chapitres remplis par les souvenirs |
| `replayOpen` / `setReplay` | 0 | entrée AIME | film sur les heures réelles |
| `openForever` / `foreverTab` | 0 | fiche personne → FOREVER | mémoire liée à une personne |

---

## 10. Ce qui reste incomplet — dit franchement

- **`Soundtrack.tsx`** : un état `'tentative'` mort. Le moteur musical collaboratif n'existe
  pas et n'a pas été inventé ici.
- **Import ICS** : ~~perd la provenance~~ → fait. `Moment.source` écrit l'origine ; la
  fiche du moment et la fiche A4 disent qu'une heure importée n'est pas confirmée.
  Défaut plus grave corrigé au passage : un événement importé n'avait ni univers, ni
  ring, ni propriétaire — il était enregistré et **invisible partout**.
- **`printBook`** : laissé en place, désormais sans contenu pertinent ; la fiche du Jour J
  et l'archive couvrent le besoin. Le code mort n'a pas été supprimé (règle : ne rien retirer).
- **Backend** : rien n'est synchronisé. Partages, transmissions, mini-site, envoi de médias :
  réponse 501 explicite, comme avant. Aucune de ces fonctions n'est présentée comme active.
- **Fiche actualisée** : ~~aucun lecteur d'empreinte~~ → fait (voir § 8 bis). L'archive
  contient la fiche et son empreinte ; l'onglet « Conserver » lit une empreinte et dit si
  le programme a changé depuis l'impression.

---

## 10 bis. Les parcours sont rejouables

`npm run verify` reconstruit l'application et rejoue trois parcours — les trois temps
de la doctrine. **54 vérifications, aucune erreur console.**

| Parcours | Vérifie | Nombre |
|---|---|---|
| `memoire-vivante` | personnes, liens réciproques, liens privés, générations, constellation, étendue des vies | 14 |
| `vivre-et-transmettre` | vécu déclaré, risque assumé puis réexaminé, fiche A4, empreinte juste et fausse, livre composé, dossier relu | 25 |
| `preparer` | 10 échelles, 10 dimensions, 15 panneaux, mini-site, salon, import ICS, causalité, historique réversible | 15 |

Ils vivent dans `preview/parcours/`, à côté du harnais — **pas dans `src/`** : ce n'est
pas l'application, c'est l'outil qui la regarde. `jsdom` n'a pas été ajouté aux
dépendances du projet ; le harnais l'emprunte où il se trouve.

**Défaut réel trouvé par le parcours « vivre »** : `conflictWindow` bornait la fenêtre,
en mode mariage, à `[now − 1 j, max(now + 14 j, date + 2 j)]`. Le lendemain du mariage,
la journée n'était plus regardée : les conflits de ce qui avait coincé devenaient
invisibles, et l'on ne pouvait plus assumer un risque vécu avec sa raison. La fenêtre
couvre désormais le jour J, passé compris — et les risques assumés arrivent enfin dans
le dossier transmis.

---

## 12. Préparation au déploiement Cloudflare (préproduction)

**Défaut de sécurité majeur corrigé.** `index.html` — depuis le commit initial —
contenait deux scripts d'instrumentation de la plateforme de génération : un
enregistreur de session **rrweb** (clics, frappe clavier hors champs de saisie,
mouvements de souris, enregistrement du DOM) et un compteur de vues envoyant
l'identifiant du visiteur à `designarena.ai`. **6 305 octets.** Les deux partaient
en production et auraient enregistré les sessions des visiteurs de
lemondeaime.com. Ils sont retirés ; le build ne contient plus aucune occurrence.

| Fichier | Rôle |
|---|---|
| `wrangler.toml` | projet Pages, environnements production/préproduction, **aucun secret** |
| `public/_headers` | CSP stricte (`script-src 'self'`, sans `unsafe-inline` ni `unsafe-eval`), HSTS-adjacents, cache |
| `public/_redirects` | repli SPA, `www` → apex, **404 sur `/api/*`** |
| `public/robots.txt` | préproduction non indexée |
| `.env.example` | modèle commenté, `.env*` exclu par `.gitignore` |
| `README.md` | paramètres Cloudflare exacts, domaine, backend manquant, auth à venir |

**Deux pièges vérifiés plutôt que supposés :**
- `vite.config.ts` réinjecte tout `VITE_*` / `NEXT_PUBLIC_*` dans `process.env` du
  bundle. Une clé secrète ainsi nommée serait **publiée**. Documenté comme règle
  sans exception.
- Le bundle contient un `new Function` : polyfill `setImmediate` de JSZip, invoqué
  seulement si on lui passe une chaîne, ce que le code ne fait pas. **Prouvé** par
  le parcours `securite-csp` (simulation d'une CSP sans `unsafe-eval`).

`api/*.js` est en style Vercel/Netlify et **ne s'exécute pas** sur Cloudflare Pages.
Sans la règle 404, la réécriture SPA aurait renvoyé du HTML à la place du JSON.

---

## 11. Motto tenu

> **AIME — Une identité. Tout est lié.**

Une identité : les cinq états du temps, une seule grammaire, une seule source
(`speech.ts`). Tout est lié : un lien déclaré apparaît dans la constellation, une heure
vécue apparaît dans le replay et dans l'archive, un risque assumé apparaît dans la fiche
du Jour J et dans le dossier transmis.
