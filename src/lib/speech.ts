/**
 * LA GRAMMAIRE TEMPORELLE D'AIME — cinq états, une seule langue.
 *
 * Le code parle aujourd'hui six dialectes pour la même question (« est-ce que
 * c'est tenu ? ») : les moments disent `confirmed`/`tentative`, les cues sonores
 * `free`/`request`/`proposed`/`confirmed`, les pistes `requested`/`proposed`/
 * `confirmed`, le budget `estime`/`confirme`/`encaisse`, le direct
 * `ready`/`playing`/…, et les données portent `simulated`/`isDemo`/`remote`.
 *
 * Chaque dialecte est localement juste ; aucun ne traduit les autres. Ce fichier
 * ne remplace aucun de ces vocabulaires — il les *traduit* dans une langue commune
 * de cinq états, qui recouvre exactement les trois temps d'AIME :
 *
 *   PASSÉ  → « vécu »      ce qui a eu lieu, et que quelqu'un a confirmé
 *   PRÉSENT→ « confirmé »  ce qui est tenu
 *   FUTUR  → « projeté »   ce qui est prévu sans être tenu
 *            « souhaité »  ce qui est désiré sans être décidé
 *            « à risque » ce qui pourrait ne pas tenir
 *
 * Règles tenues ici, et vérifiables :
 *  - une simulation n'est jamais « vécue » (elle n'écrit rien) ;
 *  - une donnée de démonstration n'est jamais « confirmée » ;
 *  - l'absence de `lived` sur un moment passé est une DÉDUCTION prudente
 *    (`ended`), jamais un fait : on ne prétend pas savoir ce qui s'est passé ;
 *  - un état porte toujours sa couleur ET son mot : on doit pouvoir lire un
 *    écran sans distinguer les couleurs (règle TIMY §7).
 *
 * Aucune dépendance : ce module est du vocabulaire, pas un moteur.
 */
import type { CueStatus, Finance, Moment, Track } from './types';

export type Speech =
  /** A eu lieu. Le seul état qui parle du passé, et le seul qui exige une confirmation humaine. */
  | 'lived'
  /** Tenu : c'est le présent de l'engagement. */
  | 'confirmed'
  /** Projeté : prévu, calculé, sans engagement. */
  | 'projected'
  /** Souhaité : une intention, pas une décision. */
  | 'wished'
  /** À risque : pourrait ne pas tenir. Ce n'est pas une erreur — c'est un état du futur. */
  | 'atrisk';

export interface SpeechMeta {
  /** Le mot, toujours affiché à côté de la couleur. */
  label: string;
  /** Une phrase qui dit ce que l'état engage. Sert d'infobulle et de légende. */
  hint: string;
  /** Le temps auquel l'état appartient. */
  time: 'past' | 'present' | 'future';
  /**
   * Couleur sémantique. Volontairement identique à la palette déjà employée par
   * l'application (vert vécu, bleu tenu, ambre projeté, rose souhaité, corail
   * risque) : la grammaire nomme les couleurs existantes, elle n'en invente pas.
   */
  color: string;
}

export const SPEECH: Record<Speech, SpeechMeta> = {
  lived: {
    label: 'Vécu',
    hint: 'A eu lieu. C’est le passé réel, confirmé par une personne — pas une déduction.',
    time: 'past',
    color: '#86efac',
  },
  confirmed: {
    label: 'Confirmé',
    hint: 'Tenu. Un engagement existe : ce moment est le présent du projet.',
    time: 'present',
    color: '#93c5fd',
  },
  projected: {
    label: 'Projeté',
    hint: 'Prévu, sans engagement ferme. Si cela bouge, personne n’est engagé.',
    time: 'future',
    color: '#fcd34d',
  },
  wished: {
    label: 'Souhaité',
    hint: 'Une intention. Utile à garder visible, mais rien n’est décidé.',
    time: 'future',
    color: '#f9a8d4',
  },
  atrisk: {
    label: 'À risque',
    hint: 'Pourrait ne pas tenir. Ce n’est pas une erreur : c’est un futur que l’on regarde en face.',
    time: 'future',
    color: '#ff6b57',
  },
};

/** Ordre d'affichage dans une légende : du passé vers le futur, puis le risque. */
export const SPEECH_ORDER: Speech[] = ['lived', 'confirmed', 'projected', 'wished', 'atrisk'];

/**
 * Un moment passé sans `lived` n'est PAS « vécu » : on sait seulement qu'il est
 * terminé. La distinction est le cœur de la grammaire — c'est elle qui empêche
 * l'application d'affirmer ce qu'elle n'a pas observé.
 */
export type MomentSpeech = Speech | 'ended';

export const ENDED_META: SpeechMeta & { label: string } = {
  label: 'Terminé',
  hint: 'L’heure est passée. Aucune confirmation de ce qui s’est réellement passé.',
  time: 'past',
  color: '#8b93a7',
};

export const speechMeta = (s: MomentSpeech): SpeechMeta => (s === 'ended' ? ENDED_META : SPEECH[s]);

/**
 * Traductions. Chaque fonction est une *lecture* d'un vocabulaire existant ;
 * aucune n'écrit, aucune ne migre de données.
 */

/** Un cue sonore (`SoundCue.status`) → sa place dans la grammaire. */
export function speechOfCue(s: CueStatus): Speech {
  if (s === 'confirmed') return 'confirmed';
  if (s === 'proposed') return 'projected';
  return 'wished'; // free | request : une intention, jamais un engagement
}

/** Une piste (`Track.status`) → sa place dans la grammaire. */
export function speechOfTrack(t: Track): Speech {
  if (t.status === 'confirmed') return 'confirmed';
  if (t.status === 'proposed') return 'projected';
  return 'wished'; // requested : demande des mariés
}

/** Une ligne budgétaire (`Finance.status`) → sa place dans la grammaire. */
export function speechOfFinance(f: Finance): Speech {
  if (f.status === 'encaisse') return 'lived'; // réglé : c'est un fait accompli
  if (f.status === 'confirme') return 'confirmed';
  return 'projected'; // estime
}

/**
 * Un moment, lu à travers les trois temps.
 *
 * L'ordre des tests est la doctrine :
 *  1. une démonstration n'est jamais un fait ;
 *  2. un trajet simulé n'est jamais un fait ;
 *  3. `lived` est la seule preuve du passé ;
 *  4. un moment terminé sans `lived` reste « terminé », pas « vécu » ;
 *  5. le futur se lit ensuite seulement.
 */
export function speechOfMoment(m: Moment, now = Date.now()): MomentSpeech {
  if (m.isDemo) return 'wished';
  if (m.simulated) return 'projected';
  if (m.lived) return 'lived';
  if (m.end <= now) return 'ended';
  if (m.status === 'tentative') return 'projected';
  return 'confirmed';
}

/**
 * Légende imprimable : la seule surface où quelqu'un d'autre que l'auteur lit
 * l'écran. Elle ne liste que les états réellement présents dans les données
 * fournies — une légende qui explique des couleurs absentes est du bruit.
 */
export function legendOf(present: MomentSpeech[]): SpeechMeta[] {
  const seen = new Set(present);
  return (['lived', 'ended', 'confirmed', 'projected', 'wished', 'atrisk'] as MomentSpeech[])
    .filter((s) => seen.has(s))
    .map(speechMeta);
}
