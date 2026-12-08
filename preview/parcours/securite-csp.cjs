/* Simule une CSP sans 'unsafe-eval' : tout `new Function` jette, comme le ferait
   le navigateur. Si l'export d'archive réussit quand même, le risque est latent. */
/* PARCOURS 4 — la CSP de production ne casse rien.
   Le bundle contient un `new Function` (polyfill setImmediate de JSZip). On
   simule une CSP sans 'unsafe-eval' et on vérifie que l'export d'archive
   fonctionne encore : preuve que le risque reste latent. */
const { boot, wedding } = require('./_harnais.cjs');
const { w, wait, qa, txt, click, check, done } = boot();
let saved = null;
w.URL.createObjectURL = (b) => { saved = b; return 'blob:x'; }; w.URL.revokeObjectURL = () => {};
const RealFunction = w.Function;
(async () => {
  await wait(2400);
  wedding(w, 6);
  try { w.__store.getState().ensureForever(); } catch {}
  w.__store.getState().openForever('memories'); await wait(900);
  click(qa('button').find((b) => b.textContent.trim() === 'Conserver')); await wait(700);
  // À partir d'ici, plus aucune évaluation dynamique n'est autorisée.
  let blocked = 0;
  w.Function = function (...a) { blocked++; throw new w.EvalError('CSP: unsafe-eval interdit'); };
  w.eval = () => { blocked++; throw new w.EvalError('CSP: eval interdit'); };
  click(qa('button').find((b) => /Construire le dossier/.test(b.textContent || '')));
  for (let i = 0; i < 40 && !saved; i++) await wait(300);
  w.Function = RealFunction;
  check('l’export d’archive survit sans unsafe-eval', !!saved && saved.size > 1000);
  check('aucune évaluation dynamique n’a été tentée', blocked === 0);
  if (blocked) console.log('   tentatives bloquées :', blocked);
  done();
})();
