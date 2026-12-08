/**
 * AIME — GALERIE / INVENTAIRE
 * ---------------------------
 * Ce fichier ne contient AUCUN écran : il ne fait que DÉCRIRE ceux qui existent.
 * C'est la seule source de vérité de la galerie privée (`?galerie`).
 *
 * Règles tenues par construction :
 *  - Aucune invention : si un écran n'est pas montable, il est décrit et son
 *    état réel est dit (`inaccessible`), mais il n'est pas fabriqué.
 *  - Chaque entrée ouvre le VRAI composant, piloté par le VRAI store. La
 *    galerie ne rend jamais une copie : elle appelle les actions existantes.
 *  - Le mode examen travaille sur un MONDE DE DÉMONSTRATION plus une couche
 *    de réglages d'examen qui n'est jamais persistée. Le monde de
 *    démonstration est restauré à la sortie ; les données personnelles de
 *    l'utilisateur sont mises de côté pendant l'examen, jamais lues ni
 *    modifiées (voir `galerie/examen.ts`).
 */

export type Statut =
  /** fonctionnel et vérifié */
  | 'fonctionnel'
  /** existant mais incomplet */
  | 'incomplet'
  /** dépend du backend : hors connexion, l'écran s'ouvre mais reste dégradé */
  | 'backend'
  /** inaccessible : déclaré, jamais monté, ou morte-né */
  | 'inaccessible'
  /** non testé par les 56 vérifications existantes */
  | 'non-teste';

export type Verdict = 'a-examiner' | 'valide' | 'a-corriger' | 'ignore';

export const STATUTS: Record<Statut, { label: string; court: string; hint: string; color: string }> = {
  fonctionnel: { label: 'Fonctionnel et vérifié', court: 'Fonctionnel', hint: 'S’ouvre, se remplit, ne casse pas. Couvert par au moins une vérification.', color: '#86efac' },
  incomplet: { label: 'Existant mais incomplet', court: 'Incomplet', hint: 'S’ouvre et fonctionne, mais il manque une partie annoncée.', color: '#fcd34d' },
  backend: { label: 'Dépend du backend', court: 'Backend', hint: 'L’écran existe réellement ; sans API, il affiche un état dégradé honnête.', color: '#7dd3fc' },
  inaccessible: { label: 'Inaccessible', court: 'Inaccessible', hint: 'Déclaré dans le moteur, jamais monté ou sans effet. Ne s’ouvre pas.', color: '#f9a8d4' },
  'non-teste': { label: 'Non testé', court: 'Non testé', hint: 'Existe et s’ouvre, mais aucune vérification automatique ne le couvre.', color: '#c4b5fd' },
};

export const VERDICTS: Record<Verdict, { label: string; court: string; color: string }> = {
  'a-examiner': { label: 'À examiner', court: 'À examiner', color: 'var(--dim)' },
  valide: { label: 'Validé', court: 'Validé', color: '#86efac' },
  'a-corriger': { label: 'À corriger', court: 'À corriger', color: '#fcd34d' },
  ignore: { label: 'Écarté', court: 'Écarté', color: 'rgba(249,168,212,.75)' },
};

export type FamilleId =
  | 'cadran'
  | 'panneaux'
  | 'plein-ecran'
  | 'fenetres'
  | 'minisite'
  | 'aime'
  | 'dimensions'
  | 'menus'
  | 'etats'
  | 'conditions'
  | 'univers'
  | 'themes'
  | 'orphelins'
  | 'exterieur';

export interface Famille {
  id: FamilleId; titre: string; sous: string; ordre: number;
  /** Rendu de la carte. Par défaut `apercu` ; `fiche` pour les très gros
      composants : monter toutes les surfaces plein écran dans une grille de
      79 cartes ferait vivre quatre-vingt-seize dialogues superposés et la
      galerie se recouvrirait elle-même. La carte montre alors sa fiche
      écrite, et « Ouvrir » monte le vrai composant, une seule fois. */
  rendu?: 'apercu' | 'fiche';
}

export const FAMILLES: Famille[] = [
  { id: 'cadran', titre: 'Le cadran', sous: 'Le lieu de l’application. Dix échelles de temps, un même espace.', ordre: 1 },
  { id: 'panneaux', titre: 'Les panneaux', sous: 'Chaque panneau recensé dans le moteur, monté par App.tsx.', ordre: 2 },
  { id: 'plein-ecran', titre: 'Les surfaces plein écran', sous: 'Ce qui recouvre tout : le monde, le jour J, la mémoire, le film.', ordre: 3, rendu: 'fiche' },
  { id: 'fenetres', titre: 'Les fenêtres et formulaires', sous: 'Fiches, propositions, commandes, sous-fenêtres.', ordre: 4, rendu: 'fiche' },
  { id: 'minisite', titre: 'Le mini-site événementiel', sous: 'Le même moteur, rendu pour les visiteurs, les invités, les proches.', ordre: 5, rendu: 'fiche' },
  { id: 'aime', titre: 'AI · + · ME', sous: 'La pilule signature, ses 23 entrées et les quatre gestes du +.', ordre: 6 },
  { id: 'dimensions', titre: 'Les dix dimensions', sous: 'Les échelles de temps, et les anneaux qui les allument.', ordre: 7 },
  { id: 'menus', titre: 'Menus et sous-menus', sous: 'Barre du haut, barre d’outils, dock THE WORLD, groupes AI et ME.', ordre: 8 , rendu: 'fiche' },
  { id: 'etats', titre: 'États vides et états remplis', sous: 'Ce que dit l’application quand il n’y a rien, et quand tout est là.', ordre: 9 },
  { id: 'conditions', titre: 'Fonctionnalités conditionnelles', sous: 'Ce qui dépend d’un univers, d’un rôle ou d’une donnée présente.', ordre: 10 , rendu: 'fiche' },
  { id: 'univers', titre: 'Les différents univers', sous: 'Vie, mariage : les deux univers et ce qui bascule.', ordre: 11 },
  { id: 'themes', titre: 'Thèmes et représentations', sous: 'Six apparences, six manières de dessiner le même temps.', ordre: 12 },
  { id: 'orphelins', titre: 'Écrans orphelins ou inaccessibles', sous: 'Déclarés, jamais atteignables. Montrés comme tels, sans fabrication.', ordre: 13 , rendu: 'fiche' },
  { id: 'exterieur', titre: 'Entrées hors application', sous: 'Ce qui s’ouvre par une adresse, sans passer par le cadran.', ordre: 14 , rendu: 'fiche' },
];

/* ------------------------------------------------------------------ écrans */

export type SceneId =
  | 'monde-examen' | 'monde-fin'
  | 's-dial' | 's-dial-labels' | 's-aimebar' | 's-topbar' | 's-rail'
  | 's-rings' | 's-settings' | 's-journal' | 's-conflicts' | 's-memory' | 's-search' | 's-sky'
  | 's-account' | 's-spaces' | 's-people' | 's-person' | 's-map' | 's-budget' | 's-scenarios'
  | 's-dream' | 's-forever' | 's-soundtrack'
  | 's-menu' | 's-timeline'
  | 's-film' | 's-replay' | 's-world' | 's-liveday' | 's-constellation' | 's-soundlive'
  | 's-trailer' | 's-dreamcreate' | 's-art'
  | 's-minisite-owner' | 's-minisite-views' | 's-minisite-degrade'
  | 's-sheet' | 's-proposal' | 's-commandbar' | 's-createcard' | 's-join'
  | 's-world-places' | 's-world-people' | 's-world-trips' | 's-world-radar' | 's-world-plans'
  | 's-world-rides' | 's-world-assistant' | 's-world-position' | 's-poster' | 's-dream-countdown'
  | 's-forever-capsules' | 's-forever-book' | 's-forever-keep' | 's-settings-sections'
  | 's-etat-vide' | 's-etat-rempli' | 's-etat-degrade' | 's-etat-vierge'
  | 's-univ-life' | 's-univ-wedding' | 's-dim-screenshot'
  | 's-themes' | 's-theme-horlogerie' | 's-theme-astronomique' | 's-theme-minimaliste'
  | 's-theme-organique' | 's-theme-geometrique' | 's-theme-monochrome'
  | 's-landing' | 's-vite-deploy' | 's-api-vercel'
  | 's-preview-role' | 's-minisite-public';

