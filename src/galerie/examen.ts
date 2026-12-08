/**
 * GALERIE — contexte d'examen isolé et réversible
 * -------------------------------------------------
 * La galerie regarde de VRAIS composants. Pour qu'elle ne touche jamais aux
 * données de la personne qui examine, elle installe un monde de démonstration
 * et met le monde réel de côté en mémoire. À la sortie, elle le remet
 * exactement en place — octet pour octet, y compris la copie locale.
 *
 * Ce que ce fichier garantit, et comment :
 *
 *  1. Le monde de démonstration est construit par les ACTIONS RÉELLES
 *     (`loadWedding`, `ensureForever`) — pas par une copie de leur logique.
 *     Si la démonstration évolue un jour, la galerie suit sans rien changer.
 *
 *  2. Rien n'est écrit dans le stockage de la personne : la clé locale est
 *     relevée à l'entrée et réécrite à la sortie (plusieurs fois, pour couvrir
 *     l'écriture différée de 250 ms du store). L'espace de travail est remplacé
 *     par un identifiant bidon : toute synchronisation accidentelle part dans
 *     le vide au lieu de toucher le vrai espace.
 *
 *  3. Les réglages d'examen (thème, univers, langue…) sont une SURCOUCHE.
 *     Le monde de démonstration n'est jamais modifié par un changement
 *     d'apparence : on empile, on dépile.
 */

import { useApp, type Panel } from '../lib/store';
import { applyTheme } from '../lib/themes';
import type { Data, HistoryEntry, Settings } from '../lib/types';

const LS = 'horsloge:v1';
const LS_ANON = 'horsloge:anon';
/** Espace de travail factice : 15 caractères, valide, mais sans propriétaire. */
const WORKSPACE_EXAMEN = 'galerie-examen';
const CLE_SURCOUCHE = 'aime:galerie:surcouche';

/** Tout ce que la galerie doit rendre intact en sortant. */
interface Instantane {
  data: Data; settings: Settings; history: HistoryEntry[]; cursor: number;
  workspace: string; user: { id: string; email: string } | null;
  sync: 'idle' | 'saving' | 'synced' | 'offline' | 'error';
  dirty: boolean; syncedAt: number; seeded: boolean; changeSeq: number;
  focus: number; follow: boolean; zoom: number; zoomTarget: number;
  panel: Panel; panelRisk: boolean; selected: { id: string; occ: number } | null; selRing: string | null;
  draft: unknown; proposal: unknown; preview: unknown;
  film: boolean; horsLoge: boolean; art: boolean; worldOpen: boolean; soundLive: boolean;
  trailerOpen: boolean; dreamCreate: boolean; replayOpen: boolean; constellationOpen: boolean;
  foreverSim: number | null; toasts: unknown[]; queued: unknown[]; joinOffer: unknown;
  profileId: string | null; mapSel: string | null; peopleGroup: string; dreamTab: string; foreverTab: string;
  local: string | null; localAnon: string | null; theme: Settings['theme']; accent: string;
}

/** Le monde de démonstration installé, gardé pour savoir s'il faut le retirer. */
interface EtatExamen { actif: boolean; demoWorkspace: string; entre: number }

let instantane: (Instantane & { entre: number }) | null = null;
let dernierEchec = '';
export const echecExamen = () => dernierEchec;
let marqueursDeRestauration: number[] = [];

/** Signale que le monde réel est chargé : on ne photographie pas un monde vide. */
let pret = false;
export const mondeReelPret = () => pret;

