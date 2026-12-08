/**
 * AIME — le vocabulaire de l'interface signature.
 * AI · + · ME
 *
 * Trois régimes de temps, pas trois menus :
 *   AI  — ce qui nous précède et nous accompagne : le monde, les autres, ce que le moteur observe.
 *   +   — le geste d'inscrire un point dans le temps.
 *   ME  — ce dont je suis l'origine : mes moments, ma mémoire, mes réglages.
 *
 * Ce fichier ne contient aucune donnée et ne modifie rien : il range les
 * fonctionnalités qui existent déjà sous l'une des trois entrées.
 * Aucune fonctionnalité n'apparaît dans deux groupes.
 */
import type { LucideIcon } from 'lucide-react';
import {
  Aperture, BookOpen, CalendarHeart, CloudSun, Compass, Crosshair, Film, GitBranch, History, Image as ImageIcon,
  Layers, Map as MapIcon, Music2, Radio, Settings2, Share2, ShieldAlert, Sparkles, TriangleAlert, Users, Wallet, CalendarClock, Clapperboard,
} from 'lucide-react';
import { useApp, type Panel } from './store';
import { pendingConditions } from './engine';

export interface Universe {
  wedding: boolean;
  hasWedding: boolean;
}

export interface AimeEntry {
  id: string;
  label: string;
  hint?: string;
  /**
   * Un compte, quand l'entrée en porte un — jamais un ornement : il doit
   * correspondre à un objet réel du moteur (conflits, conditions, jours).
   * Absent = l'entrée n'a pas de quantité à annoncer.
   */
  count?: () => number | null;
  icon: LucideIcon;
  /** disponible dans l'univers courant ? */
  keep: (u: Universe) => boolean;
  run: () => void;
}

export const sideOfPanel = (p: Panel): 'ai' | 'me' | null =>
  p === 'sky' || p === 'conflicts' || p === 'people' || p === 'person' || p === 'map' ? 'ai'
  : p === 'rings' || p === 'memory' || p === 'forever' || p === 'journal' || p === 'soundtrack' || p === 'budget' || p === 'scenarios' || p === 'dream' || p === 'spaces' || p === 'settings' || p === 'account' ? 'me'
  : null;