export interface Fiche {
  /** Nom du composant ou de la surface, tel qu'il est écrit dans le code. */
  composant: string;
  /** Où on l'atteint aujourd'hui, en une phrase. */
  emplacement: string;
  /** Ce dont il a besoin pour exister. */
  dependances: string[];
  /** Qui est concerné. */
  roles: string[];
  /** Ce qui reste à terminer, s'il reste quelque chose. */
  reste?: string;
}

export interface Ecran {
  id: string;
  nom: string;
  fonction: string;
  famille: FamilleId;
  statut: Statut;
  scene: SceneId;
  fiche: Fiche;
  /** Classé dans l'inventaire exhaustif (par défaut vrai). */
  canon?: boolean;
  /** Aperçu non montable : la vignette porte le statut, pas une image. */
  montable?: boolean;
}

/* ---- helpers de fiche pour ne pas répéter le même squelette ---- */

const cadran: Fiche = {
  composant: 'Dial.tsx', emplacement: 'Racine de l’application — visible sur tout écran qui n’est pas en plein écran.',
  dependances: ['anneaux actifs', 'moments de l’univers courant', 'personnes', 'liens', 'thème et accent'],
  roles: ['propriétaire', 'collaborateur'],
  reste: 'Rien de bloquant. Neuf vérifications le couvrent déjà.',
};