export const examen = {
  actif: () => !!instantane,
  /** Le store a fini de charger : l'instantané peut être pris sans risque. */
  marquerPret: () => { pret = true; },
  depuis: () => (instantane ? instantane.entre : null),

  /**
   * Entrer en examen. Idempotent : appeler deux fois ne perd pas l'instantané.
   * Renvoie `false` si l'entrée a échoué (le store n'est alors pas touché).
   */
  entrer(): boolean {
    if (instantane) return true;
    const s = useApp.getState();
    const local = typeof localStorage !== 'undefined' ? localStorage.getItem(LS) : null;
    const localAnon = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_ANON) : null;
    instantane = {
      data: s.data, settings: s.settings, history: s.history, cursor: s.cursor,
      workspace: s.workspace, user: s.user, sync: s.sync, dirty: s.dirty, syncedAt: s.syncedAt,
      seeded: s.seeded, changeSeq: s.changeSeq, focus: s.focus, follow: s.follow, zoom: s.zoom, zoomTarget: s.zoomTarget,
      panel: s.panel, panelRisk: s.panelRisk, selected: s.selected, selRing: s.selRing as string | null,
      draft: s.draft, proposal: s.proposal, preview: s.preview,
      film: s.film, horsLoge: s.horsLoge, art: s.art, worldOpen: s.worldOpen, soundLive: s.soundLive,
      trailerOpen: s.trailerOpen, dreamCreate: s.dreamCreate, replayOpen: s.replayOpen, constellationOpen: s.constellationOpen,
      foreverSim: s.foreverSim, toasts: s.toasts, queued: s.queued, joinOffer: s.joinOffer,
      profileId: s.profileId, mapSel: s.mapSel, peopleGroup: s.peopleGroup, dreamTab: s.dreamTab, foreverTab: s.foreverTab,
      local, localAnon, theme: s.settings.theme, accent: s.settings.accent,
      entre: Date.now(),
    } as Instantane & { entre: number };

    try {
      /* Un espace de travail factice : toute écriture part dans le vide. */
      useApp.setState({ workspace: WORKSPACE_EXAMEN, user: null });

      /* Un monde vierge, puis les actions réelles construisent la démonstration.
         `settings.forever` et `settings.spaces` sont mis de côté : la mémoire
         personnelle et les espaces partagés ne doivent pas apparaître ici. */
      useApp.setState((st) => ({
        data: { moments: {}, links: {}, people: {} },
        settings: { ...st.settings, wedding: undefined, universe: 'life', forever: undefined, spaces: [], castId: undefined },
        history: [], cursor: 0, panel: null, selected: null, draft: null, proposal: null, preview: null,
        film: false, horsLoge: false, art: false, worldOpen: false, soundLive: false,
        trailerOpen: false, dreamCreate: false, replayOpen: false, constellationOpen: false,
        foreverSim: null, toasts: [], queued: [], joinOffer: null, profileId: null, mapSel: null,
      }));
      useApp.getState().loadWedding();
      useApp.getState().ensureForever();
      useApp.getState().setUniverse('wedding');
      return true;
    } catch (e) {
      /* Si la démonstration ne peut pas être construite, on remet tout et on
         ne prétend pas être en examen. L'erreur est conservée pour être dite
         à l'écran : un échec silencieux ferait croire à un monde vide. */
      if (typeof console !== 'undefined') console.warn('[galerie] examen impossible', e);
      dernierEchec = e instanceof Error ? e.message : String(e);
      this.sortir();
      return false;
    }
  },

  /** Sortir : le monde réel revient exactement tel qu'il était. */
  sortir(): void {
    const snap = instantane;
    if (!snap) return;
    instantane = null;

    /* `settings` est restauré par la pile de surcouches (voir `regler`/`rendre`),
       qui a capturé l'état le plus récent : une seule source de vérité. */
    useApp.setState({
      data: snap.data, history: snap.history, cursor: snap.cursor,
      workspace: snap.workspace, user: snap.user, sync: snap.sync, dirty: snap.dirty, syncedAt: snap.syncedAt,
      seeded: snap.seeded, changeSeq: snap.changeSeq, focus: snap.focus, follow: snap.follow, zoom: snap.zoom, zoomTarget: snap.zoomTarget,
      panel: snap.panel, panelRisk: snap.panelRisk, selected: snap.selected, selRing: snap.selRing,
      draft: snap.draft, proposal: snap.proposal, preview: snap.preview,
      film: snap.film, horsLoge: snap.horsLoge, art: snap.art, worldOpen: snap.worldOpen, soundLive: snap.soundLive,
      trailerOpen: snap.trailerOpen, dreamCreate: snap.dreamCreate, replayOpen: snap.replayOpen, constellationOpen: snap.constellationOpen,
      foreverSim: snap.foreverSim, toasts: snap.toasts, queued: snap.queued, joinOffer: snap.joinOffer,
      profileId: snap.profileId, mapSel: snap.mapSel, peopleGroup: snap.peopleGroup,
      dreamTab: snap.dreamTab, foreverTab: snap.foreverTab,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);

    /* Aucune surcouche de scène ne doit survivre. */
    surcouches.toutRetirer();
    useApp.setState({ settings: snap.settings });
    /* L'apparence est une variable globale : on la remet explicitement. */
    applyTheme(snap.theme, snap.accent);

    /* La copie locale : le store écrit avec 250 ms de retard. On réécrit la
       valeur d'origine maintenant, puis deux fois pour couvrir cette fenêtre
       et une éventuelle synchronisation différée. */
    for (const id of marqueursDeRestauration) window.clearTimeout(id);
    marqueursDeRestauration = [];
    const remettre = () => {
      try {
        if (snap.local === null) localStorage.removeItem(LS); else localStorage.setItem(LS, snap.local);
        if (snap.localAnon === null) localStorage.removeItem(LS_ANON); else localStorage.setItem(LS_ANON, snap.localAnon);
      } catch { /* quota ou mode privé : rien à restaurer */ }
    };
    remettre();
    /* Le store écrit sa copie locale 250 ms après une modification, et pousse
       parfois 1,5 s plus tard. Quatre reprises couvrent largement la fenêtre ;
       au-delà, plus rien ne peut être en vol. */
    for (const d of [320, 900, 1700, 3000]) marqueursDeRestauration.push(window.setTimeout(remettre, d));
  },
};

