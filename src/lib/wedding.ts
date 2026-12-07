import type { Doc, Equip, Finance, Link, Moment, Person, RingId, Scenario, Venue, WeddingCfg } from './types';
import { newMoment } from './types';
import { zoned } from './tz';
import { travelMinutes } from './engine';

export const WEDDING_GROUPS = [
  { id: 'fam-camille', name: 'Famille de Camille', color: '#f9a8d4' },
  { id: 'fam-gabriel', name: 'Famille de Gabriel', color: '#93c5fd' },
  { id: 'amis', name: 'Amis', color: '#fcd34d' },
  { id: 'collegues', name: 'Collègues', color: '#86efac' },
];

export const WEDDING_RINGS: { id: RingId; on: boolean }[] = [
  { id: 'seconds', on: true }, { id: 'minutes', on: true }, { id: 'hours', on: true },
  { id: 'moments', on: true }, { id: 'guests', on: true }, { id: 'providers', on: true }, { id: 'soundtrack', on: true }, { id: 'venues', on: true }, { id: 'travel', on: true },
  { id: 'people', on: false }, { id: 'equipment', on: false }, { id: 'finance', on: false }, { id: 'conflicts', on: false }, { id: 'memories', on: false },
];
export const WEDDING_PRESETS: { id: string; label: string; on: RingId[] }[] = [
  { id: 'jour', label: 'Jour J', on: ['moments', 'guests', 'providers', 'soundtrack', 'venues', 'travel'] },
  { id: 'musique', label: 'Musique', on: ['moments', 'soundtrack', 'providers', 'venues'] },
  { id: 'logistique', label: 'Logistique', on: ['moments', 'travel', 'equipment', 'venues', 'providers', 'conflicts'] },
  { id: 'budget', label: 'Budget', on: ['moments', 'providers', 'finance'] },
  { id: 'souvenirs', label: 'Souvenirs', on: ['moments', 'people', 'memories'] },
  { id: 'tout', label: 'Tout', on: ['moments', 'people', 'guests', 'providers', 'soundtrack', 'venues', 'travel', 'equipment', 'finance', 'conflicts', 'memories'] },
];

const FN = ['Sophie', 'Claire', 'Julie', 'Marion', 'Élise', 'Nadia', 'Clémence', 'Pauline', 'Laure', 'Agathe', 'Manon', 'Sarah', 'Hélène', 'Margaux', 'Lucie', 'Océane', 'Anaïs', 'Élodie', 'Justine', 'Chloé', 'Mathilde', 'Alice', 'Juliette', 'Louise', 'Léonie', 'Jade', 'Zoé', 'Maëlle', 'Salomé', 'Diane', 'Roxane', 'Valérie', 'Martine', 'Brigitte', 'Isabelle', 'Camélia', 'Rose', 'Amélie', 'Inaya', 'Thaïs'];
const MN = ['Thomas', 'Nicolas', 'Julien', 'Hugo', 'Romain', 'Pierre', 'Alexandre', 'Quentin', 'Paul', 'Baptiste', 'Louis', 'Mathieu', 'Clément', 'Adrien', 'Victor', 'Samuel', 'Étienne', 'Théo', 'Lucas', 'Florian', 'Damien', 'Olivier', 'Laurent', 'Philippe', 'Bruno', 'Didier', 'Jean-Marc', 'Karim', 'Sébastien', 'Gaspard', 'Tom', 'Axel', 'Enzo', 'Marius', 'Rémi', 'Éric', 'Vincent', 'Arnaud', 'Guillaume', 'Benoît'];
const LN = ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'David', 'Bertrand', 'Roux', 'Vincent', 'Fournier', 'Morel', 'Girard', 'André', 'Mercier', 'Dupont', 'Lambert', 'Bonnet', 'François', 'Rousseau', 'Blanc', 'Guérin', 'Muller', 'Henry', 'Perrin', 'Morin', 'Faure', 'Chevalier', 'Gauthier', 'Masson', 'Marchal'];
const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '');
const ph = (n: number) => String(n).padStart(2, '0');

export interface WeddingSeed { people: Person[]; moments: Moment[]; links: Link[]; cfg: WeddingCfg }