export const ECRANS: Ecran[] = [
  /* ------------------------------------------------------------- cadran */
  {
    id: 'dial', nom: 'Le cadran', fonction: 'Lire le temps comme un espace : dix échelles, vos moments posés sur un même disque.',
    famille: 'cadran', statut: 'fonctionnel', scene: 's-dial', fiche: cadran,
  },
  {
    id: 'dial-labels', nom: 'Le cadran annoté', fonction: 'Les repères de lecture : le moment en cours, la position « maintenant », les moments posés et les provenances.',
    famille: 'cadran', statut: 'fonctionnel', scene: 's-dial-labels',
    fiche: { ...cadran, composant: 'Dial.tsx · SceneChip.tsx', emplacement: 'Sur le cadran, autour de chaque moment.', dependances: ['moments de l’univers courant'], roles: ['propriétaire'] },
  },
  {
    id: 'aimebar', nom: 'La pilule AI · + · ME', fonction: 'Rassembler l’application en trois gestes. Le lieu est le cadran ; la pilule est l’intention.',
    famille: 'cadran', statut: 'fonctionnel', scene: 's-aimebar',
    fiche: { composant: 'AimeBar.tsx', emplacement: 'Centré en bas, sur tout écran qui n’est pas en plein écran.', dependances: ['univers courant', 'panneaux'], roles: ['propriétaire'], reste: 'Le bouton central est encore un « + » : la demande d’étoile ✦ est une évolution explicitement demandée, pas un oubli.' },
  },
  {
    id: 'topbar', nom: 'Barre du haut', fonction: 'Le nom de l’œuvre, la recherche, le compte, le point de synchronisation — rien de plus.',
    famille: 'cadran', statut: 'fonctionnel', scene: 's-topbar',
    fiche: { composant: 'TopBar.tsx', emplacement: 'Haut de l’application.', dependances: ['session (si présente)'], roles: ['propriétaire', 'visiteur'], reste: 'Le bouton Google appelle le proxy OAuth hérité : à remplacer par Supabase Auth natif (mission suivante).' },
  },

  /* ---------------------------------------------------------- panneaux */
  {
    id: 'rings', nom: 'Anneaux', fonction: 'Choisir les couches de temps affichées sur le cadran, et ajouter ou retirer des anneaux.',
    famille: 'panneaux', statut: 'non-teste', scene: 's-rings',
    fiche: { composant: 'Panels.tsx · RingSheet', emplacement: 'Pilule ME › Anneaux.', dependances: ['univers (10 anneaux en vie, 10 en mariage)'], roles: ['propriétaire'], reste: 'Aucune vérification automatisée ne le couvre directement : il n’apparaît pas dans la liste des 15 panneaux testés par `preparer.cjs`.' },
  },
  {
    id: 'settings', nom: 'Réglages', fonction: 'Toute l’application : langue, fuseaux, apparence, calendriers, intégrations, données, compte.',
    famille: 'panneaux', statut: 'fonctionnel', scene: 's-settings',
    fiche: { composant: 'Settings.tsx', emplacement: 'Barre du haut, ou ME › Réglages.', dependances: ['7 sections'], roles: ['propriétaire'], reste: 'La section « Compte » dépend de Supabase ; aujourd’hui elle explique honnêtement l’indisponibilité.' },
  },
  {
    id: 'journal', nom: 'Historique', fonction: 'Chaque modification, annulable et réversible. Rien ne se perd sans trace.',
    famille: 'panneaux', statut: 'fonctionnel', scene: 's-journal',
    fiche: { composant: 'Panels.tsx · JournalSheet', emplacement: 'ME › Historique.', dependances: ['historique du commit'], roles: ['propriétaire'], reste: 'Les entrées partagées avec des collaborateurs portent la mention « partagée ».' },
  },
  {
    id: 'conflicts', nom: 'Conflits et risques', fonction: 'Ce que le moteur voit se heurter, et pourquoi — avec la possibilité d’assumer un risque nommé.',
    famille: 'panneaux', statut: 'fonctionnel', scene: 's-conflicts',
    fiche: { composant: 'Panels.tsx · ConflictsSheet', emplacement: 'AI › Conflits, AI › À risque.', dependances: ['moments de l’univers courant', 'règles'], roles: ['propriétaire'], reste: 'Dix-sept tests couvrent la détection et l’assomption de risque (dont le correctif de fenêtre).' },
  },
  {
    id: 'memory', nom: 'Mémoire vivante', fonction: 'Les photos, textes et sons laissés par les moments.',
    famille: 'panneaux', statut: 'fonctionnel', scene: 's-memory',
    fiche: { composant: 'Panels.tsx · MemorySheet', emplacement: 'ME › Mémoire vivante.', dependances: ['médias rattachés aux moments'], roles: ['propriétaire'], reste: 'Les 3 Mo maximum par média sont une limite d’aperçu local, pas du moteur.' },
  },
  {
    id: 'search', nom: 'Recherche universelle', fonction: 'Retrouver un moment, une personne, un lieu — et dire une intention en langage naturel.',
    famille: 'panneaux', statut: 'fonctionnel', scene: 's-search',
    fiche: { composant: 'CommandBar.tsx', emplacement: 'Barre du haut (/ ou Ctrl-K), pilule AI › Intention.', dependances: ['interpréteur de langage (français uniquement)'], roles: ['propriétaire'], reste: 'Les commandes en langage naturel ne comprennent que le français.' },
  },
  {
    id: 'sky', nom: 'Ciel et temps', fonction: 'La lumière réelle, la météo, les phases du jour, superposées au programme.',
    famille: 'panneaux', statut: 'fonctionnel', scene: 's-sky',
    fiche: { composant: 'Sky.tsx', emplacement: 'Barre du haut, AI › Ciel et temps.', dependances: ['Open-Meteo (facultatif : repli schématique)'], roles: ['propriétaire'], reste: 'Sans réseau, la scène est dessinée à partir du calcul solaire : elle ne ment pas.' },
  },
  {
    id: 'account', nom: 'Compte', fonction: 'La connexion et la synchronisation.',
    famille: 'panneaux', statut: 'backend', scene: 's-account',
    fiche: { composant: 'Panels.tsx · AccountSheet', emplacement: 'Barre du haut (bouton de compte).', dependances: ['Supabase Auth'], roles: ['propriétaire'], reste: 'Sans Supabase, la section explique l’indisponibilité au lieu de prétendre fonctionner.' },
  },
  {
    id: 'spaces', nom: 'Espaces partagés', fonction: 'Le temps partagé avec d’autres : créer, rejoindre, quitter un espace.',
    famille: 'panneaux', statut: 'backend', scene: 's-spaces',
    fiche: { composant: 'Panels.tsx · SpacesSheet', emplacement: 'ME › Espaces partagés.', dependances: ['/api/space'], roles: ['propriétaire', 'collaborateur'], reste: 'La lecture et la validation des codes passent entièrement par l’API, aujourd’hui fermée en préproduction.' },
  },
  {
    id: 'people', nom: 'Personnes', fonction: 'Invités, familles, prestataires : le temps des autres, avec groupes et présences.',
    famille: 'panneaux', statut: 'fonctionnel', scene: 's-people',
    fiche: { composant: 'Wedding.tsx · PeopleSheet', emplacement: 'AI › Personnes (univers mariage).', dependances: ['univers mariage'], roles: ['propriétaire', 'collaborateur'], reste: 'Hors univers mariage, l’écran affiche un état dégradé qui propose « Passer en mode Mariage » : c’est voulu et vérifié.' },
  },
  {
    id: 'person', nom: 'Fiche d’une personne', fonction: 'Le profil complet : relations, générations, régime, table, notes privées.',
    famille: 'panneaux', statut: 'non-teste', scene: 's-person',
    fiche: { composant: 'Wedding.tsx · ProfileSheet', emplacement: 'Depuis Personnes, sur une personne.', dependances: ['une personne existante'], roles: ['propriétaire'], reste: 'Aucune vérification ne l’ouvre directement : il n’est pas dans la liste des panneaux testés.' },
  },
  {
    id: 'map', nom: 'Carte et lieux', fonction: 'Les lieux du mariage, leurs horaires, leurs accès — et leur plan intérieur.',
    famille: 'panneaux', statut: 'fonctionnel', scene: 's-map',
    fiche: { composant: 'Wedding.tsx · MapSheet', emplacement: 'AI › Carte et lieux (univers mariage).', dependances: ['lieux du mariage', 'tuiles OpenStreetMap (facultatif)'], roles: ['propriétaire', 'collaborateur'] },
  },
  {
    id: 'budget', nom: 'Budget', fonction: 'La valeur du temps : estimé en pointillé, confirmé en trait plein. Aucun paiement.',
    famille: 'panneaux', statut: 'fonctionnel', scene: 's-budget',
    fiche: { composant: 'Wedding.tsx · BudgetSheet', emplacement: 'ME › Budget (univers mariage).', dependances: ['univers mariage', 'moments et documents'], roles: ['propriétaire'], reste: 'Suivi strictement déclaratif, écrit dans le code : aucun paiement n’est effectué ni simulé.' },
  },
  {
    id: 'scenarios', nom: 'Scénarios', fonction: '« Et si ? » : déplacer le réel, voir les conséquences, décider sans risque.',
    famille: 'panneaux', statut: 'fonctionnel', scene: 's-scenarios',
    fiche: { composant: 'Wedding.tsx · ScenariosSheet', emplacement: 'ME › Scénarios (univers mariage).', dependances: ['mariage actif', 'programme'], roles: ['propriétaire'], reste: 'Chaque scénario passe par une proposition : rien ne s’applique seul.' },
  },
  {
    id: 'dream', nom: 'DREAM — le salon LE MONDE AIME', fonction: 'Affiche, compte à rebours, mini-site : l’univers présenté, pas seulement organisé.',
    famille: 'panneaux', statut: 'fonctionnel', scene: 's-dream',
    fiche: { composant: 'Dream.tsx', emplacement: 'ME › Salon (4 onglets : Salon, Affiche, Compte à rebours, Mini-site).', dependances: ['univers mariage'], roles: ['propriétaire'], reste: 'Les 4 onglets sont fonctionnels ; l’onglet Mini-site se termine par une publication qui exige /api/minisite.' },
  },
  {
    id: 'forever', nom: 'FOREVER — mémoire long terme', fonction: 'Capsules scellées, livre de vie, transmission. Ce qui reste quand le temps passe.',
    famille: 'panneaux', statut: 'fonctionnel', scene: 's-forever',
    fiche: { composant: 'Forever.tsx', emplacement: 'ME › Forever (4 onglets).', dependances: ['mariage actif pour les capsules'], roles: ['propriétaire', 'famille'], reste: 'Quatre onglets : Mémoires, Capsules, Livre de vie, Conserver.' },
  },
  {
    id: 'soundtrack', nom: 'SOUNDTRACK', fonction: 'La partition du mariage, négociée avec les artistes : interventions, statuts, morceaux.',
    famille: 'panneaux', statut: 'non-teste', scene: 's-soundtrack',
    fiche: { composant: 'Soundtrack.tsx', emplacement: 'ME › Soundtrack (univers mariage).', dependances: ['univers mariage', 'prestataires'], roles: ['propriétaire', 'artiste'], reste: 'Hors univers mariage, il propose « Passer en mode Mariage ». Aucune vérification ne l’ouvre.' },
  },

  /* ---------------------------------------------------- plein écran */
  {
    id: 'film', nom: 'Film du mariage', fonction: 'La journée vue comme un film, rôle par rôle — et « et si ? » sans écrire.',
    famille: 'plein-ecran', statut: 'non-teste', scene: 's-film',
    fiche: { composant: 'Preview.tsx · PreviewOwner', emplacement: 'AI › Vivre notre mariage.', dependances: ['mariage actif', 'programme du jour J'], roles: ['propriétaire'], reste: 'Le film existe ; en dehors du mode Mariage il n’y a rien à filmer.' },
  },
  {
    id: 'replay', nom: 'Replay', fonction: 'Revoir la journée telle qu’elle a eu lieu, pas telle qu’elle était prévue.',
    famille: 'plein-ecran', statut: 'non-teste', scene: 's-replay',
    fiche: { composant: 'Preview.tsx · PreviewOwner (replay)', emplacement: 'ME › Replay.', dependances: ['mariage actif', 'au moins un moment vécu (lived)'], roles: ['propriétaire'], reste: 'Exige un mariage actif ET un vécu : c’est une lecture stricte assumée (« on n’affirme pas ce qu’on n’a pas observé »), pas un bug.' },
  },
  {
    id: 'world', nom: 'THE WORLD', fonction: 'Carte plein écran : lieux, trajets, présence, plans intérieurs, covoiturage.',
    famille: 'plein-ecran', statut: 'non-teste', scene: 's-world',
    fiche: { composant: 'World.tsx · WorldScreen', emplacement: 'AI › THE WORLD.', dependances: ['lieux', 'OpenStreetMap (facultatif)', 'position autorisée si demandée'], roles: ['propriétaire', 'invité', 'collaborateur'], reste: 'Le 9e panneau de `preparer.cjs` ouvre le salon : c’est le mini-site, pas THE WORLD. Aucune vérification ne l’ouvre.' },
  },
  {
    id: 'liveday', nom: 'Jour J · Live', fonction: 'Le déroulé réel, heure par heure : pointages, effectifs, journal, alimentation à chaud.',
    famille: 'plein-ecran', statut: 'non-teste', scene: 's-liveday',
    fiche: { composant: 'LiveDay.tsx', emplacement: 'AI › Jour J · Live.', dependances: ['mariage actif'], roles: ['propriétaire', 'coordinateur'], reste: 'Dépend du couple `universe === wedding` ET `settings.wedding` : la double condition est volontaire.' },
  },
  {
    id: 'constellation', nom: 'Constellation de vie', fonction: 'Les générations et les liens privés : voir la famille comme un ciel.',
    famille: 'plein-ecran', statut: 'non-teste', scene: 's-constellation',
    fiche: { composant: 'Constellation.tsx', emplacement: 'ME › Forever › Constellation.', dependances: ['personnes et relations'], roles: ['propriétaire', 'famille'], reste: 'Les liens marqués privés ne s’affichent que si on les demande : c’est le seul endroit où ils existent.' },
  },
  {
    id: 'soundlive', nom: 'Mode LIVE', fonction: 'DJ et musiciens en direct : coordination, retards, programme de la soirée.',
    famille: 'plein-ecran', statut: 'non-teste', scene: 's-soundlive',
    fiche: { composant: 'SoundLive.tsx', emplacement: 'AI › Mode LIVE.', dependances: ['interventions musicales'], roles: ['propriétaire', 'artiste'], reste: 'Sans intervention musicale, il affiche « Aucune intervention attribuée » : c’est honnête, pas cassé.' },
  },
  {
    id: 'trailer', nom: 'Bande-annonce', fonction: 'Votre mariage en chapitres, avec musique, photos et récit.',
    famille: 'plein-ecran', statut: 'non-teste', scene: 's-trailer',
    fiche: { composant: 'Trailer.tsx', emplacement: 'AI › Bande-annonce.', dependances: ['DREAM configuré'], roles: ['propriétaire'], reste: 'Le récit est une démonstration tant que les chapitres ne sont pas édités.' },
  },
  {
    id: 'dreamcreate', nom: 'Créer un monde', fonction: 'Quatre informations, deux portraits : le salon, l’affiche et la bande-annonce se créent aussitôt.',
    famille: 'plein-ecran', statut: 'non-teste', scene: 's-dreamcreate',
    fiche: { composant: 'DreamCreate.tsx', emplacement: 'Cœur de la barre du haut quand aucun mariage n’existe, ou DREAM › « Imaginez votre mariage ».', dependances: ['aucune : c’est l’entrée'], roles: ['propriétaire'], reste: 'L’envoi de portraits passe par `/api/upload` : sans API, l’image n’est pas conservée et un message le dit.' },
  },
  {
    id: 'art', nom: 'L’œuvre en plein écran', fonction: 'Le cadran seul, sans interface : le mode contemplation.',
    famille: 'plein-ecran', statut: 'non-teste', scene: 's-art',
    fiche: { composant: 'App.tsx (art)', emplacement: 'Touche F, ou « Plein écran · œuvre » dans la recherche.', dependances: ['cadran'], roles: ['propriétaire'], reste: 'Un seul drapeau (`art`) et une seule conséquence : le cadran occupe tout, la barre du haut disparaît.' },
  },

  /* ------------------------------------------------------- fenêtres */
  {
    id: 'sheet', nom: 'Fiche du moment', fonction: 'Le détail complet d’un moment : durée, lieu, personnes, provenance, médias, finances.',
    famille: 'fenetres', statut: 'non-teste', scene: 's-sheet',
    fiche: { composant: 'MomentSheet.tsx', emplacement: 'Clic sur un moment du cadran, ou depuis la recherche.', dependances: ['un moment existant'], roles: ['propriétaire', 'collaborateur'], reste: '`preparer.cjs` vérifie la provenance ICS et le message de prudence, mais l’écran entier n’est pas couvert.' },
  },
  {
    id: 'proposal', nom: 'Proposition', fonction: 'Une modification proposée, jamais appliquée seule : chaque changement est cochable et réversible.',
    famille: 'fenetres', statut: 'non-teste', scene: 's-proposal',
    fiche: { composant: 'ProposalModal.tsx', emplacement: 'Déplacer un moment, appliquer un scénario, résoudre un conflit.', dependances: ['une proposition'], roles: ['propriétaire'], reste: 'Le verrou de « jamais seule » est structurel : `applyProposal` passe par `commit` et l’historique.' },
  },
  {
    id: 'commandbar', nom: 'Barre de commande', fonction: 'Écrire ce qu’on veut faire, en français, et voir le moment proposé avant de l’ouvrir.',
    famille: 'fenetres', statut: 'fonctionnel', scene: 's-commandbar',
    fiche: { composant: 'CommandBar.tsx', emplacement: '/, Ctrl-K, ou AI › Intention.', dependances: ['interpréteur'], roles: ['propriétaire'], reste: '« Rendez-vous vendredi à 14 heures » produit un brouillon : rien ne s’écrit avant validation.' },
  },
  {
    id: 'createcard', nom: 'Carte « Créer »', fonction: 'Les quatre gestes du + : une intention, un moment, un temps libre, ce que vous venez de faire.',
    famille: 'fenetres', statut: 'fonctionnel', scene: 's-createcard',
    fiche: { composant: 'AimeBar.tsx · CreateCard', emplacement: 'Pilule, bouton central +.', dependances: ['aucune'], roles: ['propriétaire'], reste: 'Le glyphe est un « + » ; la forme ✦ à quatre branches est une évolution demandée.' },
  },
  {
    id: 'join', nom: 'Moment partagé reçu', fonction: 'Accepter ou reporter un moment qu’un autre vous partage.',
    famille: 'fenetres', statut: 'backend', scene: 's-join',
    fiche: { composant: 'App.tsx · joinOffer', emplacement: 'À l’ouverture d’un lien de partage.', dependances: ['/api/share'], roles: ['invité', 'collaborateur'], reste: 'Rien ne s’acceptera sans API : le moteur de partage est présent, le service est fermé.' },
  },

  /* --------------------------------------------------- mini-site */
  {
    id: 'minisite-owner', nom: 'Mini-site — configuration', fonction: 'Choisir qui peut voir, ce qui est montré, puis publier. Trois modes : privé, sur invitation, public.',
    famille: 'minisite', statut: 'backend', scene: 's-minisite-owner',
    fiche: { composant: 'DreamSite.tsx', emplacement: 'DREAM › Mini-site.', dependances: ['/api/minisite (envoi)'], roles: ['propriétaire'], reste: 'L’aperçu et les réglages fonctionnent en local ; seul l’envoi exige l’API.' },
  },
  {
    id: 'minisite-views', nom: 'Mini-site — les onze sections', fonction: 'L’affiche, le couple, le compte à rebours, le programme, les infos, les lieux, les réponses, les photos, la musique, les messages, les contributions.',
    famille: 'minisite', statut: 'backend', scene: 's-minisite-views',
    fiche: { composant: 'MiniSiteViewer.tsx · SiteView', emplacement: 'Aperçu dans DREAM › Mini-site, et à l’adresse `?site=CODE`.', dependances: ['une configuration de mini-site'], roles: ['visiteur', 'invité'], reste: 'Cinq sections sont actives par défaut ; six sont désactivées et à décider (programme, lieux, photos, musique, messages, contributions).' },
  },
  {
    id: 'minisite-degrade', nom: 'Mini-site — état dégradé', fonction: 'Ce que voit un invité quand l’API est fermée : une phrase honnête, pas un écran blanc.',
    famille: 'minisite', statut: 'backend', scene: 's-minisite-degrade',
    fiche: { composant: 'MiniSiteViewer.tsx (états erreur / code / chargement)', emplacement: '`?site=CODE` sans API.', dependances: ['API fermée'], roles: ['visiteur', 'invité'], reste: 'À vérifier en conditions réelles dès la première mission Supabase.' },
  },
  {
    id: 'preview-role', nom: 'Aperçu par rôle', fonction: 'Voir le mariage tel qu’un invité, un témoin ou un prestataire le voit.',
    famille: 'minisite', statut: 'backend', scene: 's-preview-role',
    fiche: { composant: 'PreviewViewer.tsx', emplacement: 'Adresse `?p=CODE`.', dependances: ['/api/preview'], roles: ['propriétaire (pour préparer)'], reste: 'L’écran de secours (« Cet aperçu n’est plus disponible ») existe et est honnête ; il ne remplace pas l’aperçu réel.' },
  },
  {
    id: 'minisite-public', nom: 'Mini-site public', fonction: 'Le même moteur, à une adresse, pour les personnes qui n’ont pas l’application.',
    famille: 'exterieur', statut: 'backend', scene: 's-minisite-public',
    fiche: { composant: 'main.tsx → MiniSiteViewer', emplacement: '`?site=CODE`', dependances: ['/api/minisite'], roles: ['visiteur', 'invité'], reste: 'C’est exactement la brique que la landing d’AIME doit réutiliser : le mécanisme existe, il attend son API.' },
  },

  /* -------------------------------------------------------- menus */
  {
    id: 'rail', nom: 'Barre d’outils latérale', fonction: 'Les outils de THE WORLD, déployés au survol, au clavier ou au clic.',
    famille: 'menus', statut: 'inaccessible', scene: 's-rail',
    fiche: { composant: 'SideRail.tsx', emplacement: 'THE WORLD, sur ordinateur, quand le volet latéral est fermé.', dependances: ['THE WORLD ouvert'], roles: ['propriétaire'], reste: 'Le composant existe et fonctionne, mais il n’est monté que par THE WORLD : hors de là, il est inatteignable. Aucune vérification ne le couvre.' },
  },
  {
    id: 'aime-ai', nom: 'Feuille AI', fonction: 'Ce qui nous précède et nous accompagne : le monde, les autres, leur temps.',
    famille: 'aime', statut: 'non-teste', scene: 's-aimebar',
    fiche: { composant: 'AimeBar.tsx · Sheet (ai)', emplacement: 'Pilule › AI.', dependances: ['univers courant'], roles: ['propriétaire'], reste: 'Trois groupes : Le monde, Les autres, Leur temps. Le compte affiché par une entrée correspond à un objet réel.' },
  },
  {
    id: 'aime-me', nom: 'Feuille ME', fonction: 'Ce dont je suis l’origine : mes moments, ma mémoire, mes réglages.',
    famille: 'aime', statut: 'non-teste', scene: 's-aimebar',
    fiche: { composant: 'AimeBar.tsx · Sheet (me)', emplacement: 'Pilule › ME.', dependances: ['univers courant'], roles: ['propriétaire'], reste: 'Quatre groupes : Ce que je vis, Ce dont je me souviens, Ce que je partage, Ce qui me définit.' },
  },
  {
    id: 'world-dock', nom: 'Dock THE WORLD', fonction: 'Les huit outils du monde : lieux, personnes, trajets, radar, plans, covoiturage, assistant, position.',
    famille: 'menus', statut: 'non-teste', scene: 's-world',
    fiche: { composant: 'World.tsx · DOCK + DrawerShell', emplacement: 'Bas de THE WORLD.', dependances: ['THE WORLD ouvert'], roles: ['propriétaire', 'invité'], reste: 'Le dock est identique sur ordinateur (barre latérale) et sur mobile (barre horizontale).' },
  },

  /* ------------------------------------------------- dimensions */
  {
    id: 'dim-seconde', nom: 'Seconde', fonction: 'La seconde en cours, découpée en centièmes de cadran.',
    famille: 'dimensions', statut: 'fonctionnel', scene: 's-dim-screenshot',
    fiche: { composant: 'scales.ts · getSpan(0)', emplacement: 'Bas du cadran, onglet « Seconde ».', dependances: ['rien'], roles: ['propriétaire'] },
  },
  {
    id: 'dim-minute', nom: 'Minute', fonction: 'La minute en cours, seconde par seconde.',
    famille: 'dimensions', statut: 'fonctionnel', scene: 's-dim-screenshot',
    fiche: { composant: 'scales.ts · getSpan(1)', emplacement: 'Onglet « Minute ».', dependances: ['rien'], roles: ['propriétaire'] },
  },
  {
    id: 'dim-heure', nom: 'Heure', fonction: 'L’heure en cours, minute par minute.',
    famille: 'dimensions', statut: 'fonctionnel', scene: 's-dim-screenshot',
    fiche: { composant: 'scales.ts · getSpan(2)', emplacement: 'Onglet « Heure ».', dependances: ['rien'], roles: ['propriétaire'] },
  },
  {
    id: 'dim-jour', nom: 'Jour', fonction: 'La journée qui s’écoule — et sa durée réelle les jours de changement d’heure.',
    famille: 'dimensions', statut: 'fonctionnel', scene: 's-dim-screenshot',
    fiche: { composant: 'scales.ts · getSpan(3)', emplacement: 'Onglet « Jour ».', dependances: ['moments du jour'], roles: ['propriétaire'], reste: 'Le cadran écrit explicitement « jour de 23 h » ou « 25 h » quand c’est le cas : c’est vérifié.' },
  },
  {
    id: 'dim-semaine', nom: 'Semaine', fonction: 'Sept jours, semaines ISO, premier jour configurable.',
    famille: 'dimensions', statut: 'fonctionnel', scene: 's-dim-screenshot',
    fiche: { composant: 'scales.ts · getSpan(4)', emplacement: 'Onglet « Semaine ».', dependances: ['moments de la semaine'], roles: ['propriétaire'] },
  },
  {
    id: 'dim-mois', nom: 'Mois', fonction: 'Le mois, jour par jour, avec le dimanche distingué.',
    famille: 'dimensions', statut: 'fonctionnel', scene: 's-dim-screenshot',
    fiche: { composant: 'scales.ts · getSpan(5)', emplacement: 'Onglet « Mois ».', dependances: ['moments du mois'], roles: ['propriétaire'] },
  },
  {
    id: 'dim-saison', nom: 'Saison', fonction: 'Une saison, semaine par semaine.',
    famille: 'dimensions', statut: 'fonctionnel', scene: 's-dim-screenshot',
    fiche: { composant: 'scales.ts · getSpan(6)', emplacement: 'Onglet « Saison ».', dependances: ['moments de la saison'], roles: ['propriétaire'] },
  },
  {
    id: 'dim-annee', nom: 'Année', fonction: 'L’année entière, ses mois et ses repères.',
    famille: 'dimensions', statut: 'fonctionnel', scene: 's-dim-screenshot',
    fiche: { composant: 'scales.ts · getSpan(7)', emplacement: 'Onglet « Année ».', dependances: ['moments de l’année'], roles: ['propriétaire'] },
  },
  {
    id: 'dim-decennie', nom: 'Décennie', fonction: 'Dix ans : les projets, les événements, les jalons.',
    famille: 'dimensions', statut: 'fonctionnel', scene: 's-dim-screenshot',
    fiche: { composant: 'scales.ts · getSpan(8)', emplacement: 'Onglet « Décennie ».', dependances: ['moments de la décennie'], roles: ['propriétaire'] },
  },
  {
    id: 'dim-vie', nom: 'Vie', fonction: 'L’échelle d’une vie : elle s’ouvre depuis l’année de naissance réglée, ou demande à l’être.',
    famille: 'dimensions', statut: 'fonctionnel', scene: 's-dim-screenshot',
    fiche: { composant: 'scales.ts · getSpan(9)', emplacement: 'Onglet « Vie ».', dependances: ['settings.birthYear', 'settings.birthSet'], roles: ['propriétaire'], reste: 'Si l’année de naissance n’est pas réglée, l’application le dit et propose d’ouvrir « Origines ».' },
  },
  {
    id: 'anneaux-cadran', nom: 'Les anneaux du cadran', fonction: 'Les dix dimensions du modèle et les couches de données — ce ne sont pas les mêmes dix.',
    famille: 'dimensions', statut: 'incomplet', scene: 's-rings',
    fiche: { composant: 'defaults.ts · RING_META', emplacement: 'Réglages › Anneaux, et le cadran lui-même.', dependances: ['settings.rings'], roles: ['propriétaire'], reste: 'À clarifier : « dix dimensions temporelles » (les échelles) et « dix anneaux » (les couches de données) sont deux ensembles distincts. En univers mariage, les anneaux passent à 14 libellés. La galerie les montre séparément pour que la confusion soit visible.' },
  },

  /* -------------------------------------------------------- états */
  {
    id: 'etat-vide', nom: 'État vide', fonction: 'Ce que dit l’application quand il n’y a rien : une phrase, pas un cadre blanc.',
    famille: 'etats', statut: 'non-teste', scene: 's-etat-vide',
    fiche: { composant: 'multiples (Forever, SoundLive, MemorySheet…)', emplacement: 'Partout.', dependances: ['données absentes'], roles: ['propriétaire'], reste: 'Chaque écran écrit son propre message : il n’existe pas de composant unique. C’est cohérent mais non couvert.' },
  },
  {
    id: 'etat-rempli', nom: 'État rempli', fonction: 'Le même écran avec le monde de démonstration entièrement chargé.',
    famille: 'etats', statut: 'fonctionnel', scene: 's-etat-rempli',
    fiche: { composant: 'buildWedding + ensureWorld + seedSound + ensureForever', emplacement: 'Mode Mariage › Voir la démonstration.', dependances: ['démonstration'], roles: ['propriétaire'], reste: 'La démonstration est explicitement marquée : chaque donnée fictive porte `isDemo` ou `demo`.' },
  },
  {
    id: 'etat-degrade', nom: 'État dégradé', fonction: 'Ce que montre un écran de mariage quand on est en univers Vie : une proposition, pas une erreur.',
    famille: 'etats', statut: 'fonctionnel', scene: 's-etat-degrade',
    fiche: { composant: 'Wedding.tsx, Soundtrack.tsx, PreviewPanels.tsx', emplacement: 'Ouvrir Personnes, Carte, Budget, Scénarios ou Soundtrack en univers Vie.', dependances: ['univers Vie'], roles: ['propriétaire'], reste: 'Vérifié dans `preparer.cjs` : les cinq panneaux s’ouvrent et proposent « Passer en mode Mariage ».' },
  },
  {
    id: 'etat-vierge', nom: 'Univers vierge', fonction: 'Une application neuve, sans aucune donnée : le vrai point de départ d’un nouvel utilisateur.',
    famille: 'etats', statut: 'non-teste', scene: 's-etat-vierge',
    fiche: { composant: 'store.init + boot === empty-offline', emplacement: 'Premier chargement, sans réseau.', dependances: ['stockage vide'], roles: ['propriétaire'], reste: 'C’est l’état le plus important pour l’ouverture publique : personne ne l’a encore regardé dans la galerie.' },
  },

  /* ---------------------------------------------------- conditions */
  {
    id: 'cond-universe', nom: 'Bascule d’univers', fonction: 'Vie ↔ Mariage : ce qui apparaît, ce qui disparaît, ce qui se dégrade.',
    famille: 'conditions', statut: 'fonctionnel', scene: 's-univ-life',
    fiche: { composant: 'Wedding.tsx · UniverseToggle', emplacement: 'Barre de modes, à gauche.', dependances: ['mariage actif ou démonstration'], roles: ['propriétaire'], reste: 'Changer d’univers change les dix anneaux : c’est vérifié par `preparer.cjs` (« les 10 dimensions sont déclarées »).' },
  },
  {
    id: 'cond-perm', nom: 'Permissions et rôles', fonction: 'Quatre niveaux de confiance, dits explicitement à l’écran.',
    famille: 'conditions', statut: 'incomplet', scene: 's-world',
    fiche: { composant: 'types.ts · Perm, World.tsx, lib/preview.ts', emplacement: 'THE WORLD (sélecteur de rôle), mini-site (trois modes).', dependances: ['personas'], roles: ['propriétaire', 'collaborateur', 'invité', 'visiteur'], reste: 'Aujourd’hui la vérification vit côté client et dans `api/*.js`, inactif. Tant que le Worker ne vérifie pas lui-même, rien de privé ne doit être persisté : c’est la règle posée au J-17.' },
  },
  {
    id: 'cond-horsloge', nom: 'Jour J conditionnel', fonction: 'Cet écran n’existe que si l’univers est mariage ET qu’un mariage existe.',
    famille: 'conditions', statut: 'fonctionnel', scene: 's-liveday',
    fiche: { composant: 'App.tsx (double condition)', emplacement: 'AI › Jour J · Live.', dependances: ['universe === wedding', 'settings.wedding'], roles: ['propriétaire'], reste: 'La double condition est volontaire : elle empêche d’ouvrir un jour J sans mariage.' },
  },

  /* ------------------------------------------------------- univers */
  {
    id: 'univ-life', nom: 'Univers Vie', fonction: 'Le quotidien : moments, projets, événements, personnes, documents, finances, souvenirs.',
    famille: 'univers', statut: 'fonctionnel', scene: 's-univ-life',
    fiche: { composant: 'defaults.ts · defaultSettings', emplacement: 'Univers par défaut.', dependances: ['rien'], roles: ['propriétaire'], reste: 'Dix anneaux : les échelles courtes, puis les couches de vie.' },
  },
  {
    id: 'univ-wedding', nom: 'Univers Mariage',
    fonction: 'Le même moteur, avec quatorze anneaux : programme, invités, prestataires, musique, lieux, trajets, matériel, finances, conflits, souvenirs.',
    famille: 'univers', statut: 'fonctionnel', scene: 's-univ-wedding',
    fiche: { composant: 'wedding.ts · buildWedding', emplacement: 'Bascule d’univers ‹ Mariage ›, ou « Voir la démonstration ».', dependances: ['un mariage (démo ou créé)'], roles: ['propriétaire'], reste: 'C’est ici que la question « une seule architecture pour tous les rassemblements » se posera : le moteur est générique, seuls les libellés sont nuptiaux.' },
  },

  /* -------------------------------------------------------- thèmes */
  ...(['horlogerie', 'astronomique', 'minimaliste', 'organique', 'geometrique', 'monochrome'] as const).map((id): Ecran => ({
    id: `theme-${id}`, nom: { horlogerie: 'Horlogerie', astronomique: 'Astronomique', minimaliste: 'Minimaliste', organique: 'Organique', geometrique: 'Géométrique', monochrome: 'Monochrome' }[id],
    fonction: { horlogerie: 'Noir absolu, ivoire, graduations de manufacture.', astronomique: 'Orbites, poussière d’étoiles, nuit profonde.', minimaliste: 'Presque rien. Quatre repères et la lumière.', organique: 'Encre vivante, traits qui respirent.', geometrique: 'Polygones, angles vifs, indigo électrique.', monochrome: 'Encre sur papier. Un seul ton.' }[id],
    famille: 'themes', statut: 'fonctionnel', scene: `s-theme-${id}` as SceneId,
    fiche: { composant: 'themes.ts · applyTheme', emplacement: 'Réglages › Apparence.', dependances: ['rien'], roles: ['propriétaire'], reste: id === 'monochrome' ? 'Seul thème clair : il modifie réellement toutes les variables, y compris les nuages.' : undefined },
  })),
  {
    id: 'affiche', nom: 'L’affiche', fonction: 'Huit styles d’affiche, exportés en trois formats, dessinés en SVG (donc nets à toute taille).',
    famille: 'themes', statut: 'non-teste', scene: 's-poster',
    fiche: { composant: 'Poster.tsx · PosterSVG', emplacement: 'DREAM › Affiche.', dependances: ['DREAM configuré'], roles: ['propriétaire'], reste: 'Huit styles : floral, cinéma, éditorial, méditerranéen, sauvage, étoilé, blanc, tour du monde.' },
  },

  /* ----------------------------------------------------- orphelins */
  {
    id: 'panel-menu', nom: 'Panneau « menu »', fonction: 'Déclaré dans `Panel` — aucun composant ne lui correspond.',
    famille: 'orphelins', statut: 'inaccessible', scene: 's-menu',
    fiche: { composant: 'store.ts · Panel (aucun rendu)', emplacement: 'Nulle part. `setPanel(\'menu\')` ne monte rien.', dependances: ['un composant qui n’existe pas'], roles: ['—'], reste: 'Soit le retirer de l’union, soit lui donner un contenu. La galerie le montre vide, à dessein.' },
  },
  {
    id: 'panel-timeline', nom: 'Panneau « timeline »', fonction: 'Déclaré, avec une action `setTimelineOpen`, mais jamais monté dans `App.tsx`.',
    famille: 'orphelins', statut: 'inaccessible', scene: 's-timeline',
    fiche: { composant: 'store.ts · setTimelineOpen (aucun rendu)', emplacement: 'Nulle part.', dependances: ['un composant qui n’existe pas'], roles: ['—'], reste: '`setTimelineOpen(true)` met `panel: \'timeline\'` : App.tsx ne rend rien pour cette valeur. La traduction « Journée · timeline » existe déjà.' },
  },
  {
    id: 'landing', nom: 'Landing', fonction: 'Un état `landing` et un `setLanding` qui ne fait rien. C’est l’emplacement vide de la future page publique.',
    famille: 'orphelins', statut: 'inaccessible', scene: 's-landing',
    fiche: { composant: 'store.ts · landing (no-op)', emplacement: 'Nulle part. Aucun rendu ne lit `landing`.', dependances: ['—'], roles: ['—'], reste: 'Ne pas le supprimer sans décision : c’est exactement le point d’accroche de la landing d’AIME. Il est mort aujourd’hui, et la galerie le dit.' },
  },
  {
    id: 'vite-deploy', nom: 'Variable de déploiement', fonction: '`VITE_AIME_DEPLOYMENT` est posée dans la CI, mais aucun fichier de `src/` ne la lit.',
    famille: 'orphelins', statut: 'inaccessible', scene: 's-vite-deploy',
    fiche: { composant: '—', emplacement: 'CI uniquement.', dependances: ['—'], roles: ['—'], reste: 'Si l’application doit se comporter différemment en préproduction, ce n’est pas encore implémenté. Aujourd’hui, le comportement est le même partout.' },
  },
  {
    id: 'api-vercel', nom: 'Les neuf routes `api/*.js`', fonction: 'Backend écrit pour Vercel/Netlify : il ne s’exécute pas sur Workers.',
    famille: 'orphelins', statut: 'inaccessible', scene: 's-api-vercel',
    fiche: { composant: 'api/*.js (10 fichiers)', emplacement: 'Aucun : le Worker répond 404 JSON sur `/api`.', dependances: ['un runtime Vercel/Netlify'], roles: ['—'], reste: 'Ces fichiers contiennent la logique d’autorisation à porter dans le Worker. Ne pas les supprimer avant le portage : ils sont la référence.' },
  },
  {
    id: 'dreamcompanion', nom: 'Compagnon du salon', fonction: 'Le panneau latéral du salon DREAM : il guide, il propose, il ne décide pas.',
    famille: 'orphelins', statut: 'non-teste', scene: 's-dream',
    fiche: { composant: 'DreamCompanion.tsx', emplacement: 'DREAM › Salon, section « LMA-COMPANION ».', dependances: ['DREAM configuré'], roles: ['propriétaire'], reste: 'Il est bien monté, mais uniquement à l’intérieur du salon, et aucune vérification ne le couvre séparément.' },
  },

  /* ----------------------------------------------------- extérieur */
  {
    id: 'ext-site', nom: '`?site=` — mini-site public', fonction: 'Une adresse qui rend le mini-site, sans passer par le cadran.',
    famille: 'exterieur', statut: 'backend', scene: 's-minisite-public',
    fiche: { composant: 'main.tsx → MiniSiteViewer', emplacement: '`/?site=CODE`', dependances: ['/api/minisite'], roles: ['visiteur'], reste: 'C’est la seule voie d’accès pour quelqu’un qui n’a pas de compte : elle doit être sécurisée avant toute publication.' },
  },
  {
    id: 'ext-preview', nom: '`?p=` — aperçu par rôle', fonction: 'Une adresse qui rend un aperçu de mariage, pour un rôle donné.',
    famille: 'exterieur', statut: 'backend', scene: 's-preview-role',
    fiche: { composant: 'main.tsx → PreviewViewer', emplacement: '`/?p=CODE`', dependances: ['/api/preview'], roles: ['invité'], reste: 'Un lien seul ne doit jamais suffire pour des données privées : c’est la règle validée, et elle n’est pas encore appliquée ici.' },
  },
];

