/** Central vocabulary/presentation registry. Runtime data and engines remain shared; inactive contexts are declarations only. */
export type UniverseId = 'portfolio' | 'wedding' | 'personal' | 'artist' | 'business' | 'event' | 'free-project';
export type UniverseIntentId = string;
export interface UniverseSpec {
  id: UniverseId;
  label: string;
  description: string;
  active: boolean;
  theme: { background: string; surface: string; ink: string; accent: string; displayFont: string };
  intentions: { id: UniverseIntentId; label: string; description: string; priorities: string[] }[];
  components: string[];
  vocabulary: Record<string, string>;
}
const neutral = { background: '#111110', surface: '#1c1c1a', ink: '#f5f2ec', accent: '#f07836', displayFont: 'Inter, "Helvetica Neue", Arial, sans-serif' };
const wedding = { background: '#fbf9f6', surface: '#fff', ink: '#17151f', accent: '#c58c78', displayFont: "'Didot','Bodoni 72',Georgia,serif" };
export const UNIVERSES: Record<UniverseId, UniverseSpec> = {
  portfolio: { id: 'portfolio', label: 'Portfolio', description: 'Projets, parcours et recherche créative.', active: true, theme: neutral,
    intentions: [
      { id: 'recruit', label: 'Je recrute', description: 'Parcours, compétences, réalisations et contact.', priorities: ['profile','experience','projects','cv','contact'] },
      { id: 'project', label: 'J’ai un projet', description: 'Services, méthode, cas pertinents et disponibilités.', priorities: ['services','method','projects','availability','contact'] },
      { id: 'discover', label: 'Je découvre', description: 'Créations, expérimentations et recherche.', priorities: ['projects','research','profile'] },
    ], components: ['profile','experience','projects','skills','services','method','research','availability','contact','cv'],
    vocabulary: { invitation: 'CV', programme: 'Parcours', moment: 'Expérience', venue: 'Projet / déplacement', person: 'Contact / collaborateur', memory: 'Réalisation', document: 'Dossier de présentation', countdown: 'Échéance', calendar: 'Disponibilités', minisite: 'Site professionnel' } },
  wedding: { id: 'wedding', label: 'Mariage', description: 'Un espace de préparation, de partage et de mémoire.', active: true, theme: wedding,
    intentions: [ { id:'venir',label:'Je viens au mariage',description:'Invitation, horaires et informations pratiques.',priorities:['rsvp','horloge','programme','lieux','infos'] }, { id:'participer',label:'Je participe',description:'Contributions, messages et souvenirs.',priorities:['contrib','messages','photos','musique','cagnotte'] }, { id:'decouvrir',label:'Je découvre',description:'Histoire, faire-part et galerie.',priorities:['faire-part','video','photos','horloge'] } ],
    components: ['faire-part','horloge','programme','lieux','rsvp','photos','video','musique','messages','contrib','cagnotte'], vocabulary: {} },
  personal: { id:'personal',label:'Personnel',description:'Temps, relations et mémoire personnelle.',active:false,theme:neutral,intentions:[],components:['dial','moments','people','places','memory'],vocabulary:{} },
  artist: { id:'artist',label:'Artiste',description:'Pratique, œuvres et événements.',active:false,theme:neutral,intentions:[],components:['dial','projects','media','events','people'],vocabulary:{} },
  business: { id:'business',label:'Entreprise',description:'Équipe, projets et ressources.',active:false,theme:neutral,intentions:[],components:['dial','projects','people','places','documents','resources'],vocabulary:{} },
  event: { id:'event',label:'Événement',description:'Coordination temporelle, lieux et participants.',active:false,theme:neutral,intentions:[],components:['dial','moments','people','places','resources','documents'],vocabulary:{} },
  'free-project': { id:'free-project',label:'Projet libre',description:'Composer un espace selon un besoin à valider.',active:false,theme:neutral,intentions:[],components:['dial','moments','projects','places','people','documents','media'],vocabulary:{} },
};
export const activeUniverses = () => Object.values(UNIVERSES).filter(x => x.active);
