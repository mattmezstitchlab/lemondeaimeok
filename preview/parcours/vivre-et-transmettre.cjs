/* PARCOURS 2 — vivre, puis conserver : le passé se déclare, le risque s'assume,
   le livre se compose, le dossier se lit sans AIME. */
const { boot, wedding } = require('./_harnais.cjs');
const { w, wait, qa, txt, click, check, done } = boot();
let printed = null; let saved = null;
w.open = () => ({ opener: null, document: { write: (h) => { printed = h; }, close() {} } });
w.URL.createObjectURL = (b) => { saved = b; w.__saved = b; return 'blob:x'; };
w.URL.revokeObjectURL = () => {};
const setInput = (el, v) => { const s = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value').set; s.call(el, v); el.dispatchEvent(new w.Event('input', { bubbles: true })); };
(async () => {
  await wait(2400);
  const base = wedding(w, -3); // un mariage qui a déjà eu lieu
  const A = w.__store.getState();
  A.createMoment({ title: 'Cérémonie laïque', start: base, end: base + 45 * 60000, universe: 'wedding', ring: 'moments', status: 'confirmed', owner: 'me', important: true }, 'programme');
  A.createMoment({ title: 'Cocktail', start: base + 30 * 60000, end: base + 120 * 60000, universe: 'wedding', ring: 'moments', status: 'tentative', owner: 'me' }, 'programme');
  A.upsertPerson({ id: 'p1', name: 'Jean Martin', company: 'Studio Photo', trade: 'Photographe', phone: '+33 6 12 34 56 78', kind: 'provider', universe: 'wedding' });
  await wait(600);
  const mid = Object.values(w.__store.getState().data.moments).find((m) => m.title === 'Cérémonie laïque').id;

  /* ---- 1. le passé se déclare ---- */
  w.__store.getState().updateMoment(mid, { lived: { start: base + 10 * 60000, end: base + 55 * 60000, at: Date.now() } }, 'vécu');
  await wait(400);
  const lv = w.__store.getState().data.moments[mid].lived;
  check('un vécu décalé se déclare', lv && lv.start === base + 600000);
  check('le vécu se distingue du prévu', w.__store.getState().data.moments[mid].start === base);

  /* ---- 2. un risque peut être assumé ---- */
  w.__store.getState().setPanel('conflicts'); await wait(800);
  check('le chevauchement est vu par le moteur', /se chevauchent/.test(txt()));
  const ass = qa('button').find((b) => b.textContent.trim() === 'Assumer');
  click(ass); await wait(700);
  const assumed = Object.values(w.__store.getState().data.moments).filter((m) => (m.assumed || []).length);
  check('le risque assumé est écrit avec son texte', assumed.length > 0 && !!assumed[0].assumed[0].text);
  check('il reste visible : on ne masque pas le réel', /se chevauchent/.test(txt()));
  check('il ne réclame plus rien', /ne le propose plus à la résolution/.test(txt()));
  const re = qa('button').find((b) => b.textContent.trim() === 'Réexaminer');
  click(re); await wait(500);
  check('il peut être réexaminé', Object.values(w.__store.getState().data.moments).every((m) => !(m.assumed || []).length));
  click(qa('button').find((b) => b.textContent.trim() === 'Assumer')); await wait(500);
  w.__store.getState().setPanel(null); await wait(400);

  /* ---- 3. la fiche du Jour J ---- */
  w.__store.getState().setHorsLoge(true); await wait(1400);
  const dayOpen = qa('[aria-label="Jour J Live"]').length === 1;
  click(qa('button').find((b) => b.textContent.trim() === 'Musique')); await wait(1500);
  const musicOpen = w.__store.getState().soundLive && !w.__store.getState().horsLoge;
  click(qa('button').find((b) => b.textContent.trim() === 'Retour au Jour J')); await wait(1600);
  check('le Jour J et le mode Musique communiquent', dayOpen && musicOpen && w.__store.getState().horsLoge && !w.__store.getState().soundLive && qa('[aria-label="Jour J Live"]').length === 1);
  click(qa('button').find((b) => b.getAttribute('aria-label') === 'Réel ou démonstration')); await wait(700);
  click(qa('button').find((b) => /Imprimer la fiche/.test(b.textContent || ''))); await wait(600);
  check('la fiche A4 est produite', !!printed && printed.length > 2000);
  check('elle porte le déroulé', /Cérémonie laïque/.test(printed || ''));
  /* La légende ne liste que les états réellement présents : on ne légende pas
     ce qui n'est pas sur la page. La cérémonie est devenue « Vécu », le cocktail
     reste « Terminé, non confirmé ». */
  const leg = ((printed || '').match(/<div class="legend">[\s\S]*?<\/div>/) || [''])[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check(`la légende ne nomme que les états présents (${leg.trim()})`, /Vécu/.test(leg) && /Terminé/.test(leg) && !/Souhaité/.test(leg));
  check('elle porte les hypothèses réelles', /Ce que cette fiche suppose/.test(printed || ''));
  check('elle porte une empreinte', /AIME-FICHE [A-Z0-9]+/.test(printed || ''));
  const fp = ((printed || '').match(/AIME-FICHE ([A-Z0-9]+)/) || [])[1];
  w.__store.getState().setHorsLoge(false); await wait(500);

  /* ---- 4. le livre se compose ---- */
  try { w.__store.getState().ensureForever(); } catch { /* déjà */ }
  w.__store.getState().setPanel('memory'); await wait(800);
  const replayLink = qa('button').some((b) => b.textContent.trim() === 'Revoir la journée');
  click(qa('button').find((b) => b.textContent.trim() === 'Livre de vie & capsules')); await wait(900);
  const foreverOpen = w.__store.getState().panel === 'forever';
  click(qa('button').find((b) => b.textContent.trim() === 'Livre de vie')); await wait(700);
  check('la mémoire ouvre le livre et conserve le replay', replayLink && foreverOpen && /chapitre/i.test(txt()) && !/Aucun souvenir/.test(txt()));

  /* ---- 5. le dossier de transmission ---- */
  click(qa('button').find((b) => b.textContent.trim() === 'Conserver')); await wait(700);
  check('la lecture d’empreinte rappelle sa limite', /n’est pas une signature/.test(txt()));
  const input = qa('input').find((i) => /empreinte/i.test((i.getAttribute('aria-label') || '') + (i.placeholder || '')));
  setInput(input, fp); await wait(200);
  click(qa('button').find((b) => /Vérifier/.test(b.textContent || ''))); await wait(500);
  check('l’empreinte juste est reconnue', /Même programme/.test(txt()));
  setInput(input, 'ZZZZZZZ'); await wait(200);
  click(qa('button').find((b) => /Vérifier/.test(b.textContent || ''))); await wait(500);
  check('une empreinte fausse est signalée', /Programme changé/.test(txt()));

  click(qa('button').find((b) => /Construire le dossier/.test(b.textContent || '')));
  for (let i = 0; i < 40 && !saved; i++) await wait(300);
  check('le dossier est produit', !!saved && saved.size > 1000);

  const b64 = await w.eval(`new Promise((res,rej)=>{ const fr=new FileReader(); fr.onload=()=>res(fr.result); fr.onerror=()=>rej(fr.error); fr.readAsDataURL(window.__saved); })`);
  require('fs').writeFileSync('/tmp/aime-archive.zip', Buffer.from(String(b64).split(',')[1] || '', 'base64'));
  const zip = await require('jszip').loadAsync(require('fs').readFileSync('/tmp/aime-archive.zip'));
  const names = Object.keys(zip.files).filter((n) => !zip.files[n].dir);
  check('le dossier contient index, données et mode d’emploi', ['index.html', 'data.json', 'LISEZMOI.txt'].every((n) => names.includes(n)));
  const dj = JSON.parse(await zip.file('data.json').async('string'));
  check('la chronologie du vécu est transmise', dj.vecu.length === 1 && dj.vecu[0].decalage_min === 10);
  check('les risques assumés sont transmis avec leur raison', dj.risquesAssumes.length > 0);
  check('le livre transmis est composé', dj.book.chapters.length > 0);
  const lz = await zip.file('LISEZMOI.txt').async('string');
  check('le mode d’emploi prévient : contenus privés', /contenus privés/.test(lz));
  check('il dit que la conservation ne se délègue pas', /plusieurs copies/.test(lz));
  check('il refuse de se faire passer pour un testament', /pas un testament/.test(lz));
  done();
})();
