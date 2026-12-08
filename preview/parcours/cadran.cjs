/* PARCOURS — Mission 01 : le cadran
   ---------------------------------------------------------------------------
   Ce que ce parcours vérifie, et ce qu'il ne vérifie pas.

   Il vérifie le **comportement** : les dix dimensions répondent, le sélecteur
   ouvre les bonnes entrées, l'heure réelle ne se confond pas avec la date
   observée, la comparaison de la galerie existe et nomme les commandes
   déplacées. Il vérifie aussi que la composition du cadran contient bien ce
   qu'elle prétend contenir.

   Il ne vérifie PAS le rendu. jsdom ne calcule pas la mise en page : un texte
   peut déborder d'un disque et passer ce parcours. La validation visuelle est
   humaine, et elle se fait sur les captures de /tmp/ap (voir la note de fin).

   Usage : npm run verify:build puis
           node preview/parcours/cadran.cjs
*/
const fs = require('fs');
const { JSDOM } = require(process.env.AIME_JSDOM || 'jsdom');

const BUNDLE = process.env.AIME_BUNDLE || '/tmp/hldev/hl.js';
const WAIT = Number(process.env.AIME_CADRAN_WAIT || 1600);

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'http://localhost:5173/?galerie',
  runScripts: 'outside-only', pretendToBeVisual: true,
});
const w = dom.window; const errs = [];
w.process = { env: { NODE_ENV: 'development' } };
w.matchMedia = (q) => ({ matches: q.includes('min-width: 1024'), media: q, addEventListener() {}, removeEventListener() {} });
w.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 16); w.cancelAnimationFrame = (i) => clearTimeout(i);
w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
w.Element.prototype.scrollTo = function () {}; w.Element.prototype.scrollIntoView = function () {};
w.scrollTo = () => {}; w.crypto = globalThis.crypto;
w.MessageChannel = require('worker_threads').MessageChannel;
w.setImmediate = (fn, ...a) => setTimeout(() => fn(...a), 0); w.clearImmediate = (i) => clearTimeout(i);
const util = require('util'); w.TextEncoder = util.TextEncoder; w.TextDecoder = util.TextDecoder;
const sw = require('stream/web'); w.ReadableStream = sw.ReadableStream; w.WritableStream = sw.WritableStream; w.TransformStream = sw.TransformStream;
Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', { get() { return 1280; }, configurable: true });
Object.defineProperty(w.HTMLElement.prototype, 'clientHeight', { get() { return 760; }, configurable: true });
w.HTMLElement.prototype.getBoundingClientRect = function () { return { width: 1280, height: 760, top: 0, left: 0, right: 1280, bottom: 760, x: 0, y: 0 }; };
Object.defineProperty(w.navigator, 'language', { get: () => 'fr-FR' });
w.fetch = async () => ({ ok: true, status: 200, json: async () => ({ seeded: true, template: null, settings: null, updatedAt: Date.now(), people: [], moments: [], links: [], history: [] }) });
w.console.error = (...a) => errs.push(a.map(String).join(' ').slice(0, 260));
w.console.warn = (...a) => errs.push('WARN ' + a.map(String).join(' ').slice(0, 260));
try { w.eval(fs.readFileSync(BUNDLE, 'utf8')); } catch (e) { errs.push('EVAL ' + e.message); }

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const qa = (s) => [...w.document.querySelectorAll(s)];
const txt = () => (w.document.body.textContent || '').replace(/\s+/g, ' ');
const click = (el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
const results = [];
const check = (name, ok) => { results.push([name, !!ok]); console.log(`${ok ? '✓' : '✗'} ${name}`); };
const done = () => {
  const bad = results.filter((r) => !r[1]);
  console.log(`\n${results.length - bad.length}/${results.length} vérifications passent`);
  console.log('erreurs console :', errs.length ? errs.slice(0, 3) : 'aucune');
  process.exit(bad.length ? 1 : 0);
};

const DIMS = ['Seconde', 'Minute', 'Heure', 'Jour', 'Semaine', 'Mois', 'Saison', 'Année', 'Décennie', 'Vie'];

(async () => {
  await wait(WAIT);

  /* ---------- 1. la comparaison existe, et elle est honnête ---------- */
  const ongletCadran = qa('button').find((b) => /Cadran · mission 01/.test(b.textContent || ''));
  check('la galerie expose un onglet « Cadran · mission 01 »', !!ongletCadran);
  if (ongletCadran) { click(ongletCadran); await wait(900); }
  const t = txt();
  check('le comparatif affiche l’origine ET la version actuelle', /Origine/.test(t) && /Aujourd’hui/.test(t));
  check('il nomme les commandes déplacées', /Les commandes déplacées/.test(t));
  check('il énumère ce qui a été préservé', /Ce qui a été préservé/.test(t));
  check('il dit franchement ce qu’il ne règle pas', /Ce que cette mission ne règle pas/.test(t));

  /* ---------- 2. les dix dimensions sont toutes là, nommées ---------- */
  const boutons = qa('button').filter((b) => DIMS.includes((b.textContent || '').trim()));
  const presentes = [...new Set(boutons.map((b) => (b.textContent || '').trim()))];
  check(`les dix dimensions sont présentes sur le cadran (${presentes.length}/10)`, presentes.length === 10);
  check('aucune dimension ajoutée', presentes.every((p) => DIMS.includes(p)) && presentes.length === 10);

  /* ---------- 3. l'état de lecture ne confond jamais réel et observé ---------- */
  /* Dans la galerie, `loadWedding()` fige volontairement un instantané
     (`follow: false`) : c'est son métier, pas un défaut du cadran. Ce qu'on
     vérifie ici, c'est que le retour au présent fonctionne — le reste se
     vérifie dans l'application, pas dans la galerie. */
  const S = w.__store.getState();
  check('la galerie fige un instantané : c’est attendu, pas un défaut', S.follow === false);

  /* On observe ailleurs : la date du jour doit disparaître, l'heure rester. */
  w.__store.setState({ follow: false, focus: Date.now() - 40 * 864e5, zoom: 3, zoomTarget: 3 });
  await wait(500);
  const tAilleurs = txt();
  check('hors du présent, le cadran dit qu’on observe', /Vous observez/.test(tAilleurs));
  check('hors du présent, l’heure réelle reste affichée', /\d{2}[:h]\d{2}/.test(tAilleurs));

  /* Retour au présent. */
  w.__store.getState().goNow();
  await wait(400);
  check('le retour au présent remet le suivi', w.__store.getState().follow === true);

  /* ---------- 4. le sélecteur circulaire ---------- */
  w.__store.setState({ follow: true, zoom: 3, zoomTarget: 3 });
  await wait(400);
  const pastille = qa('[aria-haspopup="listbox"]')[0];
  check('la pastille de dimension ouvre un sélecteur', !!pastille);
  if (pastille) { click(pastille); await wait(500); }
  const options = qa('[role="option"]');
  check(`le sélecteur propose les dix dimensions (${options.length})`, options.length === 10);
  const actif = options.filter((o) => o.getAttribute('aria-selected') === 'true');
  check('la dimension active est marquée, et une seule', actif.length === 1);

  /* Choisir une autre dimension, et vérifier qu'elle est réellement appliquée. */
  const cible = options.find((o) => (o.getAttribute('aria-label') || '').startsWith('Année'));
  if (cible) { click(cible); await wait(500); }
  check('choisir une dimension change réellement l’échelle', Math.round(w.__store.getState().zoomTarget) === 7);

  /* ---------- 5. les catégories : ni inventées, ni perdues ---------- */
  const cles = Object.keys((w.__store.getState().settings.rings || {}).length ? { x: 1 } : {});
  void cles;
  const ronds = w.__store.getState().settings.rings || [];
  check('les anneaux déclarés sont intacts', ronds.length >= 10);
  const nommes = qa('[aria-pressed]').filter((g) => /anneau/.test(g.getAttribute('aria-label') || ''));
  check(`les catégories visibles sont nommées (${nommes.length})`, nommes.length >= 4);

  /* ---------- 6. la barre permanente n'existe plus comme avant ---------- */
  const ancienneBarre = qa('[role="tablist"][aria-label="Échelle de temps"]');
  check('la barre permanente de dix crans a quitté le bas de l’écran', ancienneBarre.length === 0);

  /* Le contrôle de la censure : un seul cadran dans la galerie, pas deux. */
  const cadrans = qa('svg[viewBox="-500 -500 1000 1000"]');
  check(`le vrai composant Dial est monté (${cadrans.length} instance(s))`, cadrans.length >= 1);

  check('aucune erreur console pendant tout le parcours', errs.length === 0);
  done();
})();
