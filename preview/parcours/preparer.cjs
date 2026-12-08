/* PARCOURS 3 — préparer : les surfaces qui existaient doivent s'ouvrir, et ce qui
   vient d'ailleurs (calendrier) doit se déclarer comme tel. */
const { boot, wedding } = require('./_harnais.cjs');
const { w, wait, qa, txt, click, check, done } = boot();
(async () => {
  await wait(2400);
  const base = wedding(w, 6); // un mariage à venir
  const A = w.__store.getState();

  /* ---- les surfaces préservées ---- */
  const scales = qa('button').filter((b) => /^(Seconde|Minute|Heure|Jour|Semaine|Mois|Saison|Année|Décennie|Vie)$/.test(b.textContent.trim()));
  check('le cadran expose ses 10 échelles', scales.length === 10);
  const dims = (w.__store.getState().settings.rings || []).length;
  check('les 10 dimensions sont déclarées', dims === 10);

  const panels = ['rings', 'settings', 'conflicts', 'memory', 'sky', 'spaces', 'map', 'budget', 'scenarios', 'people', 'journal', 'account', 'dream', 'forever', 'soundtrack'];
  let open = 0;
  for (const p of panels) { w.__store.getState().setPanel(p); await wait(520); if (txt().length > 250) open++; w.__store.getState().setPanel(null); await wait(180); }
  check(`les ${panels.length} panneaux s’ouvrent`, open === panels.length);

  w.__store.getState().openDream('minisite'); await wait(900);
  const tabs = qa('[role="tab"]').map(b => b.textContent.trim());
  check('le mini-site des mariés s’ouvre avec les trois onglets utiles, sans affiche ni bande-annonce', txt().length > 250 && tabs.includes('Mon mariage') && tabs.includes('Compte à rebours') && tabs.includes('Mini-site') && !tabs.includes('Affiche') && !qa('button').some(b => /bande-annonce/i.test(b.textContent)));
  w.__store.getState().setDreamTab('lobby'); w.__store.getState().setPanel(null); await wait(400);
  click(qa('button').find((b) => b.textContent.trim() === 'AI')); await wait(400);
  const ai = qa('.aime-row-l').map((b) => b.textContent.trim());
  click(qa('.aime-row').find((b) => b.querySelector('.aime-row-l')?.textContent === 'Carte & lieux')); await wait(1400);
  const world = w.__store.getState().worldOpen && qa('[aria-label="THE WORLD"]').length === 1;
  click(qa('button').find((b) => b.textContent.trim() === 'Gérer les lieux')); await wait(700);
  const map = w.__store.getState().panel === 'map' && !w.__store.getState().worldOpen;
  w.__store.getState().setPanel(null); await wait(400);
  check('AI : 5 entrées, carte et lieux réunis, sans perte d’accès', ai.length === 5 && ai.includes('Conflits & risques') && ai.includes('Jour J') && !ai.includes('À risque') && !ai.includes('Mode LIVE') && world && map);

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
  done();
})();