/* ---------------------------------------------------------- exhaustif */

/** Entrées de la pilule AIME, telles qu'elles sont écrites dans `lib/aime.ts`. */
export interface AimeEntree { id: string; cote: 'ai' | 'me'; label: string; hint: string; univers: 'tous' | 'mariage'; }

export const AIME_ENTREES: AimeEntree[] = [
  { id: 'ciel', cote: 'ai', label: 'Ciel & temps', hint: 'La lumière réelle, la météo, les phases du jour.', univers: 'tous' },
  { id: 'conflits', cote: 'ai', label: 'Conflits', hint: 'Ce que le moteur voit se heurter, et pourquoi.', univers: 'tous' },
  { id: 'risques', cote: 'ai', label: 'À risque', hint: 'Ce qui pourrait ne pas tenir : conditions non remplies, logistique fragile.', univers: 'tous' },
  { id: 'monde', cote: 'ai', label: 'THE WORLD', hint: 'Carte plein écran : lieux, trajets, présence.', univers: 'tous' },
  { id: 'carte', cote: 'ai', label: 'La carte au centre', hint: 'Poser le monde au cœur du cadran.', univers: 'tous' },
  { id: 'personnes', cote: 'ai', label: 'Personnes', hint: 'Invités, familles, prestataires : le temps des autres.', univers: 'mariage' },
  { id: 'lieux', cote: 'ai', label: 'Carte & lieux', hint: 'Les lieux du mariage, leurs horaires, leurs accès.', univers: 'mariage' },
  { id: 'film', cote: 'ai', label: 'Vivre notre mariage', hint: 'La journée vue comme un film, rôle par rôle.', univers: 'mariage' },
  { id: 'trailer', cote: 'ai', label: 'Bande-annonce', hint: 'Votre mariage en chapitres.', univers: 'mariage' },
  { id: 'live', cote: 'ai', label: 'Mode LIVE', hint: 'DJ et musiciens, en direct.', univers: 'mariage' },
  { id: 'jourj', cote: 'ai', label: 'Jour J · Live', hint: 'Le déroulé réel, heure par heure.', univers: 'mariage' },
  { id: 'anneaux', cote: 'me', label: 'Anneaux', hint: 'Quelles couches de temps afficher sur le cadran.', univers: 'tous' },
  { id: 'memoire', cote: 'me', label: 'Mémoire vivante', hint: 'Photos, textes et sons laissés par les moments.', univers: 'tous' },
  { id: 'forever', cote: 'me', label: 'Forever', hint: 'Capsules scellées, livre de vie, transmissions.', univers: 'tous' },
  { id: 'replay', cote: 'me', label: 'Replay', hint: 'Revoir la journée telle qu’elle a eu lieu, pas telle qu’elle était prévue.', univers: 'mariage' },
  { id: 'journal', cote: 'me', label: 'Historique', hint: 'Chaque modification, annulable, réversible.', univers: 'tous' },
  { id: 'origines', cote: 'me', label: 'Origines', hint: 'L’année de naissance qui ouvre l’échelle d’une vie.', univers: 'tous' },
  { id: 'soundtrack', cote: 'me', label: 'Soundtrack', hint: 'La partition du mariage, négociée avec les artistes.', univers: 'mariage' },
  { id: 'budget', cote: 'me', label: 'Budget', hint: 'La valeur du temps : estimé, confirmé, encaissé.', univers: 'mariage' },
  { id: 'scenarios', cote: 'me', label: 'Scénarios', hint: 'Et si ? Déplacer le réel, voir les conséquences.', univers: 'mariage' },
  { id: 'salon', cote: 'me', label: 'Salon', hint: 'LE MONDE AIME : affiche, compte à rebours, mini-site.', univers: 'mariage' },
  { id: 'espaces', cote: 'me', label: 'Espaces partagés', hint: 'Le temps partagé avec d’autres.', univers: 'tous' },
  { id: 'reglages', cote: 'me', label: 'Réglages', hint: 'Langue, apparence, fuseaux, intégrations, données.', univers: 'tous' },
];

