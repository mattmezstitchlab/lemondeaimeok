export type CategoryId = 'moment' | 'projet' | 'evenement';
export type Status = 'confirmed' | 'tentative';
export type Perm = 'private' | 'read' | 'collab' | 'admin';
export type RingId = 'seconds' | 'minutes' | 'hours' | 'moments' | 'people' | 'projects' | 'events' | 'documents' | 'finance' | 'memories' | 'soundtrack' | 'guests' | 'providers' | 'venues' | 'travel' | 'equipment' | 'conflicts';
export type Universe = 'life' | 'wedding';
export type ThemeId = 'horlogerie' | 'astronomique' | 'minimaliste' | 'organique' | 'geometrique' | 'monochrome';

export interface Person {
  id: string; name: string; color: string; role?: string; space?: string; isDemo?: boolean; visible?: boolean; remote?: boolean;
  born?: number; gen?: number; memorial?: { by: string; at: number; note?: string }; rel?: Rel[];
  universe?: Universe; kind?: 'couple' | 'family' | 'witness' | 'guest' | 'provider'; group?: string; photo?: string; rsvp?: 'accepted' | 'pending' | 'declined';
  phone?: string; email?: string; diet?: string; table?: number; plusOne?: boolean; notes?: string; trade?: string; company?: string; city?: string; contractAmount?: number;
}
export interface Rel { id: string; to: string; label: string; private?: boolean }
export type VenueCat = 'home' | 'townhall' | 'church' | 'secular' | 'estate' | 'hall' | 'garden' | 'parking' | 'station' | 'airport' | 'lodging' | 'restaurant' | 'shuttle' | 'meeting' | 'service' | 'other';
export interface Venue { id: string; name: string; kind: string; lat: number; lng: number; address: string; capacity: number; color: string; notes?: string; photo?: string; cat?: VenueCat; hours?: string; info?: string; planId?: string; demo?: boolean }
export type ZoneType = 'ceremony' | 'cocktail' | 'stage' | 'dance' | 'tables' | 'bar' | 'kitchen' | 'wc' | 'pmr' | 'kids' | 'parking' | 'exit';
export interface Zone { id: string; type: ZoneType; name: string; x: number; y: number; w: number; h: number; momentIds: string[]; table?: number; note?: string }
export interface Plan { id: string; name: string; url?: string; demo?: boolean; zones: Zone[] }
export type TransportMode = 'car' | 'walk' | 'train' | 'plane' | 'taxi' | 'shuttle' | 'carpool' | 'other';
export interface Equip { id: string; name: string; qty: number; color: string; owner?: string; note?: string }
export interface ScenarioOp { moment: string; shiftMin?: number; durDeltaMin?: number; venue?: string }
export interface Scenario { id: string; name: string; desc: string; icon: string; ops: ScenarioOp[]; traffic?: number }
export interface LiveEntry { id: string; at: number; text: string; sim: boolean; kind: string }
export interface LiveState { checkins: Record<string, number>; headcount: Record<string, number>; log: LiveEntry[] }
export type PosterStyle = 'floral' | 'cinema' | 'editorial' | 'med' | 'wild' | 'stars' | 'white' | 'world';
export interface DreamPoster { style: PosterStyle; title?: string; tagline?: string; dateText?: string; placeText?: string; names?: [string, string]; accent?: string; photo?: string; photoX?: number; photoY?: number; photoZoom?: number; layout: 'center' | 'left' | 'bottom'; portraits: boolean; shade: number }
export interface Milestone { id: string; days: number; label: string; on: boolean; photo?: string; message?: string; music?: { title: string; trackId?: string } }
export type SiteMode = 'private' | 'guest' | 'public';
export type SiteSection = 'poster' | 'couple' | 'countdown' | 'program' | 'info' | 'venues' | 'rsvp' | 'photos' | 'music' | 'messages' | 'contrib';
export interface MiniSite { mode: SiteMode; code?: string; pin?: string; sections: Record<SiteSection, boolean>; welcome?: string; couple?: string; info?: string; momentIds: string[]; venueIds: string[]; photos: string[]; trackIds: string[]; publishedAt?: number; heroVideo?: string; giftUrl?: string; giftText?: string }
export interface DreamCfg { created: number; dateKnown: boolean; place: string; story?: string; poster: DreamPoster; milestones: Milestone[]; mini: MiniSite; chapters: Record<string, { title?: string; text?: string; photo?: string }>; asked: Record<string, 'done' | 'skip'>; demo?: boolean; photos?: string[] }
export interface SeatingTable { number: number; name: string; shape: 'round' | 'rectangle'; capacity: number | null }
export interface WeddingCfg {
  seatingTables?: SeatingTable[];
  dream?: DreamCfg; isDemo?: boolean;
  live?: LiveState; previewShare?: { code: string; at: number }; plans?: Record<string, Plan>; music?: SoundLib;
  names: [string, string]; date: number; budget: number; guestsTarget: number; contribOpen?: boolean; rings: { id: RingId; on: boolean }[];
  venues: Venue[]; equipment: Equip[]; scenarios: Scenario[]; groups: { id: string; name: string; color: string }[];
  filter: { group?: string; provider?: string; venue?: string };
}
export type CapsuleKind = 'text' | 'photo' | 'video' | 'voice';
export interface Capsule { id: string; title: string; author: string; authorId?: string; to: string; toId?: string; text?: string; media: Media[]; openAt: number; preset: string; perm: 'author' | 'recipient' | 'couple' | 'family'; created: number; link?: { code: string; pin?: string; at: number }; from?: 'own' | 'contribution'; demo?: boolean }
export type BookTheme = 'rencontre' | 'histoire' | 'mariage' | 'famille' | 'voyages' | 'creations' | 'anniversaires' | 'transmettre' | 'libre';
export interface BookChapter { id: string; title: string; theme: BookTheme; text?: string; items: { ref: string; caption?: string }[]; track?: string; cover?: string; demo?: boolean }
export interface Book { title: string; subtitle?: string; cover?: string; order: 'chrono' | 'theme' | 'manual'; chapters: BookChapter[] }
export interface Transmission { id: string; title: string; to: string; message?: string; includeBook: boolean; capsuleIds: string[]; memoryRefs: string[]; openAt?: number; code?: string; pin?: string; perm: 'view' | 'download'; created: number; revokedAt?: number; publishedAt?: number; demo?: boolean }
export interface ForeverCfg { book: Book; capsules: Capsule[]; transmissions: Transmission[]; lifeDemo?: boolean; ringOn?: boolean; story?: string; created: number }
export interface Space { id: string; name: string; kind: string; members: string[]; visible: boolean; isDemo?: boolean; code?: string; owner?: boolean }
export interface Task { id: string; text: string; done: boolean }
export interface Doc { id: string; name: string; kind: 'document' | 'devis' | 'facture' | 'contrat' | 'autre'; url?: string; amount?: number }
export type MemCat = 'recording' | 'composition' | 'speech' | 'voice' | 'ambience' | 'musical';
export type MemPerm = 'private' | 'couple' | 'guests' | 'artists';
export type MemAuth = 'original' | 'reconstruction' | 'demo';
export type MemVis = 'private' | 'shared' | 'family';
export interface Media { id: string; kind: 'photo' | 'video' | 'audio' | 'text'; url?: string; text?: string; ts: number; name?: string; by?: string; at?: number; auth?: MemAuth; vis?: MemVis; people?: string[]; drawing?: boolean; contribId?: string; caption?: string; sound?: { cat: MemCat; perm: MemPerm; consent: boolean; by?: string } }
export type CueKind = 'track' | 'playlist' | 'ambience' | 'live' | 'silence';
export type CueStatus = 'free' | 'request' | 'proposed' | 'confirmed';
export type LiveFlag = 'ready' | 'playing' | 'done' | 'late' | 'unavailable';
export interface SoundCue { kind: CueKind; trackIds: string[]; playlistId?: string; artistId?: string; instrument?: string; forMoment?: string; offset?: number; status: CueStatus; notes?: string; privateNote?: string; needs?: string; lib?: string; live?: { flag: LiveFlag; at: number; late?: number } }
export type SourceKind = 'youtube' | 'spotify' | 'apple' | 'deezer' | 'file' | 'link' | 'none';
export interface Track { id: string; title: string; artist: string; artistId?: string; durSec?: number; src: SourceKind; url?: string; cover?: string; by: 'couple' | 'artist'; status: 'proposed' | 'requested' | 'confirmed'; original?: boolean; rights?: boolean; note?: string; demo?: boolean }
export interface Playlist { id: string; name: string; trackIds: string[]; demo?: boolean }
export interface LibItem { id: string; label: string; min: number; icon?: string; kind?: CueKind; custom?: boolean }
export interface SoundLib { tracks: Track[]; playlists: Playlist[]; lib: LibItem[] }
export interface Message { id: string; author: string; text: string; ts: number }
export interface Finance { kind: 'revenu' | 'depense' | 'travail' | 'benevole' | 'offert'; amount?: number; rate?: number; status: 'estime' | 'confirme' | 'encaisse'; cat?: string }
export interface Participant { personId: string; perm: Perm; rsvp: 'accepted' | 'pending' | 'declined' }
export interface Condition { id: string; text: string; met: boolean }
export interface Recurrence { freq: 'daily' | 'weekly' | 'monthly' | 'yearly'; interval: number; byday?: number[]; until?: number | null; count?: number | null }

