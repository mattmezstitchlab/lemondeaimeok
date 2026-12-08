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
  CalendarHeart, CloudSun, Compass, GitBranch, History, Image as ImageIcon,
  Layers, Music2, Settings2, Share2, Sparkles, TriangleAlert, Users, Wallet,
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
      id: 'ciel', label: 'Programme & ciel', hint: 'Moments de la journée, lumière et météo.',
      icon: CloudSun, keep: () => true,
      run: () => A().setPanel('sky'),
    },
    {
      id: 'conflits', label: 'Conflits & risques', hint: 'Chevauchements, conditions en attente et solutions.',
      icon: TriangleAlert, keep: () => true,
      count: () => pendingConditions(A().data, A().settings).count || null,
      run: () => A().setPanel('conflicts'),
    },
    {
      id: 'monde', label: 'Carte & lieux', hint: 'Lieux, trajets, présence et carte au cœur du cadran.',
      icon: Compass, keep: () => true,
      run: () => { close(); A().openWorld(); },
    },
    {
      id: 'personnes', label: 'Personnes', hint: 'Invités, familles, prestataires : le temps des autres.',
      icon: Users, keep: (u) => u.wedding,
      run: () => A().setPanel('people'),
    },
    {
      id: 'jourj', label: 'Jour J', hint: 'Déroulé réel, coordination et musique en direct.',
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
      id: 'memoire', label: 'Mémoire', hint: 'Souvenirs, replay, capsules et transmission.',
      icon: ImageIcon, keep: () => true,
      run: () => A().setPanel('memory'),
    },
    {
      id: 'journal', label: 'Historique', hint: 'Chaque modification, annulable, réversible.',
      icon: History, keep: () => true,
      run: () => A().setPanel('journal'),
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
      id: 'salon', label: 'Mini-site', hint: 'Modifier votre faire-part, les informations et le partage.',
      icon: Sparkles, keep: (u) => u.wedding,
      run: () => A().openDream('minisite'),
    },
    {
      id: 'espaces', label: 'Espaces partagés', hint: 'Le temps partagé avec d’autres.',
      icon: Share2, keep: () => true,
      run: () => A().setPanel('spaces'),
    },
    {
      id: 'reglages', label: 'Réglages', hint: 'Identité, origines, langue, apparence et données.',
      icon: Settings2, keep: () => true,
      run: () => A().openSettings(),
    },
  ];

  return { ai, me };
}

