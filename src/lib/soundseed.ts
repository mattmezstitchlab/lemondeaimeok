import type { CueKind, CueStatus, Link, Moment, Person, SoundLib, Track, WeddingCfg } from './types';
import { newMoment } from './types';
import { parts, zoned } from './tz';

const MIN = 60000;
export const SOUND_ARTISTS: Person[] = [
  { id: 'wp_sax', name: 'Léo Marchetti', kind: 'provider', company: 'Léo Sax Live', trade: 'Saxophoniste', photo: '/people/m03.jpg', color: '#fdba74', contractAmount: 700, city: 'Lyon', notes: 'Saxophone live pendant le cocktail. Répertoire à proposer, à valider par les mariés.', role: 'Saxophoniste · Léo Sax Live', rsvp: 'pending', phone: '+33 6 00 00 31 47', email: 'leo-marchetti@exemple.fr', universe: 'wedding', isDemo: true, visible: true },
  { id: 'wp_chant', name: 'Judith Duval', kind: 'provider', company: 'Duval Acoustic', trade: 'Chanteuse & guitare', photo: '/people/f03.jpg', color: '#f0abfc', contractAmount: 600, city: 'Villeurbanne', notes: 'Voix et guitare pour la cérémonie laïque. Micro HF et prise côté arche.', role: 'Chanteuse & guitare · Duval Acoustic', rsvp: 'accepted', phone: '+33 6 00 00 52 08', email: 'judith-duval@exemple.fr', universe: 'wedding', isDemo: true, visible: true },
];
interface CS { id: string; title: string; lib: string; s: [number, number, number?]; e: [number, number, number?]; forM: string; venue: string; kind: CueKind; artist?: string; inst?: string; tracks?: string[]; pl?: string; status: CueStatus; notes: string; needs?: string; color: string }
const CUES: CS[] = [
  { id: 'wms_reveil', title: 'Réveil', lib: 'reveil', s: [7, 30], e: [7, 45], forM: 'wm_prepa_c', venue: 'v_hotel', kind: 'ambience', status: 'free', notes: 'Lumière douce. Rien n’est imposé : le silence est aussi un choix.', color: '#a5b4fc' },
  { id: 'wms_prepa', title: 'Préparatifs', lib: 'prepa', s: [8, 30], e: [11, 15], forM: 'wm_prepa_c', venue: 'v_hotel', kind: 'playlist', status: 'free', notes: 'Playlist à construire ensemble, volume bas.', color: '#a5b4fc' },
  { id: 'wms_mairie', title: 'Entrée à la mairie', lib: 'mairie_in', s: [13, 58], e: [14, 1], forM: 'wm_civil', venue: 'v_mairie', kind: 'track', status: 'free', notes: 'Titre à choisir. La mairie peut limiter la diffusion : à vérifier.', color: '#f9a8d4' },
  { id: 'wms_entree', title: 'Entrée de cérémonie', lib: 'cer_in', s: [16, 28], e: [16, 34], forM: 'wm_laique', venue: 'v_jardin', kind: 'live', artist: 'wp_chant', inst: 'Voix & guitare', tracks: ['trk_entree'], status: 'confirmed', notes: 'Attendre le signe du témoin. Terminer sur un accord tenu.', needs: 'Micro HF, prise 220 V côté arche', color: '#f0abfc' },
  { id: 'wms_alliances', title: 'Échange des alliances', lib: 'alliances', s: [16, 55], e: [17, 0], forM: 'wm_laique', venue: 'v_jardin', kind: 'silence', status: 'request', notes: 'Silence complet, micros coupés.', color: '#cbd5e1' },
  { id: 'wms_sortie', title: 'Sortie de cérémonie', lib: 'cer_out', s: [17, 10], e: [17, 15], forM: 'wm_laique', venue: 'v_jardin', kind: 'live', artist: 'wp_chant', inst: 'Voix & guitare', status: 'request', notes: 'Morceau vif, au choix de l’artiste dans l’esprit de la journée.', color: '#f0abfc' },
  { id: 'wms_sax', title: 'Saxophone live', lib: 'sax', s: [17, 50], e: [19, 20], forM: 'wm_cocktail', venue: 'v_jardin', kind: 'live', artist: 'wp_sax', inst: 'Saxophone', tracks: ['trk_sax'], status: 'proposed', notes: 'Sets de 25 minutes, pauses de 10 minutes. Liberté artistique sur le répertoire.', needs: 'Prise 220 V, tabouret, retour discret', color: '#fdba74' },
  { id: 'wms_salle', title: 'Entrée en salle', lib: 'salle_in', s: [19, 58], e: [20, 2], forM: 'wm_diner', venue: 'v_salle', kind: 'track', artist: 'wp_dj', inst: 'Platines', tracks: ['trk_salle'], status: 'request', notes: 'Lancer à l’ouverture des portes, en même temps que la lumière.', color: '#c4b5fd' },
  { id: 'wms_repas', title: 'Repas · ambiance', lib: 'repas', s: [20, 5], e: [21, 30], forM: 'wm_diner', venue: 'v_salle', kind: 'playlist', artist: 'wp_dj', inst: 'Platines', pl: 'pl_repas', status: 'confirmed', notes: 'Volume bas : les conversations d’abord.', color: '#c4b5fd' },
  { id: 'wms_discours', title: 'Discours · silence', lib: 'discours', s: [21, 30], e: [22, 15], forM: 'wm_discours', venue: 'v_salle', kind: 'silence', artist: 'wp_dj', inst: 'Sonorisation', status: 'confirmed', notes: 'Musique coupée. Micros HF prêts, retour de scène réglé.', color: '#cbd5e1' },
  { id: 'wms_piece', title: 'Pièce montée', lib: 'piece', s: [22, 20], e: [22, 26], forM: 'wm_piece', venue: 'v_salle', kind: 'track', artist: 'wp_dj', inst: 'Platines', status: 'request', notes: 'Titre à choisir par Camille & Gabriel.', color: '#c4b5fd' },
  { id: 'wms_bal', title: 'Ouverture de bal', lib: 'bal_open', s: [23, 0], e: [23, 5], forM: 'wm_bal', venue: 'v_salle', kind: 'track', artist: 'wp_dj', inst: 'Platines', tracks: ['trk_danse'], status: 'request', notes: 'Première danse seuls au centre. Fondu en douceur à la fin.', color: '#c4b5fd' },
  { id: 'wms_soiree', title: 'Soirée dansante', lib: 'soiree', s: [23, 10], e: [1, 25, 1], forM: 'wm_bal', venue: 'v_salle', kind: 'live', artist: 'wp_dj', inst: 'Platines', pl: 'pl_bal', status: 'confirmed', notes: 'Ambiance variée : aucun titre ni tradition imposés.', needs: 'Sonorisation, photobooth, alimentation dédiée', color: '#c4b5fd' },
  { id: 'wms_last', title: 'Dernière danse', lib: 'last', s: [1, 25, 1], e: [1, 30, 1], forM: 'wm_bal', venue: 'v_salle', kind: 'track', artist: 'wp_dj', inst: 'Platines', status: 'request', notes: 'Le choix reste ouvert.', color: '#c4b5fd' },
];
const note = 'Composition de démonstration générée par l’application (boucle de 24 s), jouée depuis un fichier hébergé : aucun catalogue tiers.';
export const DEMO_TRACKS: Track[] = [
  { id: 'trk_entree', title: 'Marche d’entrée', artist: 'Judith Duval', artistId: 'wp_chant', durSec: 24, src: 'file', url: '/demo/audio/entree-ceremonie.wav', by: 'artist', status: 'confirmed', original: true, rights: true, note, demo: true },
  { id: 'trk_cocktail', title: 'Ambiance du cocktail', artist: 'Léo Marchetti', artistId: 'wp_sax', durSec: 24, src: 'file', url: '/demo/audio/ambiance-cocktail.wav', by: 'artist', status: 'proposed', original: true, rights: true, note, demo: true },
  { id: 'trk_danse', title: 'Première danse', artist: 'Nuit Blanche Sono', artistId: 'wp_dj', durSec: 24, src: 'file', url: '/demo/audio/premiere-danse.wav', by: 'couple', status: 'requested', original: true, rights: true, note, demo: true },
  { id: 'trk_sax', title: 'Répertoire saxophone · à choisir', artist: 'Léo Marchetti', artistId: 'wp_sax', src: 'none', by: 'artist', status: 'proposed', note: 'Léo proposera une douzaine de titres. Aucun morceau n’est choisi à ce stade.', demo: true },
  { id: 'trk_salle', title: 'Entrée en salle · titre à choisir', artist: 'À définir', artistId: 'wp_dj', src: 'none', by: 'couple', status: 'requested', note: 'Demande des mariés : un titre qui fait lever la salle. Le DJ peut suggérer.', demo: true },
];
export function demoMusic(keep?: SoundLib): SoundLib {
  const mine = keep ? { tracks: keep.tracks.filter((t) => !t.demo), playlists: keep.playlists.filter((p) => !p.demo), lib: keep.lib } : { tracks: [], playlists: [], lib: [] };
  return { tracks: [...DEMO_TRACKS.map((t) => ({ ...t })), ...mine.tracks], playlists: [{ id: 'pl_repas', name: 'Repas · douceur (démonstration)', trackIds: ['trk_cocktail'], demo: true }, { id: 'pl_bal', name: 'Soirée dansante (à construire)', trackIds: [], demo: true }, ...mine.playlists], lib: mine.lib };
}
/** Interventions musicales de démonstration, reliées au programme par des liens synchronisés. */
export function seedSound(date: number, tz: string, people: Record<string, Person>, moments: Record<string, Moment>): { people: Person[]; moments: Moment[]; links: Link[] } {
  const p0 = parts(date, tz); const D = (h: number, mi = 0, off = 0) => zoned(p0.y, p0.m, p0.d + off, h, mi, 0, tz);
  const out: Moment[] = []; const links: Link[] = []; const pe = [...SOUND_ARTISTS].filter((a) => !people[a.id]);
  const nm = (id: string) => ({ ...(people[id] || SOUND_ARTISTS.find((a) => a.id === id)) } as Person);
  const T = new Map(DEMO_TRACKS.map((t) => [t.id, t]));
  for (const c of CUES) {
    const base = moments[c.forM]; if (!base) continue; const s = D(...(c.s as [number, number, number?])), e = D(...(c.e as [number, number, number?]));
    const tr = (c.tracks || []).map((i) => T.get(i)).filter((x): x is Track => !!x); const art = c.artist ? nm(c.artist) : null;
    out.push(newMoment({
      id: c.id, owner: 'me', universe: 'wedding', isDemo: true, title: c.title, description: '', start: s, end: e, ring: 'soundtrack', category: 'moment', kind: 'normal', color: c.color, project: 'Mariage', tags: ['musique'],
      venueId: c.venue, location: '', resources: [`snd_${c.artist || 'libre'}`], status: c.status === 'confirmed' || !c.artist ? 'confirmed' : 'tentative',
      participants: art ? [{ personId: art.id, perm: 'collab', rsvp: c.status === 'confirmed' ? 'accepted' : 'pending' }] : [], music: tr.length ? { title: tr[0].title } : undefined,
      sound: { kind: c.kind, trackIds: c.tracks || [], playlistId: c.pl, artistId: c.artist, instrument: c.inst, forMoment: c.forM, offset: s - base.start, status: c.status, notes: c.notes, needs: c.needs, lib: c.lib },
    }));
    links.push({ id: `wl_snd_${c.id}`, from: c.forM, to: c.id, minGap: 0, tight: false, sync: true, isDemo: true });
  }
  return { people: pe, moments: out, links };
}
export const hasDemoProgramme = (m: Record<string, Moment>) => !!m.wm_laique;
export type { WeddingCfg };