export function aimeEntries(): Record<'ai' | 'me', AimeEntry[]> {
  const A = useApp.getState;
  const close = () => A().setPanel(null);

  const ai: AimeEntry[] = [
    {
      id: 'ciel', label: 'Ciel & temps', hint: 'La lumière réelle, la météo, les phases du jour.',
      icon: CloudSun, keep: () => true,
      run: () => A().setPanel('sky'),
    },
    {
      id: 'conflits', label: 'Conflits', hint: 'Ce que le moteur voit se heurter, et pourquoi.',
      icon: TriangleAlert, keep: () => true,
      run: () => A().setPanel('conflicts'),
    },
    {
      id: 'risques', label: 'À risque', hint: 'Ce qui pourrait ne pas tenir : conditions non remplies, logistique fragile.',
      icon: ShieldAlert, keep: () => true,
      // Même fenêtre que la fiche : la pastille ne peut pas mentir sur son contenu.
      count: () => pendingConditions(A().data, A().settings).count || null,
      run: () => A().setPanel('conflicts', { risk: true }),
    },
    {
      id: 'monde', label: 'THE WORLD', hint: 'Carte plein écran : lieux, trajets, présence.',
      icon: Compass, keep: () => true,
      run: () => { close(); A().openWorld(); },
    },
    {
      id: 'carte', label: 'La carte au centre', hint: 'Poser le monde au cœur du cadran.',
      icon: Crosshair, keep: () => true,
      run: () => { close(); A().setWorld(!A().world); },
    },
    {
      id: 'personnes', label: 'Personnes', hint: 'Invités, familles, prestataires : le temps des autres.',
      icon: Users, keep: (u) => u.wedding,
      run: () => A().setPanel('people'),
    },
    {
      id: 'lieux', label: 'Carte & lieux', hint: 'Les lieux du mariage, leurs horaires, leurs accès.',
      icon: MapIcon, keep: (u) => u.wedding,
      run: () => A().setPanel('map'),
    },
    {
      id: 'film', label: 'Vivre notre mariage', hint: 'La journée vue comme un film, rôle par rôle.',
      icon: Film, keep: (u) => u.wedding && u.hasWedding,
      run: () => { close(); A().setFilm(true); },
    },
    {
      id: 'trailer', label: 'Bande-annonce', hint: 'Votre mariage en chapitres.',
      icon: Aperture, keep: (u) => u.wedding && u.hasWedding,
      run: () => { close(); A().setTrailer(true); },
    },
    {
      id: 'live', label: 'Mode LIVE', hint: 'DJ et musiciens, en direct.',
      icon: Radio, keep: (u) => u.wedding && u.hasWedding,
      run: () => { close(); A().setSoundLive(true, null); },
    },
    {
      id: 'jourj', label: 'Jour J · Live', hint: 'Le déroulé réel, heure par heure.',
      icon: CalendarHeart, keep: (u) => u.wedding && u.hasWedding,
      run: () => { close(); A().setHorsLoge(true); },
    },
  ];

  const me: AimeEntry[] = [
    {
      id: 'anneaux', label: 'Anneaux', hint: 'Quelles couches de temps afficher sur le cadran.',
      icon: Layers, keep: () => true,
      run: () => A().setPanel('rings'),
    },
    {
      id: 'memoire', label: 'Mémoire vivante', hint: 'Photos, textes et sons laissés par les moments.',
      icon: ImageIcon, keep: () => true,
      run: () => A().setPanel('memory'),
    },
    {
      id: 'forever', label: 'Forever', hint: 'Capsules scellées, livre de vie, transmissions.',
      icon: BookOpen, keep: () => true,
      run: () => A().openForever(),
    },
    {
      id: 'replay', label: 'Replay', hint: 'Revoir la journée telle qu’elle a eu lieu, pas telle qu’elle était prévue.',
      icon: Clapperboard, keep: (u) => u.hasWedding,
      run: () => { close(); A().setReplay(true); },
    },
    {
      id: 'journal', label: 'Historique', hint: 'Chaque modification, annulable, réversible.',
      icon: History, keep: () => true,
      run: () => A().setPanel('journal'),
    },
    {
      id: 'origines', label: 'Origines', hint: 'L’année de naissance qui ouvre l’échelle d’une vie.',
      icon: CalendarClock, keep: () => true,
      run: () => A().openSettings('calendars'),
    },
    {
      id: 'soundtrack', label: 'Soundtrack', hint: 'La partition du mariage, négociée avec les artistes.',
      icon: Music2, keep: (u) => u.wedding,
      run: () => A().setPanel('soundtrack'),
    },
    {
      id: 'budget', label: 'Budget', hint: 'La valeur du temps : estimé, confirmé, encaissé.',
      icon: Wallet, keep: (u) => u.wedding,
      run: () => A().setPanel('budget'),
    },
    {
      id: 'scenarios', label: 'Scénarios', hint: 'Et si ? Déplacer le réel, voir les conséquences.',
      icon: GitBranch, keep: (u) => u.wedding,
      run: () => A().setPanel('scenarios'),
    },
    {
      id: 'salon', label: 'Salon', hint: 'LE MONDE AIME : affiche, compte à rebours, mini-site.',
      icon: Sparkles, keep: (u) => u.wedding,
      run: () => A().openDream('lobby'),
    },
    {
      id: 'espaces', label: 'Espaces partagés', hint: 'Le temps partagé avec d’autres.',
      icon: Share2, keep: () => true,
      run: () => A().setPanel('spaces'),
    },
    {
      id: 'reglages', label: 'Réglages', hint: 'Langue, apparence, fuseaux, intégrations, données.',
      icon: Settings2, keep: () => true,
      run: () => A().openSettings(),
    },
  ];

  return { ai, me };
}