/** Les onze sections du mini-site, avec leur état par défaut. */
export const SECTIONS_SITE: { id: string; label: string; defaut: boolean; note: string }[] = [
  { id: 'poster', label: 'Affiche', defaut: true, note: 'L’affiche en ouverture, dessinée en SVG.' },
  { id: 'couple', label: 'Présentation du couple', defaut: true, note: 'Portraits et texte de votre choix.' },
  { id: 'countdown', label: 'Compte à rebours', defaut: true, note: 'Années, mois, jours, heures, minutes, secondes, et vos jalons.' },
  { id: 'program', label: 'Programme', defaut: false, note: 'Seulement les moments que vous cochez.' },
  { id: 'info', label: 'Informations pratiques', defaut: true, note: 'Accès, hébergement, dress code.' },
  { id: 'venues', label: 'Lieux', defaut: false, note: 'Seulement les lieux cochés ; jamais un domicile.' },
  { id: 'rsvp', label: 'Réponse à l’invitation', defaut: true, note: 'Les réponses arrivent dans votre salon.' },
  { id: 'photos', label: 'Photographies', defaut: false, note: 'Seulement celles que vous choisissez.' },
  { id: 'music', label: 'Musiques', defaut: false, note: 'Les morceaux cochés, avec leur lecteur officiel.' },
  { id: 'messages', label: 'Messages', defaut: false, note: 'Les mots d’invités que vous choisissez d’afficher.' },
  { id: 'contrib', label: 'Souvenirs et contributions', defaut: false, note: 'Photos, dessins, sons, textes — jamais publiés sans validation.' },
];

