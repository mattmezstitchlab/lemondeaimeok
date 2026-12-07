import type { Settings } from './types';
import { localTz } from './tz';
import { detectLang } from './i18n';

export function defaultSettings(): Settings {
  const y = new Date().getFullYear();
  return {
    theme: 'horlogerie', accent: '#3f6df0', tz: localTz(), weekStart: 1, hour12: false,
    rings: [
      { id: 'seconds', on: true }, { id: 'minutes', on: true }, { id: 'hours', on: true },
      { id: 'moments', on: true }, { id: 'projects', on: true }, { id: 'events', on: true }, { id: 'people', on: true },
      { id: 'documents', on: false }, { id: 'finance', on: false }, { id: 'memories', on: false },
    ],
    categories: {
      moment: { label: 'Moments', color: '#a9b8ff' },
      projet: { label: 'Projets', color: '#b49dff' },
      evenement: { label: 'Événements', color: '#f3f0e8' },
    },
    showSeconds: true, showDate: true, showNumerals: true, showLinks: true, showFree: true,
    sound: 'off', motion: 'full', birthYear: y - 36, birthSet: false,
    availability: { start: 8 * 60, end: 20 * 60, days: [1, 2, 3, 4, 5] },
    rules: { propagate: true, minBuffer: 0, defaultTravelGap: 0 },
    profileName: 'Moi', hourlyRate: 60, currency: '€', extraTz: ['UTC'], spaces: [],
    lang: detectLang(), calSecondary: '', holidays: '', moonOn: true, notify: false, sky: { ambient: false, live: true }, integrations: { weather: true },
  };
}

export const RING_META: Record<string, { label: string; hint: string }> = {
  seconds: { label: 'Secondes', hint: 'La minute en cours, seconde par seconde.' },
  minutes: { label: 'Minutes', hint: 'L’heure en cours, minute par minute.' },
  hours: { label: 'Heures', hint: 'La journée qui s’écoule.' },
  moments: { label: 'Moments', hint: 'Votre quotidien : rituels, trajets, respirations.' },
  people: { label: 'Personnes', hint: 'Les temps des autres, superposés au vôtre.' },
  projects: { label: 'Projets', hint: 'Le temps consacré à ce qui se construit.' },
  events: { label: 'Événements', hint: 'Rendez-vous et engagements partagés.' },
  documents: { label: 'Documents', hint: 'Devis, contrats, factures rattachés aux moments.' },
  finance: { label: 'Finances', hint: 'La valeur du temps. Estimé en pointillé, confirmé en trait plein.' },
  memories: { label: 'Souvenirs', hint: 'Photos, textes et sons laissés par les moments.' },
  guests: { label: 'Invités', hint: 'La présence de chaque groupe d’invités, de l’arrivée au départ.' },
  providers: { label: 'Prestataires', hint: 'Installation et service de chaque prestataire.' },
  soundtrack: { label: 'Soundtrack', hint: 'La partition du jour : musiques, ambiances, interventions live et silences.' },
  venues: { label: 'Lieux', hint: 'Occupation de chaque lieu, de la première à la dernière activité.' },
  travel: { label: 'Déplacements', hint: 'Trajets et navettes. Durées simulées, sans service de navigation.' },
  equipment: { label: 'Matériel', hint: 'Utilisation du matériel : sonorisation, mobilier, décor.' },
  conflicts: { label: 'Conflits', hint: 'Les moments où deux besoins se heurtent.' },
};
const WED_LABEL: Record<string, { label: string; hint: string }> = {
  moments: { label: 'Programme', hint: 'Le déroulé du jour : cérémonies, cocktail, dîner, bal.' },
  people: { label: 'Entourage', hint: 'Les mariés, les familles proches et les témoins.' },
  finance: { label: 'Budget', hint: 'Les dépenses du mariage. Pointillé = estimé, plein = confirmé.' },
};
export const ringMeta = (id: string, wedding?: boolean) => (wedding && WED_LABEL[id]) || RING_META[id];
