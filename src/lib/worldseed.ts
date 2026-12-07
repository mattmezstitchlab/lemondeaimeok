import type { Plan, Venue, VenueCat, WeddingCfg, Zone, ZoneType } from './types';

export const CATS: Record<VenueCat, { fr: string; color: string }> = {
  home: { fr: 'Domicile', color: '#fda4af' }, townhall: { fr: 'Mairie', color: '#f9a8d4' }, church: { fr: 'Église', color: '#c4b5fd' }, secular: { fr: 'Cérémonie laïque', color: '#fcd34d' },
  estate: { fr: 'Domaine', color: '#fbbf24' }, hall: { fr: 'Salle de réception', color: '#fdba74' }, garden: { fr: 'Jardins', color: '#86efac' }, parking: { fr: 'Stationnement', color: '#94a3b8' },
  station: { fr: 'Gare', color: '#7dd3fc' }, airport: { fr: 'Aéroport', color: '#93c5fd' }, lodging: { fr: 'Hébergement', color: '#a5b4fc' }, restaurant: { fr: 'Restaurant', color: '#fb923c' },
  shuttle: { fr: 'Arrêt de navette', color: '#5eead4' }, meeting: { fr: 'Point de rendez-vous', color: '#f0abfc' }, service: { fr: 'Entrée prestataires', color: '#d8b4fe' }, other: { fr: 'Autre lieu', color: '#cbd5e1' },
};
export const CAT_IDS = Object.keys(CATS) as VenueCat[];

const P = (id: string, name: string, kind: string, cat: VenueCat, lat: number, lng: number, address: string, hours: string, info: string, extra: Partial<Venue> = {}): Venue => ({ id, name, kind, cat, lat, lng, address, capacity: 0, color: CATS[cat].color, hours, info, demo: true, ...extra });

/* Lieux de démonstration ajoutés au mariage fictif (les 7 lieux d'origine reçoivent aussi une catégorie, des horaires et des infos). */
export const EXTRA_VENUES: Venue[] = [
  P('v_dom_c', 'Domicile de Camille (parents)', 'Départ de la mariée', 'home', 45.7578, 4.8140, '7 rue des Fleurs, Lyon 5ᵉ', 'Ouvert toute la matinée', 'Sonner « Marchand ». Stationnement dans la cour.'),
  P('v_dom_g', 'Domicile de Gabriel', 'Départ du marié', 'home', 45.7719, 4.8902, '24 avenue Henri Barbusse, Villeurbanne', 'Ouvert toute la matinée', 'Troisième étage, ascenseur.'),
  P('v_eglise', 'Église Saint-Pothin', 'Repli ou bénédiction', 'church', 45.7690, 4.8467, '18 rue Duquesne, Lyon 6ᵉ', 'Visites 9 h – 18 h', 'Bénédiction facultative, à confirmer avec la paroisse.', { capacity: 150 }),
  P('v_domaine', 'Domaine des Pierres Dorées · accueil', 'Accueil des invités', 'estate', 45.9376, 4.7233, 'Chemin des Cèdres, Anse', '08:00 – 03:00 le jour J', 'Accueil par l’équipe du domaine. Plan du lieu disponible.', { planId: 'domaine' }),
  P('v_parking', 'Parking du domaine', 'Stationnement invités', 'parking', 45.9381, 4.7222, 'Chemin des Cèdres, Anse', 'Ouvert 24 h/24 le jour J', '80 places, éclairé. Deux places PMR près de l’entrée.', { capacity: 80 }),
  P('v_entree', 'Entrée des prestataires', 'Livraisons et installation', 'service', 45.9366, 4.7251, 'Portail de service, route de Lucenay, Anse', '08:00 – 02:30', 'Portail à code, fourni par le domaine. Véhicules de 3,5 t maximum.'),
  P('v_gare', 'Gare de Lyon Part-Dieu', 'Arrivée des invités en train', 'station', 45.7605, 4.8590, 'Place Charles Béraudier, Lyon 3ᵉ', 'Service ferroviaire selon horaires publics', 'Navette de la gare à 14 h 30 : voir covoiturage et navettes.'),
  P('v_aero', 'Aéroport Lyon–Saint-Exupéry', 'Arrivée des invités en avion', 'airport', 45.7256, 5.0811, 'Colombier-Saugnieu', 'Selon vols', 'Environ 35 min en voiture du centre de Lyon (hors trafic).'),
  P('v_resto', 'Brasserie des Cèdres', 'Dîner de la veille', 'restaurant', 45.7584, 4.8321, '5 place des Jacobins, Lyon 2ᵉ', '19:00 – 23:00', 'Table réservée pour 14 personnes au nom Marchand.', { capacity: 14 }),
  P('v_nav', 'Arrêt de navette · Place des Jacobins', 'Départ des navettes', 'shuttle', 45.7618, 4.8355, 'Place des Jacobins, Lyon 2ᵉ', '14:30 – 15:15 puis 01:30', 'Deux minibus de 40 places. Présentez-vous 10 minutes avant.'),
  P('v_rdv', 'Point de rendez-vous · parvis de la mairie', 'Accueil des invités', 'meeting', 45.7713, 4.8507, 'Parvis de la mairie du 6ᵉ', '13:15 – 14:00', 'Les témoins accueillent les familles. Pas de stationnement devant.'),
];
/** Informations ajoutées aux 7 lieux d'origine. */
export const BASE_INFO: Record<string, Partial<Venue> & { cat: VenueCat }> = {
  v_hotel: { cat: 'lodging', hours: 'Check-in 15:00 · check-out 12:00', info: 'Suite nuptiale du 25 au 27 juin. Petit-déjeuner de 07:00 à 10:30.' },
  v_parc: { cat: 'garden', hours: 'Ouvert 06:30 – 22:30', info: 'Rendez-vous près du lac. Autorisation photo à confirmer.' },
  v_mairie: { cat: 'townhall', hours: 'Cérémonie à 14:00', info: 'Salle des mariages, 60 places assises. Pièces d’identité obligatoires.' },
  v_jardin: { cat: 'secular', hours: '08:00 – 02:30', info: 'Pelouse sous les cèdres. Repli par temps de pluie : grande salle.', planId: 'domaine' },
  v_salle: { cat: 'hall', hours: '08:00 – 02:30', info: '10 tables rondes de 8. Silence imposé après 02:00.', planId: 'domaine' },
  v_labo: { cat: 'other', hours: 'Départ des livraisons 12:00', info: 'Laboratoire du traiteur, pas d’accès public.' },
  v_auberge: { cat: 'restaurant', hours: 'Brunch 11:00 – 13:00', info: 'Terrasse sur la Saône, réservée pour 48 personnes.' },
};