/** Les quatre gestes du bouton central. */
export const GESTES: { id: string; label: string; hint: string }[] = [
  { id: 'intention', label: 'Une intention', hint: '« Rendez-vous vendredi à 14 heures »' },
  { id: 'moment', label: 'Un moment', hint: 'Le formulaire complet : durée, lieu, personnes.' },
  { id: 'libre', label: 'Un temps libre', hint: 'Trouver la première plage où personne ne vous attend.' },
  { id: 'rapide', label: 'Ce que vous venez de faire', hint: 'Hier, maintenant : inscrire un instant déjà vécu.' },
];

/** Les huit outils de THE WORLD. */
export const DOCK_WORLD: { id: string; label: string; kicker: string }[] = [
  { id: 'places', label: 'Lieux', kicker: 'Chaque lieu a une histoire' },
  { id: 'people', label: 'Personnes', kicker: 'Qui est où, et pourquoi on le sait' },
  { id: 'trips', label: 'Trajets & logistique', kicker: 'Heures de départ et incompatibilités' },
  { id: 'radar', label: 'Radar', kicker: 'Autour de vous, positions autorisées' },
  { id: 'plans', label: 'Plan intérieur', kicker: 'Distinct de la carte GPS' },
  { id: 'rides', label: 'Covoiturage', kicker: 'Acceptation mutuelle' },
  { id: 'assistant', label: 'Assistant WORLD', kicker: 'Il respecte les permissions' },
  { id: 'position', label: 'Partager ma position', kicker: 'Volontaire, temporaire, révocable' },
];

/* ------------------------------------------------------------- comptes */

export const compteParStatut = (list: Ecran[], s: Statut) => list.filter((e) => e.statut === s).length;

/**
 * Chiffres de référence. Ils sont calculés depuis les constantes ci-dessus :
 * si un écran est ajouté, le compte suit. Aucun de ces nombres n'est inventé.
 */
export function inventaire() {
  const canon = ECRANS.filter((e) => e.canon !== false);
  return {
    total: canon.length,
    familles: FAMILLES.length,
    statuts: Object.fromEntries((Object.keys(STATUTS) as Statut[]).map((k) => [k, compteParStatut(canon, k)])) as Record<Statut, number>,
    aime: AIME_ENTREES.length,
    sections: SECTIONS_SITE.length,
    gestes: GESTES.length,
    dock: DOCK_WORLD.length,
  };
}
