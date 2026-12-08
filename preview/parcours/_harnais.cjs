/* Harnais commun des parcours AIME.
   Il n'est pas dans src/ : ce n'est pas l'application, c'est l'outil qui la regarde.
   Usage : npm run verify:build puis node preview/parcours/<fichier>.cjs */
/* jsdom n'est pas une dépendance du projet : ces parcours servent à vérifier,
   pas à faire tourner l'application. On l'emprunte où il se trouve. */
const fs = require('fs');
function loadJSDOM() {
  for (const p of ['jsdom', '/tmp/node_modules/jsdom']) { try { return require(p).JSDOM; } catch { /* suivant */ } }
  throw new Error('jsdom est absent : installez-le hors du projet (npm i -g jsdom) ou pointez AIME_JSDOM.');
}
const JSDOM = process.env.AIME_JSDOM ? require(process.env.AIME_JSDOM).JSDOM : loadJSDOM();
const BUNDLE = process.env.AIME_BUNDLE || '/tmp/hldev/hl.js';
function boot(opts = {}) {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: opts.home ? 'http://localhost:5173/' : 'http://localhost:5173/?atelier', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window; const errs = [];
  w.process = { env: { NODE_ENV: 'development' } };
  w.matchMedia = (q) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} });
  w.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 16); w.cancelAnimationFrame = (i) => clearTimeout(i);
  w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }; w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.Element.prototype.scrollTo = function () {}; w.Element.prototype.scrollIntoView = function () {}; w.scrollTo = () => {}; w.crypto = globalThis.crypto;
  w.MessageChannel = require('worker_threads').MessageChannel;
  /* JSZip s'appuie sur setImmediate : absent de jsdom, sans quoi generateAsync ne rend jamais la main. */
  w.setImmediate = (fn, ...a) => setTimeout(() => fn(...a), 0); w.clearImmediate = (i) => clearTimeout(i);
  const util = require('util'); w.TextEncoder = util.TextEncoder; w.TextDecoder = util.TextDecoder;
  const sw = require('stream/web'); w.ReadableStream = sw.ReadableStream; w.WritableStream = sw.WritableStream; w.TransformStream = sw.TransformStream;
  Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', { get() { return 1280; }, configurable: true });
  Object.defineProperty(w.HTMLElement.prototype, 'clientHeight', { get() { return 760; }, configurable: true });
  w.HTMLElement.prototype.getBoundingClientRect = function () { return { width: 1280, height: 760, top: 0, left: 0, right: 1280, bottom: 760, x: 0, y: 0 }; };
  Object.defineProperty(w.navigator, 'language', { get: () => 'fr-FR' });
  /* Le stockage est vide : chaque parcours part d'une application neuve. */
  w.fetch = async () => ({ ok: true, status: 200, json: async () => ({ seeded: true, template: null, settings: null, updatedAt: Date.now(), people: [], moments: [], links: [], history: [] }) });
  w.console.error = (...a) => errs.push(a.map(String).join(' ').slice(0, 220));
  try { w.eval(fs.readFileSync(BUNDLE, 'utf8')); } catch (e) { errs.push('EVAL ' + e.message); }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const qa = (s) => [...w.document.querySelectorAll(s)];
  const txt = () => (w.document.body.textContent || '').replace(/\s+/g, ' ');
  const click = (el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const results = [];
  const check = (name, ok) => { results.push([name, !!ok]); console.log(`${ok ? '✓' : '✗'} ${name}`); };
  const done = (code = 0) => { const bad = results.filter((r) => !r[1]); console.log(`\n${results.length - bad.length}/${results.length} vérifications passent`); console.log('erreurs console :', errs.length ? errs.slice(0, 3) : 'aucune'); process.exit(bad.length ? 1 : code); };
  return { w, errs, wait, qa, txt, click, results, check, done, opts };
}
/** Un mariage minimal, daté et complet : ce que l'application attend pour exister en mode Mariage. */
function wedding(w, daysFromNow = 5) {
  const d = new Date(Date.now() + daysFromNow * 864e5);
  w.__store.setState({ settings: { ...w.__store.getState().settings, universe: 'wedding', wedding: { names: ['Camille', 'Gabriel'], date: d.getTime(), budget: 1, guestsTarget: 1, rings: [], venues: [], equipment: [], scenarios: [], groups: [], filter: {} } } });
  const q = new Date(d); q.setHours(15, 0, 0, 0);
  return q.getTime();
}
module.exports = { boot, wedding, BUNDLE };