/**
 * Un risque assumé : un conflit que l'on choisit de vivre sans le résoudre.
 * Ce n'est pas une erreur masquée — c'est un état du futur, déclaré, avec sa raison.
 * Le moteur le laisse apparaître dans les comptes et le nomme, sans le proposer à la résolution.
 */
export interface Assumed {
  /** Identifiant stable du conflit laissé ouvert. */
  id: string;
  /** Le texte du conflit au moment où il a été assumé (le réel peut évoluer). */
  text: string;
  reason?: string;
  at: number;
}

export interface Moment {
  id: string; owner: string; title: string; description: string; start: number; end: number;
  category: CategoryId; kind: 'normal' | 'travel'; color?: string; status: Status; location: string; project?: string; tags: string[];
  participants: Participant[]; tasks: Task[]; docs: Doc[]; media: Media[]; messages: Message[];
  finance?: Finance | null; reminders: number[]; conditions: Condition[];
  recurrence?: Recurrence | null; exdates: number[];
  shareCode?: string | null; sharePerm: Perm; shareOwner?: boolean; shareRev?: number;
  music?: { title: string; url?: string }; mode?: TransportMode; riders?: string[]; sound?: SoundCue; lived?: { start: number; end: number; at: number }; universe?: Universe; ring?: RingId; venueId?: string; fromVenue?: string; toVenue?: string; simulated?: boolean; resources?: string[]; attend?: string[]; equipIds?: string[]; guestCount?: number;
  important?: boolean; isDemo?: boolean; remote?: boolean; createdAt: number; updatedAt: number;
  /** Risques assumés (conflits laissés ouverts par choix), cf. interface Assumed. */
  assumed?: Assumed[];
  /** Origine déclarée quand elle n'est pas la saisie directe (ex. « ics »).
   *  Sert à dire d'où vient une heure — jamais à la présenter comme certaine. */
  source?: 'ics' | 'import' | 'share';
  /**
   * Marque d'AFFICHAGE seulement (jamais persistée) : un moment sorti du replay
   * parce que rien ne prouve qu'il a eu lieu. Il reste dans le programme — le
   * film en a besoin comme décor — mais n'est plus raconté.
   */
  replayHidden?: boolean;
}
export interface Link { id: string; from: string; to: string; minGap: number; tight: boolean; isDemo?: boolean; sync?: boolean }

