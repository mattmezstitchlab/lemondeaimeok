/* PARCOURS 3 — préparer : les surfaces qui existaient doivent s'ouvrir, et ce qui
   vient d'ailleurs (calendrier) doit se déclarer comme tel. */
const { boot, wedding } = require('./_harnais.cjs');
const { w, wait, qa, txt, click, check, done } = boot({ home: true });
(async () => {
  await wait(2400);
  const accueil = qa('[aria-label="Accueil AIME"]').length === 1;
  click(qa('button').find(b => b.textContent.trim() === 'Créer notre mariage')); await wait(500);
  const creation = qa('[aria-label="Imaginez votre mariage"]').length === 1;
  const form = qa('[aria-label="Imaginez votre mariage"] form')[0];
  const fields = form ? Array.from(form.querySelectorAll('input')).filter(x => x.placeholder === 'Prénom') : [];
  click(qa('[aria-label="Imaginez votre mariage"] button').find(b => b.getAttribute('aria-label') === 'Fermer')); await wait(700);
  click(qa('button').find(b => b.textContent.trim() === 'Explorer le cadran')); await wait(700);
  const base = wedding(w, 6); // un mariage à venir
  const A = w.__store.getState();

  /* ---- les surfaces préservées ---- */
  const scales = qa('button').filter((b) => /^(Seconde|Minute|Heure|Jour|Semaine|Mois|Saison|Année|Décennie|Vie)$/.test(b.textContent.trim()));
  check('accueil → formulaire de création → cadran et ses 10 échelles', accueil && creation && fields.length === 2 && scales.length === 10);
  const dims = (w.__store.getState().settings.rings || []).length;
  check('les 10 dimensions sont déclarées', dims === 10);

  const panels = ['rings', 'settings', 'conflicts', 'memory', 'sky', 'spaces', 'map', 'budget', 'scenarios', 'people', 'journal', 'account', 'dream', 'forever', 'soundtrack'];
  let open = 0;
  for (const p of panels) { w.__store.getState().setPanel(p); await wait(520); if (txt().length > 250) open++; w.__store.getState().setPanel(null); await wait(180); }
  check(`les ${panels.length} panneaux s’ouvrent`, open === panels.length);

  w.__store.getState().openDream('minisite'); await wait(900);
  check('l’éditeur du mini-site remplace le salon, sans affiche autonome ni bande-annonce', qa('[aria-label="Modifier le mini-site"]').length === 1 && /Faire-part/.test(txt()) && !qa('button').some(b => /bande-annonce/i.test(b.textContent)));
  w.__store.getState().setDreamTab('lobby'); w.__store.getState().setPanel(null); await wait(400);
  click(qa('button').find((b) => b.textContent.trim() === 'AI')); await wait(400);
  const ai = qa('.aime-row-l').map((b) => b.textContent.trim());
  click(qa('.aime-row').find((b) => b.querySelector('.aime-row-l')?.textContent === 'Carte & lieux')); await wait(1400);
  const world = w.__store.getState().worldOpen && qa('[aria-label="THE WORLD"]').length === 1;
  click(qa('button').find((b) => b.textContent.trim() === 'Gérer les lieux')); await wait(700);
  const map = w.__store.getState().panel === 'map' && !w.__store.getState().worldOpen;
  w.__store.getState().setPanel(null); await wait(400);
  check('AI : 4 entrées, carte et lieux réunis, sans perte d’accès', ai.length === 4 && ai.includes('Conflits & risques') && ai.includes('Jour J · Programme') && !ai.includes('À risque') && !ai.includes('Mode LIVE') && world && map);

  /* ---- un événement venu d'un calendrier ---- */
  const dstr = new Date(base).toISOString().slice(0, 10).replace(/-/g, '');
  const msg = w.__store.getState().importICS(`BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:x\r\nDTSTART:${dstr}T140000\r\nDTEND:${dstr}T150000\r\nSUMMARY:Essai costume\r\nEND:VEVENT\r\nEND:VCALENDAR`);
  await wait(500);
  check(`l’import aboutit (${msg})`, /importé/.test(msg));
  const imp = Object.values(w.__store.getState().data.moments).find((m) => m.title === 'Essai costume');
  check('l’événement importé appartient à l’univers courant', imp && imp.universe === 'wedding');
  check('il est visible dans la journée (ring moments, propriétaire moi)', imp && imp.ring === 'moments' && imp.owner === 'me');
  check('sa provenance est écrite', imp && imp.source === 'ics');
  w.__store.getState().select(imp.id); await wait(800);
  check('la fiche dit d’où vient l’heure', /Importé depuis un calendrier/.test(txt()));
  check('et met en garde : ce n’est pas une confirmation', /pas d’une confirmation/.test(txt()));
  w.__store.getState().select(null); await wait(400);
  check('une saisie directe ne porte aucune provenance', Object.values(w.__store.getState().data.moments).filter((m) => m.source).length === 1);

  /* ---- le moteur de causalité ---- */
  const q = new Date(base); q.setHours(15, 0, 0, 0);
  const b = q.getTime();
  w.__store.getState().createMoment({ title: 'A', start: b, end: b + 45 * 60000, universe: 'wedding', ring: 'moments', status: 'confirmed', owner: 'me' }, 't');
  w.__store.getState().createMoment({ title: 'B', start: b + 30 * 60000, end: b + 120 * 60000, universe: 'wedding', ring: 'moments', status: 'tentative', owner: 'me' }, 't');
  await wait(600);
  w.__store.getState().setPanel('conflicts'); await wait(800);
  check('le chevauchement est détecté', /se chevauchent/.test(txt()));

  /* ---- l'historique rend tout réversible ---- */
  const before = w.__store.getState().history.length;
  w.__store.getState().createMoment({ title: 'C', start: b + 300 * 60000, end: b + 360 * 60000, universe: 'wedding', ring: 'moments', status: 'planned', owner: 'me' }, 't');
  await wait(400);
  check('l’action entre dans l’historique', w.__store.getState().history.length > before);
  w.__store.getState().undo(); await wait(400);
  check('l’annulation retire réellement le moment', !Object.values(w.__store.getState().data.moments).some((m) => m.title === 'C'));
  w.__store.getState().setPanel(null); await wait(500);
  w.__store.getState().createWorld({ names: ['Alex', 'Sam'], date: base, place: 'Lille', portraits: [undefined, undefined] });
  await wait(400);
  click(qa('button').find(b => b.getAttribute('aria-label') === 'AIME · retour à l’accueil')); await wait(700);
  const mini = qa('[aria-label="Accueil AIME"]')[0];
  const introduction = mini?.querySelector('#mini-site-introduction');
  const fairePart = mini?.querySelector('#faire-part');
  check('création → logo AIME → mini-site personnalisé, cadran permanent et faire-part', !!introduction && introduction.textContent.includes('Alex') && introduction.textContent.includes('Sam') && introduction.nextElementSibling?.id === 'horloge' && !!fairePart && !!mini?.querySelector('#horloge svg[aria-label="Cadran des moments sur 24 heures"]') && !!introduction.querySelector('img') && !mini?.querySelector('[aria-label="Outils privés des mariés"]') && qa('button').some(b => b.textContent.trim() === 'Mon espace privé'));
  const beforeMini = w.__store.getState().settings.wedding.dream.mini;
  w.__store.getState().updateDream({mini:{...beforeMini,info:'Accès de test',sections:{...beforeMini.sections,info:true}}}); await wait(350);
  click(qa('button').find(b => b.textContent.includes('Je viens au mariage'))); await wait(350);
  const guestFirst = mini.querySelector('#horloge')?.nextElementSibling?.id === 'infos';
  const stillThere = !!mini.querySelector('#faire-part') && !mini.querySelector('[aria-label="Outils privés des mariés"]');
  click(qa('button').find(b => b.textContent.trim() === 'Tout')); await wait(350);
  check('intentions : priorité réelle des rubriques, sans perte de contenu ni accès privé', guestFirst && stillThere && mini.querySelector('#horloge')?.nextElementSibling?.id === 'faire-part');
  w.__store.getState().updateDream({mini:beforeMini}); await wait(200);
  click(qa('button').find(b => b.textContent.trim() === 'Mon espace privé')); await wait(350);
  click(qa('button').find(b => b.textContent.trim() === 'Jour J · Programme')); await wait(800);
  check('jour J : programme et météo, réglages avancés fermés', w.__store.getState().panel === 'sky' && /Programme de la journée/.test(txt()) && qa('details').some(d => /Réglages avancés du ciel/.test(d.textContent) && !d.open));
  // Le même profil alimente les tables, les invités et l'historique.
  const g = { id: 'seat_guest_1', name: 'Lou Test', kind: 'guest', color: '#bbb', universe: 'wedding', rsvp: 'accepted', plusOne: true };
  const h = { id: 'seat_guest_2', name: 'Noa Test', kind: 'guest', color: '#bbb', universe: 'wedding', rsvp: 'pending' };
  const provider = { id: 'seat_provider', name: 'Prestataire Test', kind: 'provider', color: '#bbb', universe: 'wedding', rsvp: 'accepted' };
  for (const p of [g,h,provider]) w.__store.getState().upsertPerson(p);
  click(qa('button').find(b => b.getAttribute('aria-label') === 'AIME · retour à l’accueil')); await wait(600);
  click(qa('button').find(b => b.textContent.trim() === 'Mon espace privé')); await wait(350);
  click(qa('button').find(b => b.textContent.trim() === 'Plan de table')); await wait(700);
  click(qa('button').find(b => b.textContent.trim() === 'Ajouter une table')); await wait(500);
  const a = w.__store.getState();
  const t = a.settings.wedding.seatingTables?.[0];
  check('accueil → plan de table : ajout de table et exclusion des prestataires', a.panel === 'seating' && t?.capacity === 8 && !qa('select').some(e => e.getAttribute('aria-label') === 'Table de Prestataire Test'));
  const cap = qa('input').find(e => e.getAttribute('aria-label') === 'Chaises de la table 1');
  if (cap) { cap.value='2'; cap.dispatchEvent(new w.FocusEvent('focusout',{bubbles:true})); }
  await wait(400);
  const assign = (name, number) => {const e=qa('select').find(e=>e.getAttribute('aria-label')==='Table de '+name); if(e){e.value=String(number);e.dispatchEvent(new w.Event('change',{bubbles:true}));}};
  assign('Lou Test',1); await wait(450);
  check('placement unique et accompagnant : deux places réservées', w.__store.getState().data.people[g.id].table === 1 && w.__store.getState().settings.wedding.seatingTables[0].capacity === 2 && /2 place\(s\) réservée\(s\) · 0 libre/.test(txt()));
  const opt = qa('select').find(e=>e.getAttribute('aria-label')==='Table de Noa Test')?.querySelector('option[value="1"]');
  assign('Noa Test',1); await wait(400);
  check('surcharge bloquée et suppression d’une table occupée interdite', !!opt?.disabled && !w.__store.getState().data.people[h.id].table && qa('button').some(b=>b.textContent.trim()==='Supprimer cette table' && b.disabled));
  click(qa('button').find(b=>b.getAttribute('aria-label')==='Annuler le dernier changement de données')); await wait(400);
  const undone=!w.__store.getState().data.people[g.id].table;
  click(qa('button').find(b=>b.getAttribute('aria-label')==='Rétablir le dernier changement de données')); await wait(450);
  check('placement annulable et rétablissable via l’historique commun', undone && w.__store.getState().data.people[g.id].table===1);
  const saved=JSON.parse(w.localStorage.getItem('horsloge:v1')||'{}');
  check('tables et placements conservés dans le même stockage local', saved.settings?.wedding?.seatingTables?.[0]?.capacity===2 && saved.data?.people?.[g.id]?.table===1);
  done();
})();