export const ZONES: Record<ZoneType, { fr: string; color: string }> = {
  ceremony: { fr: 'Cérémonie', color: '#fcd34d' }, cocktail: { fr: 'Cocktail', color: '#fb923c' }, stage: { fr: 'Scène', color: '#c4b5fd' }, dance: { fr: 'Piste de danse', color: '#f0abfc' },
  tables: { fr: 'Tables', color: '#fdba74' }, bar: { fr: 'Bar', color: '#5eead4' }, kitchen: { fr: 'Cuisine', color: '#f87171' }, wc: { fr: 'Sanitaires', color: '#94a3b8' },
  pmr: { fr: 'Accès PMR', color: '#60a5fa' }, kids: { fr: 'Espace enfants', color: '#86efac' }, parking: { fr: 'Parking', color: '#64748b' }, exit: { fr: 'Sorties', color: '#fda4af' },
};
export const ZONE_IDS = Object.keys(ZONES) as ZoneType[];

const Z = (id: string, type: ZoneType, name: string, x: number, y: number, w: number, h: number, momentIds: string[] = [], table?: number): Zone => ({ id, type, name, x, y, w, h, momentIds, table });
export function demoPlan(): Plan {
  const zones: Zone[] = [
    Z('z_cer', 'ceremony', 'Cérémonie sous les cèdres', 4, 52, 31, 42, ['wm_laique', 'wm_photos', 'wm_p_off', 'wm_p_fleur', 'wm_p_loc']),
    Z('z_cok', 'cocktail', 'Cocktail & vin d’honneur', 36, 8, 14, 38, ['wm_cocktail', 'wm_p_trait1']),
    Z('z_kid', 'kids', 'Espace enfants', 37, 52, 13, 24),
    Z('z_sta', 'stage', 'Scène', 53, 8, 11, 22, ['wm_discours', 'wm_p_dj1', 'wm_p_dj2']),
    Z('z_dan', 'dance', 'Piste de danse', 65, 8, 14, 22, ['wm_bal']),
    Z('z_bar', 'bar', 'Bar', 80, 8, 15, 12, ['wm_cocktail', 'wm_diner']),
    Z('z_kit', 'kitchen', 'Cuisine', 80, 21, 15, 12, ['wm_p_trait2', 'wm_p_pat', 'wm_piece']),
    Z('z_wc', 'wc', 'Sanitaires', 80, 34, 7, 10),
    Z('z_pmr', 'pmr', 'Accès PMR', 88, 34, 7, 10),
    ...Array.from({ length: 10 }, (_, i) => Z(`z_t${i + 1}`, 'tables', `Table ${i + 1}`, 53 + (i % 5) * 5.3, i < 5 ? 34 : 44, 4.6, 8, ['wm_diner', 'wm_piece'], i + 1)),
    Z('z_par', 'parking', 'Parking', 55, 62, 41, 31, ['wm_p_loc']),
    Z('z_exi', 'exit', 'Sorties', 4, 8, 14, 18),
  ];
  return { id: 'domaine', name: 'Domaine des Pierres Dorées', demo: true, zones };
}

/** Complète une configuration de mariage (anciennes sauvegardes comprises) avec les lieux, catégories et plan de démonstration. */
export function ensureWorld(w: WeddingCfg): WeddingCfg {
  if (w.isDemo === false) { if (w.rings.some((r) => r.id === 'soundtrack')) return w; const rings = [...w.rings]; const i = rings.findIndex((r) => r.id === 'providers'); rings.splice(i < 0 ? rings.length : i + 1, 0, { id: 'soundtrack', on: true }); return { ...w, rings }; }
  const have = new Set(w.venues.map((v) => v.id));
  const venues = w.venues.map((v) => (BASE_INFO[v.id] && !v.cat ? { ...v, ...BASE_INFO[v.id], demo: true } : v));
  for (const x of EXTRA_VENUES) if (!have.has(x.id)) venues.push({ ...x });
  const plans = { ...(w.plans || {}) };
  let rings = w.rings;
  if (!rings.some((r) => r.id === 'soundtrack')) { rings = [...rings]; const i = rings.findIndex((r) => r.id === 'providers'); rings.splice(i < 0 ? rings.length : i + 1, 0, { id: 'soundtrack', on: true }); }
  if (!plans.domaine) plans.domaine = demoPlan();
  const changed = venues.length !== w.venues.length || venues.some((v, i) => v !== w.venues[i]) || !w.plans?.domaine || rings !== w.rings;
  return changed ? { ...w, venues, plans, rings } : w;
}