export interface Data { moments: Record<string, Moment>; links: Record<string, Link>; people: Record<string, Person> }

export interface Settings {
  theme: ThemeId; accent: string; tz: string; weekStart: 0 | 1; hour12: boolean;
  rings: { id: RingId; on: boolean }[];
  categories: Record<CategoryId, { label: string; color: string }>;
  showSeconds: boolean; showDate: boolean; showNumerals: boolean; showLinks: boolean; showFree: boolean;
  sound: 'off' | 'ticks' | 'chime' | 'all'; motion: 'full' | 'reduced';
  birthYear: number; birthSet: boolean;
  availability: { start: number; end: number; days: number[] };
  rules: { propagate: boolean; minBuffer: number; defaultTravelGap: number };
  profileName: string; hourlyRate: number; currency: string; extraTz: string[];
  spaces: Space[]; universe?: Universe; wedding?: WeddingCfg;
  lang?: 'fr' | 'en' | 'es' | 'de' | 'it' | 'pt'; calSecondary?: string; holidays?: string; moonOn?: boolean; notify?: boolean;
  location?: { name: string; lat: number; lng: number }; forever?: ForeverCfg; sky?: { ambient: boolean; live: boolean }; integrations?: { weather: boolean; osm?: boolean; routing?: boolean }; places?: Venue[]; castId?: string;
}

export interface HistoryEntry {
  id: string; ts: number; label: string;
  moments: Record<string, [Moment | null, Moment | null]>;
  links: Record<string, [Link | null, Link | null]>;
  people: Record<string, [Person | null, Person | null]>;
}

export interface Change {
  id: string; before: Moment | null; after: Moment | null;
  tag: 'primary' | 'cascade' | 'suggested' | 'blocked';
  reason: string; checked: boolean; locked?: boolean; lockedReason?: string;
}
export interface NewLink { from: string; to: string; minGap: number; tight: boolean }
export interface Proposal {
  title: string; subtitle?: string; changes: Change[]; newLinks?: NewLink[]; notes: string[]; confirmPeople: string[];
}

export interface Conflict {
  id: string; type: 'overlap' | 'dependency' | 'delay' | 'unavailable' | 'participant' | 'condition';
  a: string; b?: string; message: string; hard: boolean; at: number; end?: number;
}

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));

export function newMoment(p: Partial<Moment> & { start: number; end: number }): Moment {
  const now = Date.now();
  return {
    id: uid(), owner: 'me', title: '', description: '', category: 'moment', kind: 'normal', status: 'confirmed', location: '', tags: [],
    participants: [], tasks: [], docs: [], media: [], messages: [], finance: null, reminders: [], conditions: [], recurrence: null, exdates: [],
    shareCode: null, sharePerm: 'private', isDemo: false, createdAt: now, updatedAt: now, ...p,
  };
}