export function buildWedding(tz: string): WeddingSeed {
  const at = (y: number, mo: number, d: number, h: number, mi = 0) => zoned(y, mo, d, h, mi, 0, tz);
  const D = (h: number, mi = 0, off = 0) => at(2027, 6, 26 + off, h, mi);
  const MIN = 60000;

  /* ---------- lieux ---------- */
  const venues: Venue[] = [
    { id: 'v_hotel', name: 'Hôtel Le Cèdre', kind: 'Préparatifs & nuit', lat: 45.7640, lng: 4.8357, address: '12 rue de la République, Lyon 2ᵉ', capacity: 12, color: '#a5b4fc', notes: 'Suite nuptiale réservée du 25 au 27 juin.' },
    { id: 'v_parc', name: 'Parc de la Tête d’Or', kind: 'Photos de couple', lat: 45.7787, lng: 4.8523, address: 'Allée du Lac, Lyon 6ᵉ', capacity: 20, color: '#86efac', notes: 'Rendez-vous près du lac. Autorisation photo à confirmer.' },
    { id: 'v_mairie', name: 'Mairie du 6ᵉ', kind: 'Cérémonie civile', lat: 45.7715, lng: 4.8510, address: '58 rue de Sèze, Lyon 6ᵉ', capacity: 60, color: '#f9a8d4', notes: 'Salle des mariages : 60 personnes assises.' },
    { id: 'v_jardin', name: 'Jardin du Domaine', kind: 'Cérémonie laïque & cocktail', lat: 45.9372, lng: 4.7240, address: 'Domaine des Pierres Dorées, Anse', capacity: 120, color: '#fcd34d', notes: 'Pelouse sous les cèdres. Repli : grande salle.', photo: '/demo/domaine.jpg' },
    { id: 'v_salle', name: 'Grande salle du Domaine', kind: 'Dîner & bal', lat: 45.9368, lng: 4.7233, address: 'Domaine des Pierres Dorées, Anse', capacity: 100, color: '#fdba74', notes: '10 tables rondes de 8. Silence imposé après 02:00.' },
    { id: 'v_labo', name: 'Laboratoire du traiteur', kind: 'Départ des livraisons', lat: 45.9890, lng: 4.7190, address: 'ZA des Chères, Villefranche-sur-Saône', capacity: 0, color: '#c4b5fd' },
    { id: 'v_auberge', name: 'Auberge du Pont', kind: 'Brunch du lendemain', lat: 45.9275, lng: 4.7390, address: '4 quai des Mariniers, Anse', capacity: 50, color: '#7dd3fc', notes: 'Terrasse sur la Saône.' },
  ];
  const V = Object.fromEntries(venues.map((v) => [v.id, v]));
  const trip = (a: string, b: string, traffic = 1) => travelMinutes(V[a], V[b], traffic) * MIN;

  /* ---------- matériel ---------- */
  const equipment: Equip[] = [
    { id: 'q_sono', name: 'Sonorisation & micros HF', qty: 1, color: '#c4b5fd', owner: 'wp_dj' },
    { id: 'q_chaises', name: 'Chaises Napoléon', qty: 80, color: '#fcd34d', owner: 'wp_loc' },
    { id: 'q_tables', name: 'Tables rondes de 8', qty: 10, color: '#fdba74', owner: 'wp_loc' },
    { id: 'q_arche', name: 'Arche florale', qty: 1, color: '#f9a8d4', owner: 'wp_fleur' },
    { id: 'q_guirl', name: 'Guirlandes lumineuses', qty: 24, color: '#fde68a', owner: 'wp_loc' },
    { id: 'q_projo', name: 'Vidéoprojecteur & écran', qty: 1, color: '#93c5fd', owner: 'wp_loc' },
    { id: 'q_booth', name: 'Photobooth', qty: 1, color: '#86efac', owner: 'wp_dj' },
    { id: 'q_groupe', name: 'Groupe électrogène', qty: 1, color: '#a5b4fc', owner: 'wp_loc' },
  ];

  /* ---------- personnes ---------- */
  const people: Record<string, Person> = {};
  const mk = (id: string, name: string, kind: Person['kind'], o: Partial<Person>) => {
    people[id] = { id, name, color: '#a5b4fc', kind, universe: 'wedding', isDemo: true, visible: true, phone: `+33 6 00 00 ${ph(Object.keys(people).length % 100)} ${ph((Object.keys(people).length * 7) % 100)}`, email: `${slug(name)}@exemple.fr`, ...o };
  };
  const photo = (k: 'f' | 'm', n: number) => `/people/${k}${ph(n)}.jpg`;
  mk('wp_camille', 'Camille Marchand', 'couple', { color: '#f9a8d4', photo: photo('f', 0), role: 'Mariée', rsvp: 'accepted', city: 'Lyon', notes: 'Robe : ivoire, dos dentelle. Allergie : pollen de graminées.' });
  mk('wp_gabriel', 'Gabriel Delmas', 'couple', { color: '#93c5fd', photo: photo('m', 0), role: 'Marié', rsvp: 'accepted', city: 'Lyon', notes: 'Costume bleu nuit. Discours prévu au dessert.' });

  const fixed: [string, string, Person['kind'], string, string, string, string][] = [
    ['wp_cm', 'Sylvie Marchand', 'family', 'fam-camille', 'Mère de Camille', photo('f', 6), 'f'], ['wp_cp', 'Bernard Marchand', 'family', 'fam-camille', 'Père de Camille', photo('m', 3), 'm'],
    ['wp_gm', 'Hélène Delmas', 'family', 'fam-gabriel', 'Mère de Gabriel', photo('f', 11), 'f'], ['wp_gp', 'Michel Delmas', 'family', 'fam-gabriel', 'Père de Gabriel', photo('m', 15), 'm'],
    ['wp_w1', 'Inès Carvalho', 'witness', 'amis', 'Témoin de Camille', photo('f', 4), 'f'], ['wp_w2', 'Léa Fontaine', 'witness', 'amis', 'Témoin de Camille', photo('f', 12), 'f'],
    ['wp_w3', 'Maxime Roussel', 'witness', 'amis', 'Témoin de Gabriel', photo('m', 4), 'm'], ['wp_w4', 'Antoine Rey', 'witness', 'amis', 'Témoin de Gabriel', photo('m', 10), 'm'],
  ];
  const gcolor = Object.fromEntries(WEDDING_GROUPS.map((g) => [g.id, g.color]));
  for (const [id, name, kind, group, role, pic] of fixed) mk(id, name, kind, { group, role, photo: pic, color: gcolor[group], rsvp: 'accepted' });

  const quota: Record<string, number> = { 'fam-camille': 22, 'fam-gabriel': 20, amis: 26, collegues: 12 };
  const have: Record<string, number> = {};
  for (const f of fixed) have[f[3]] = (have[f[3]] || 0) + 1;
  const poolF = [2, 3, 5, 10, 13, 15], poolM = [1, 9, 11, 12];
  let fi = 0, mi = 0, gi = 0, tableSeat = 0;
  for (const g of WEDDING_GROUPS) {
    const n = quota[g.id] - (have[g.id] || 0);
    for (let k = 0; k < n; k++, gi++) {
      const female = gi % 2 === 0;
      const first = female ? FN[fi++ % FN.length] : MN[mi++ % MN.length];
      const last = g.id === 'fam-camille' && k < 7 ? 'Marchand' : g.id === 'fam-gabriel' && k < 6 ? 'Delmas' : LN[(gi * 7 + 3) % LN.length];
      const id = `wp_g${ph(gi + 1)}`;
      const pic = female ? poolF.shift() : poolM.shift();
      const declined = gi % 17 === 5, pending = !declined && gi % 7 === 3;
      const rsvp = declined ? 'declined' : pending ? 'pending' : 'accepted';
      mk(id, `${first} ${last}`, 'guest', {
        group: g.id, color: g.color, rsvp, photo: pic != null ? photo(female ? 'f' : 'm', pic) : undefined,
        role: ({ 'fam-camille': 'Famille de Camille', 'fam-gabriel': 'Famille de Gabriel', amis: 'Ami·e', collegues: 'Collègue' } as Record<string, string>)[g.id],
        table: declined ? undefined : (Math.floor(tableSeat++ / 8) % 10) + 1,
        diet: gi % 9 === 4 ? 'Végétarien' : gi % 13 === 6 ? 'Sans gluten' : gi % 23 === 7 ? 'Allergie aux fruits à coque' : undefined,
        plusOne: false, city: ['Lyon', 'Villeurbanne', 'Paris', 'Grenoble', 'Annecy', 'Dijon', 'Bordeaux'][gi % 7],
      });
    }
  }
  for (const id of ['wp_camille', 'wp_gabriel']) people[id].table = 1;
  for (const f of fixed) people[f[0]].table = f[0].startsWith('wp_c') || f[0].startsWith('wp_g') ? 1 : 2;

  const provs: [string, string, string, string, string, string, number, string, string][] = [
    ['wp_domaine', 'Hugo Verdier', 'Domaine des Pierres Dorées', 'Lieu de réception', photo('m', 5), '#fcd34d', 6000, 'Anse', 'Contrat signé · jardin, grande salle et gîte. Accès dès 08:00.'],
    ['wp_traiteur', 'Éloïse Barre', 'Les Tables d’Éloïse', 'Traiteur', photo('f', 9), '#fdba74', 8200, 'Villefranche-sur-Saône', 'Menu validé · 80 couverts · 6 menus végétariens, 3 sans gluten.'],
    ['wp_pat', 'Noémie Fabre', 'Maison Sucre d’Orge', 'Pièce montée', photo('f', 14), '#f9a8d4', 300, 'Lyon', 'Choux caramel, 5 étages, livraison réfrigérée.'],
    ['wp_photo', 'Victor Lemaire', 'Atelier Lumière', 'Photographe', photo('m', 6), '#7dd3fc', 1400, 'Lyon', 'Reportage de 09:30 à 23:30. Galerie en ligne sous 6 semaines.'],
    ['wp_video', 'Samir Haddad', 'Vertigo Films', 'Vidéaste', photo('m', 2), '#a5b4fc', 1000, 'Lyon', 'Film de 12 minutes + teaser. Drone soumis à autorisation.'],
    ['wp_dj', 'Yanis Perrot', 'Nuit Blanche Sono', 'DJ & sonorisation', photo('m', 7), '#c4b5fd', 1600, 'Villeurbanne', 'Playlist à valider avant le 1ᵉʳ juin. Photobooth inclus.'],
    ['wp_fleur', 'Aïcha Diallo', 'Atelier Pivoine', 'Fleuriste', photo('f', 7), '#86efac', 1200, 'Lyon', 'Arche, bouquets, centres de table. Pivoines et eucalyptus.'],
    ['wp_coif', 'Linh Tran', 'Maison Vega', 'Coiffure & maquillage', photo('f', 1), '#fda4af', 450, 'Lyon', 'Essai réalisé · 2 personnes sur place dès 08:00.'],
    ['wp_off', 'Marc Ledoux', 'Cérémonies sur mesure', 'Officiant laïque', photo('m', 8), '#fde68a', 250, 'Lyon', 'Texte de cérémonie à relire. Répétition la veille.'],
    ['wp_nav', 'Thibault Roche', 'Rhône Bus Événements', 'Navettes', photo('m', 13), '#5eead4', 900, 'Lyon', '2 minibus de 40 places · devis non signé.'],
    ['wp_loc', 'Gérard Pons', 'Event Loc 69', 'Location de matériel', photo('m', 14), '#fb923c', 600, 'Vénissieux', 'Chaises, tables, guirlandes, projecteur, groupe électrogène.'],
    ['wp_plan', 'Anaïs Colin', 'Les Heures Claires', 'Coordination jour J', photo('f', 8), '#d8b4fe', 0, 'Lyon', 'Offerte par la tante de Camille. Gère le minutage sur place.'],
  ];
  for (const [id, name, company, trade, pic, color, amount, city, notes] of provs) mk(id, name, 'provider', { company, trade, photo: pic, color, contractAmount: amount, city, notes, role: `${trade} · ${company}`, rsvp: 'accepted' });
  const pc = (id: string) => people[id].color;

  /* ---------- moments ---------- */
  const moments: Moment[] = [];
  const links: Link[] = [];
  const doc = (name: string, kind: Doc['kind'], amount?: number): Doc => ({ id: `d_${name.length}_${moments.length}_${Math.round((amount || 0))}`, name, kind, amount });
  interface MO { id: string; title: string; ring: RingId; s: number; e?: number; dur?: number; venue?: string; res?: string[]; prov?: string; rsvp?: 'accepted' | 'pending'; attend?: string[]; equip?: string[]; travel?: boolean; from?: string; to?: string; fin?: Finance; docs?: Doc[]; tasks?: string[]; desc?: string; important?: boolean; media?: Moment['media']; color?: string; guestCount?: number; cat?: Moment['category']; loc?: string }
  const add = (o: MO) => {
    const e = o.e ?? o.s + (o.dur ?? 60) * MIN;
    const rsvp = o.rsvp || 'accepted';
    moments.push(newMoment({
      id: o.id, owner: 'me', universe: 'wedding', isDemo: true, title: o.title, description: o.desc || '', start: o.s, end: e, ring: o.ring,
      category: o.cat || (o.ring === 'providers' ? 'projet' : o.ring === 'travel' ? 'moment' : 'evenement'), kind: o.travel ? 'travel' : 'normal', simulated: o.travel || undefined,
      status: o.prov && rsvp === 'pending' ? 'tentative' : 'confirmed', venueId: o.venue, fromVenue: o.from, toVenue: o.to, resources: o.res || (o.prov ? [o.prov] : ['programme']), attend: o.attend, equipIds: o.equip, guestCount: o.guestCount,
      location: o.loc || (o.venue ? V[o.venue]?.name : o.to ? `${V[o.from!]?.name} → ${V[o.to]?.name}` : ''),
      color: o.color || (o.prov ? pc(o.prov) : undefined), participants: o.prov ? [{ personId: o.prov, perm: 'collab', rsvp }] : [], tasks: (o.tasks || []).map((t, i) => ({ id: `${o.id}_t${i}`, text: t, done: false })),
      docs: o.docs || [], finance: o.fin || null, important: o.important, media: o.media || [], project: 'Mariage', tags: ['mariage'],
    }));
  };
  const link = (from: string, to: string, minGap = 0, tight = false) => links.push({ id: `wl_${links.length + 1}`, from, to, minGap, tight, isDemo: true });
  const dep = (amount: number, status: Finance['status'], cat: string): Finance => ({ kind: 'depense', amount, status, cat });

  /* programme du jour J */
  const C = { pink: '#f9a8d4', gold: '#fcd34d', orange: '#fdba74', violet: '#c4b5fd', blue: '#a5b4fc', green: '#86efac' };
  add({ id: 'wm_prepa_c', title: 'Préparatifs de Camille', ring: 'moments', s: D(8, 30), e: D(11, 15), venue: 'v_hotel', res: ['wp_camille'], color: C.pink, tasks: ['Robe et voile', 'Bouquet livré', 'Chaussures et bijoux', 'Alliances confiées au témoin'], desc: 'Coiffure, maquillage, habillage avec les témoins.' });
  add({ id: 'wm_prepa_g', title: 'Préparatifs de Gabriel', ring: 'moments', s: D(9, 30), e: D(11, 30), venue: 'v_hotel', res: ['wp_gabriel'], color: C.blue, tasks: ['Costume et boutonnière', 'Discours imprimé'] });
  add({ id: 'wm_t_parc', title: 'Voiture des mariés : hôtel → parc', ring: 'travel', s: D(11, 30), e: D(11, 30) + trip('v_hotel', 'v_parc'), travel: true, from: 'v_hotel', to: 'v_parc', res: ['veh3'], color: '#5eead4', desc: 'Trajet simulé. Aucune connexion à un service de navigation.' });
  add({ id: 'wm_firstlook', title: 'First look & photos de couple', ring: 'moments', s: D(11, 50), e: D(12, 50), venue: 'v_parc', res: ['wp_camille', 'wp_gabriel'], color: C.green, important: true, desc: 'Découverte intime avant la cérémonie, près du lac.' });
  add({ id: 'wm_t_mairie', title: 'Voiture des mariés : parc → mairie', ring: 'travel', s: D(13, 20), e: D(13, 20) + trip('v_parc', 'v_mairie'), travel: true, from: 'v_parc', to: 'v_mairie', res: ['veh3'], color: '#5eead4', desc: 'Trajet simulé.' });
  add({ id: 'wm_arrivee', title: 'Accueil des familles à la mairie', ring: 'moments', s: D(13, 15), e: D(14, 0), venue: 'v_mairie', attend: ['fam-camille', 'fam-gabriel'], color: C.pink, tasks: ['Livret de cérémonie', 'Pétales de rose'] });
  add({ id: 'wm_civil', title: 'Cérémonie civile', ring: 'moments', s: D(14, 0), e: D(14, 45), venue: 'v_mairie', attend: ['fam-camille', 'fam-gabriel'], color: C.pink, important: true, tasks: ['Pièces d’identité des mariés et témoins', 'Livret de famille', 'Alliances'], desc: 'Échange des consentements devant l’officier d’état civil. 42 invités : la salle en accueille 60.' });
  add({ id: 'wm_t_nav1', title: 'Navette 1 : mairie → domaine', ring: 'travel', s: D(15, 0), e: D(15, 0) + trip('v_mairie', 'v_jardin'), travel: true, from: 'v_mairie', to: 'v_jardin', prov: 'wp_nav', rsvp: 'pending', res: ['veh1'], fin: dep(600, 'estime', 'Transport'), desc: 'Famille de Camille. Durée simulée à partir de la distance.' });
  add({ id: 'wm_t_nav2', title: 'Navette 2 : mairie → domaine', ring: 'travel', s: D(15, 10), e: D(15, 10) + trip('v_mairie', 'v_jardin'), travel: true, from: 'v_mairie', to: 'v_jardin', prov: 'wp_nav', rsvp: 'pending', res: ['veh2'], desc: 'Famille de Gabriel. Durée simulée.' });
  add({ id: 'wm_t_dom', title: 'Voiture des mariés : mairie → domaine', ring: 'travel', s: D(15, 10), e: D(15, 10) + trip('v_mairie', 'v_jardin'), travel: true, from: 'v_mairie', to: 'v_jardin', res: ['veh3'], color: '#5eead4', desc: 'Trajet simulé.' });
  add({ id: 'wm_laique', title: 'Cérémonie laïque', ring: 'moments', s: D(16, 30), e: D(17, 15), venue: 'v_jardin', attend: ['all'], equip: ['q_sono', 'q_chaises', 'q_arche'], color: C.gold, important: true, tasks: ['Texte de l’officiant', 'Playlist d’entrée', 'Plan B pluie validé'], desc: 'Cérémonie sous les cèdres, avec les 80 invités. Repli : grande salle.' });
  add({ id: 'wm_photos', title: 'Photos de groupe', ring: 'moments', s: D(17, 15), e: D(17, 35), venue: 'v_jardin', attend: ['all'], color: C.gold });
  add({ id: 'wm_cocktail', title: 'Cocktail & vin d’honneur', ring: 'moments', s: D(17, 35), e: D(19, 30), venue: 'v_jardin', attend: ['all'], equip: ['q_guirl'], color: C.gold, tasks: ['Bar à cocktails', 'Ardoise des boissons'] });
  add({ id: 'wm_diner', title: 'Dîner', ring: 'moments', s: D(20, 0), e: D(21, 30), venue: 'v_salle', attend: ['all'], equip: ['q_tables', 'q_chaises', 'q_guirl'], color: C.orange, desc: 'Entrée et plat. 10 tables de 8.' });
  add({ id: 'wm_discours', title: 'Discours & surprises', ring: 'moments', s: D(21, 30), e: D(22, 15), venue: 'v_salle', attend: ['all'], equip: ['q_sono', 'q_projo'], color: C.orange });
  add({ id: 'wm_piece', title: 'Pièce montée', ring: 'moments', s: D(22, 15), e: D(22, 45), venue: 'v_salle', attend: ['all'], color: C.orange });
  add({ id: 'wm_bal', title: 'Première danse & bal', ring: 'moments', s: D(23, 0), e: D(1, 30, 1), venue: 'v_salle', attend: ['all'], equip: ['q_sono', 'q_booth', 'q_guirl'], color: C.violet, important: true });
  add({ id: 'wm_t_ret', title: 'Navette retour : domaine → hôtel', ring: 'travel', s: D(1, 45, 1), e: D(1, 45, 1) + trip('v_salle', 'v_hotel'), travel: true, from: 'v_salle', to: 'v_hotel', prov: 'wp_nav', rsvp: 'pending', res: ['veh1'], desc: 'Durée simulée.' });
  add({ id: 'wm_brunch', title: 'Brunch du lendemain', ring: 'moments', s: D(11, 0, 1), e: D(13, 0, 1), venue: 'v_auberge', attend: ['fam-camille', 'fam-gabriel', 'amis'], color: '#7dd3fc', guestCount: 48 });

  /* prestataires — jour J */
  add({ id: 'wm_p_dom', title: 'Domaine — mise à disposition des lieux', ring: 'providers', s: D(8, 0), e: D(2, 30, 1), venue: 'v_jardin', prov: 'wp_domaine', fin: dep(2500, 'confirme', 'Lieu'), docs: [doc('Contrat de location signé', 'contrat', 6000), doc('Plan du domaine', 'document')], desc: 'Solde de 2 500 € dû le jour J.' });
  add({ id: 'wm_p_loc', title: 'Location — livraison & montage', ring: 'providers', s: D(8, 0), e: D(11, 30), venue: 'v_jardin', prov: 'wp_loc', equip: ['q_chaises', 'q_tables', 'q_guirl', 'q_groupe', 'q_projo'], fin: dep(400, 'confirme', 'Fleurs & déco'), docs: [doc('Devis Event Loc n°1187', 'devis', 600)] });
  add({ id: 'wm_p_coif', title: 'Coiffure & maquillage', ring: 'providers', s: D(8, 0), e: D(11, 0), venue: 'v_hotel', prov: 'wp_coif', fin: dep(350, 'confirme', 'Tenues & beauté') });
  add({ id: 'wm_p_fleur', title: 'Fleuriste — installation', ring: 'providers', s: D(9, 0), e: D(13, 0), venue: 'v_jardin', prov: 'wp_fleur', equip: ['q_arche'], fin: dep(800, 'confirme', 'Fleurs & déco'), docs: [doc('Devis Atelier Pivoine', 'devis', 1200)] });
  add({ id: 'wm_p_photo1', title: 'Photographe — préparatifs', ring: 'providers', s: D(9, 30), e: D(12, 0), venue: 'v_hotel', prov: 'wp_photo', fin: dep(900, 'confirme', 'Photo & vidéo'), docs: [doc('Contrat photographe', 'contrat', 1400)] });
  add({ id: 'wm_p_photo2', title: 'Photographe — first look, cérémonies & cocktail', ring: 'providers', s: D(11, 45), e: D(19, 45), venue: 'v_parc', prov: 'wp_photo', rsvp: 'pending', desc: 'Heures supplémentaires à confirmer avec le photographe.' });
  add({ id: 'wm_p_photo3', title: 'Photographe — soirée', ring: 'providers', s: D(20, 0), e: D(23, 30), venue: 'v_salle', prov: 'wp_photo' });
  add({ id: 'wm_p_video', title: 'Vidéaste — journée', ring: 'providers', s: D(13, 15), e: D(22, 30), venue: 'v_mairie', prov: 'wp_video', fin: dep(700, 'confirme', 'Photo & vidéo'), docs: [doc('Contrat vidéaste', 'contrat', 1000)] });
  add({ id: 'wm_p_off', title: 'Officiant — répétition & cérémonie', ring: 'providers', s: D(16, 0), e: D(17, 30), venue: 'v_jardin', prov: 'wp_off', rsvp: 'pending', fin: dep(250, 'estime', 'Divers & imprévus') });
  add({ id: 'wm_p_lab', title: 'Traiteur — livraison depuis le laboratoire', ring: 'providers', s: D(12, 0), e: D(12, 0) + trip('v_labo', 'v_jardin'), prov: 'wp_traiteur', venue: 'v_labo', desc: 'Trajet simulé.' });
  add({ id: 'wm_p_trait1', title: 'Traiteur — mise en place', ring: 'providers', s: D(13, 0), e: D(17, 35), venue: 'v_jardin', prov: 'wp_traiteur' });
  add({ id: 'wm_p_trait2', title: 'Traiteur — service cocktail & dîner', ring: 'providers', s: D(17, 35), e: D(23, 0), venue: 'v_salle', prov: 'wp_traiteur', fin: dep(5700, 'confirme', 'Traiteur'), docs: [doc('Contrat traiteur', 'contrat', 8200), doc('Menu final validé', 'document')] });
  add({ id: 'wm_p_pat', title: 'Pâtissier — livraison de la pièce montée', ring: 'providers', s: D(16, 45), e: D(17, 30), venue: 'v_salle', prov: 'wp_pat', fin: dep(200, 'confirme', 'Traiteur') });
  add({ id: 'wm_p_dj1', title: 'DJ — installation & balances', ring: 'providers', s: D(18, 30), e: D(19, 45), venue: 'v_salle', prov: 'wp_dj', equip: ['q_sono', 'q_booth'] });
  add({ id: 'wm_p_dj2', title: 'DJ — ambiance, dîner & bal', ring: 'providers', s: D(20, 0), e: D(2, 0, 1), venue: 'v_salle', prov: 'wp_dj', equip: ['q_sono', 'q_booth'], fin: dep(1200, 'confirme', 'Musique'), docs: [doc('Contrat DJ', 'contrat', 1600)] });
  add({ id: 'wm_p_plan', title: 'Coordination du jour J', ring: 'providers', s: D(8, 30), e: D(23, 30), venue: 'v_jardin', prov: 'wp_plan', docs: [doc('Rétroplanning du jour J', 'document')] });

  /* paiements passés ou programmés */
  const pay = (id: string, title: string, y: number, mo: number, d: number, amount: number, status: Finance['status'], cat: string, prov?: string, d1?: Doc) => add({ id, title, ring: 'finance', s: at(y, mo, d, 10), dur: 20, cat: 'moment', res: ['pay'], prov: prov, fin: dep(amount, status, cat), docs: d1 ? [d1] : [], color: '#e9d5ff' });
  pay('wm_pay_dom1', 'Acompte domaine', 2026, 9, 12, 2000, 'encaisse', 'Lieu', 'wp_domaine', doc('Facture acompte domaine', 'facture', 2000));
  pay('wm_pay_dom2', '2ᵉ acompte domaine', 2026, 11, 15, 1500, 'encaisse', 'Lieu', 'wp_domaine');
  pay('wm_pay_trait', 'Acompte traiteur', 2026, 10, 3, 2500, 'encaisse', 'Traiteur', 'wp_traiteur', doc('Facture acompte traiteur', 'facture', 2500));
  pay('wm_pay_pat', 'Acompte pièce montée', 2026, 11, 20, 100, 'encaisse', 'Traiteur', 'wp_pat');
  pay('wm_pay_photo', 'Acompte photographe', 2026, 10, 17, 500, 'encaisse', 'Photo & vidéo', 'wp_photo');
  pay('wm_pay_video', 'Acompte vidéaste', 2026, 10, 17, 300, 'encaisse', 'Photo & vidéo', 'wp_video');
  pay('wm_pay_dj', 'Acompte DJ', 2026, 11, 8, 400, 'encaisse', 'Musique', 'wp_dj');
  pay('wm_pay_fleur', 'Acompte fleuriste', 2026, 11, 22, 400, 'encaisse', 'Fleurs & déco', 'wp_fleur');
  pay('wm_pay_loc', 'Acompte location matériel', 2026, 11, 22, 200, 'encaisse', 'Fleurs & déco', 'wp_loc');
  pay('wm_pay_robe', 'Robe de mariée', 2026, 9, 5, 900, 'encaisse', 'Tenues & beauté');
  pay('wm_pay_costume', 'Costume du marié', 2026, 11, 14, 350, 'encaisse', 'Tenues & beauté');
  pay('wm_pay_coif', 'Acompte coiffure & maquillage', 2026, 11, 28, 100, 'encaisse', 'Tenues & beauté', 'wp_coif');
  pay('wm_pay_nav', 'Acompte navettes', 2026, 11, 30, 300, 'encaisse', 'Transport', 'wp_nav');
  pay('wm_pay_papier', 'Papeterie & faire-part', 2026, 11, 19, 450, 'encaisse', 'Papeterie');
  pay('wm_pay_alliances', 'Alliances', 2026, 10, 10, 700, 'encaisse', 'Alliances');
  pay('wm_pay_imprevus', 'Provision pour imprévus', 2027, 6, 25, 700, 'estime', 'Divers & imprévus');

  /* préparation */
  const prep = (id: string, title: string, y: number, mo: number, d: number, h: number, dur: number, desc: string, venue?: string, tasks?: string[]) => add({ id, title, ring: 'moments', s: at(y, mo, d, h), dur, res: ['prep'], venue, desc, tasks, color: '#bae6fd' });
  prep('wm_prep_faire', 'Envoi des faire-part', 2027, 1, 15, 10, 60, 'Impression livrée. Adresses vérifiées.', undefined, ['Étiqueter les enveloppes', 'Poster 80 faire-part']);
  prep('wm_prep_menu', 'Dégustation du menu final', 2027, 3, 13, 12, 120, 'Dernière dégustation avec la traiteuse.');
  prep('wm_prep_robe', 'Essayage final robe & costume', 2027, 4, 20, 15, 120, 'Dernières retouches.');
  prep('wm_prep_rsvp', 'Date limite des réponses', 2027, 5, 1, 9, 30, 'Relancer les invités qui n’ont pas répondu.');
  prep('wm_prep_evg', 'Enterrement de vie de jeune fille et de garçon', 2027, 5, 29, 14, 360, 'Organisé par les témoins.');
  prep('wm_prep_table', 'Plan de table finalisé', 2027, 6, 5, 16, 90, 'Placement des 10 tables.');
  prep('wm_prep_repet', 'Répétition de cérémonie', 2027, 6, 25, 17, 90, 'Avec l’officiant, les témoins et les parents.', 'v_jardin');
  link('wm_prep_faire', 'wm_prep_rsvp', 0, false);
  link('wm_prep_rsvp', 'wm_prep_table', 0, false);
  link('wm_prep_table', 'wm_prep_repet', 0, false);

  /* souvenirs */
  const mem = (id: string, title: string, y: number, mo: number, d: number, h: number, dur: number, text: string, url?: string, cap?: string) => add({ id, title, ring: 'memories', s: at(y, mo, d, h), dur, res: ['mem'], important: true, cat: 'moment', color: '#fbcfe8', media: [...(url ? [{ id: `${id}_p`, kind: 'photo' as const, url, text: cap, ts: at(y, mo, d, h) + dur * MIN }] : []), { id: `${id}_t`, kind: 'text' as const, text, ts: at(y, mo, d, h) + dur * MIN }] });
  mem('wm_mem_rencontre', 'Première rencontre', 2020, 9, 12, 20, 180, 'Un concert, une phrase en commun, et la soirée n’a plus voulu finir.');
  mem('wm_mem_demande', 'La demande en mariage', 2026, 2, 14, 19, 150, 'Il a dit : « Et si on prenait notre temps, ensemble ? » J’ai dit oui avant la fin de la phrase.', '/demo/fiancailles.jpg', 'Colline de Fourvière, au coucher du soleil');
  mem('wm_mem_familles', 'Dîner des deux familles', 2026, 3, 21, 19, 180, 'Les pères ont parlé de pêche pendant deux heures. Les mères ont déjà tout organisé.');
  mem('wm_mem_robe', 'Le jour de la robe', 2026, 9, 5, 14, 180, 'Sixième essayage. Les larmes de ma mère ont tranché.');
  mem('wm_mem_visite', 'Coup de cœur pour le domaine', 2026, 9, 10, 15, 120, 'Les cèdres, la lumière de fin d’après-midi : on a signé le soir même.', '/demo/domaine.jpg', 'Le jardin du domaine');
  mem('wm_mem_degus', 'Dégustation chez le traiteur', 2026, 10, 3, 12, 150, 'Le dessert a fait l’unanimité. Le menu est choisi.');

  /* liens de causalité */
  link('wm_prepa_c', 'wm_t_parc', 10, false);
  link('wm_t_parc', 'wm_firstlook', 10, false);
  link('wm_firstlook', 'wm_t_mairie', 20, false);
  link('wm_t_mairie', 'wm_civil', 20, false);
  link('wm_arrivee', 'wm_civil', 0, true);
  link('wm_civil', 'wm_t_nav1', 15, false);
  link('wm_civil', 'wm_t_nav2', 25, false);
  link('wm_civil', 'wm_t_dom', 25, false);
  link('wm_t_nav1', 'wm_laique', 30, false);
  link('wm_t_nav2', 'wm_laique', 30, false);
  link('wm_t_dom', 'wm_laique', 30, false);
  link('wm_laique', 'wm_photos', 0, true);
  link('wm_photos', 'wm_cocktail', 0, true);
  link('wm_cocktail', 'wm_diner', 30, false);
  link('wm_diner', 'wm_discours', 0, true);
  link('wm_discours', 'wm_piece', 0, true);
  link('wm_piece', 'wm_bal', 15, false);
  link('wm_bal', 'wm_t_ret', 15, false);
  link('wm_p_lab', 'wm_p_trait1', 30, false);
  link('wm_p_loc', 'wm_laique', 60, false);
  link('wm_p_fleur', 'wm_laique', 60, false);
  link('wm_p_dj1', 'wm_bal', 60, false);

  const scenarios: Scenario[] = [
    { id: 's_rain', name: 'Pluie : cérémonie laïque dans la grande salle', desc: 'Repli en salle. Il faut 30 min pour réinstaller les chaises : tout ce qui suit glisse, les prestataires confirmés sont protégés.', icon: 'rain', ops: [{ moment: 'wm_laique', shiftMin: 30, venue: 'v_salle' }] },
    { id: 's_late', name: 'Cérémonie civile à 15 h (+ 1 h)', desc: 'La mairie propose un créneau plus tardif. Navettes, cérémonie laïque, cocktail et dîner se recalculent.', icon: 'clock', ops: [{ moment: 'wm_civil', shiftMin: 60 }] },
    { id: 's_short', name: 'Cocktail raccourci de 30 min', desc: 'Moins de temps debout, plus de marge avant le dîner.', icon: 'glass', ops: [{ moment: 'wm_cocktail', durDeltaMin: -30 }] },
    { id: 's_traffic', name: 'Trafic dense : trajets + 60 %', desc: 'Recalcule toutes les durées de trajet simulées et décale ce qui en dépend.', icon: 'car', ops: [], traffic: 1.6 },
  ];

  const cfg: WeddingCfg = {
    names: ['Camille', 'Gabriel'], date: D(14, 0), budget: 25000, guestsTarget: 80, rings: WEDDING_RINGS.map((r) => ({ ...r })),
    venues, equipment, scenarios, groups: WEDDING_GROUPS, filter: {},
  };
  return { people: Object.values(people), moments, links, cfg };
}