/* ------------------------------------------------------ surcouche réglages */

/**
 * La surcouche ne contient QUE des réglages d'examen. Elle est volontairement
 * hors du store : changer de thème dans la galerie ne doit pas entrer dans
 * l'historique ni déclencher une écriture.
 */
export type Surcouche = Partial<Pick<Settings, 'theme' | 'universe' | 'lang' | 'hour12' | 'motion' | 'showSeconds' | 'showDate' | 'showNumerals'>>;

export function lireSurcouche(): Surcouche {
  try { return JSON.parse(localStorage.getItem(CLE_SURCOUCHE) || '{}') as Surcouche; } catch { return {}; }
}

export function ecrireSurcouche(s: Surcouche): void {
  try { localStorage.setItem(CLE_SURCOUCHE, JSON.stringify(s)); } catch { /* ignore */ }
}

/** Applique une surcouche à des réglages, sans jamais muter l'original. */
export const avecSurcouche = (base: Settings, sup: Surcouche): Settings => ({ ...base, ...sup });


/* ------------------------------------------------------- pile de surcouches */

/**
 * Les scènes ont besoin de régler temporairement l'univers, le thème ou la
 * langue. Le faire écrire dans le store réel serait une faute : un composant
 * pourrait alors persister ces réglages. On empile donc les écarts, et on
 * recompose les réglages à chaque changement de scène — jamais de restauration
 * « à l'aveugle » d'un instantané périmé, qui écrasait les réglages voisins.
 *
 * Ordre d'application : de la première surcouche posée à la dernière. Une
 * scène peut donc hériter du thème choisi dans la galerie et forcer l'univers.
 */
type SurcoucheScene = Record<string, unknown>;

/** Une surcouche = les clés qu'elle impose + les valeurs qu'elle a trouvées. */
interface Pose { patch: SurcoucheScene; avant: SurcoucheScene }
const poses = new Map<string, Pose>();

/**
 * Recalcule les réglages à partir de l'ÉTAT RÉEL, jamais d'une copie : c'est
 * la seule façon de ne pas perdre une clé que personne ne modifie. On part de
 * `useApp.getState().settings`, on rend les valeurs d'origine des clés posées,
 * puis on réapplique chaque surcouche dans l'ordre où elle a été posée.
 *
 * La version précédente appliquait `{...actuelle, ...patch}` : avec plusieurs
 * vignettes montées, chacune repartait d'un instantané qui ignorait la clé
 * posée par la voisine, et la dernière effaçait `wedding`. C'était un vrai
 * défaut de conception, pas un détail.
 */
function recomposer() {
  const actuel = useApp.getState().settings as unknown as Record<string, unknown>;
  const fusion: Record<string, unknown> = { ...actuel };
  /* 1. rendre les valeurs d'origine de toutes les clés posées */
  for (const p of poses.values()) for (const k of Object.keys(p.avant)) fusion[k] = p.avant[k];
  /* 2. réappliquer les surcouches dans l'ordre de pose */
  for (const p of poses.values()) Object.assign(fusion, p.patch);
  useApp.setState({ settings: fusion as unknown as Settings });
}

/**
 * Une seule surcouche active à la fois, par construction : dans la galerie,
 * une seule vignette est ouverte en grand, et c'est la seule qui a le droit
 * de régler quelque chose. Les vignettes de la grille ne règlent RIEN — elles
 * montrent le monde de démonstration tel qu'il est.
 */
export const surcouches = {
  /* Conservés pour la compatibilité de l'entrée/sortie d'examen. */
  socle(_s: Settings) { void _s; },
  actuel: (): Settings | null => null,

  poser(cle: string, patch: SurcoucheScene | null) {
    if (!patch) return this.retirer(cle);
    /* On capture l'« avant » sur les réglages RÉELS, une seule fois par clé :
       si la clé est reposée (nouvelle vignette), ses valeurs d'origine ne
       doivent pas devenir celles de la surcouche précédente. */
    if (!poses.has(cle)) {
      const actuel = useApp.getState().settings as unknown as Record<string, unknown>;
      const avant: SurcoucheScene = {};
      for (const k of Object.keys(patch)) avant[k] = actuel[k];
      poses.set(cle, { patch, avant });
    } else {
      poses.set(cle, { ...poses.get(cle) as Pose, patch });
    }
    recomposer();
  },

  retirer(cle: string) {
    if (!poses.has(cle)) return;
    poses.delete(cle);
    recomposer();
  },

  toutRetirer() {
    if (!poses.size) return;
    poses.clear();
    recomposer();
  },
};
