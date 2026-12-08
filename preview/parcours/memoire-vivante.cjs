/* PARCOURS 1 — la mémoire vivante : des personnes, des liens, des générations.
   Ce que l'on vérifie : une personne peut exister, se relier, se situer dans une
   génération, et la constellation relit ces déclarations sans en inventer aucune. */
const { boot } = require('./_harnais.cjs');
const { w, wait, qa, txt, click, check, done } = boot();
(async () => {
  await wait(2400);
  w.__store.setState({ settings: { ...w.__store.getState().settings, universe: 'wedding' } });
  const A = w.__store.getState();
  A.upsertPerson({ id: 'g1', name: 'Hélène Martin', kind: 'family', universe: 'wedding', gen: -1, born: 1962 });
  A.upsertPerson({ id: 'g2', name: 'Camille Roy', kind: 'couple', universe: 'wedding', gen: 0, born: 1992 });
  A.upsertPerson({ id: 'g3', name: 'Gabriel Roy', kind: 'couple', universe: 'wedding', gen: 0, born: 1990 });
  A.upsertPerson({ id: 'g4', name: 'Léa Roy', kind: 'family', universe: 'wedding', gen: 1, born: 2024 });
  await wait(400);

  A.addRel('g1', 'g2', 'Parent', { mirror: 'Enfant' });
  A.addRel('g2', 'g4', 'Parent', { mirror: 'Enfant' });
  A.addRel('g1', 'g3', 'Parent', { mirror: 'Enfant', private: true });
  await wait(500);

  const people = w.__store.getState().data.people;
  /* Hélène est la PARENT de Camille ; Camille voit Hélène comme son ENFANT… non :
     Camille voit Hélène comme PARENT, et Hélène voit Camille comme ENFANT. La
     réciproque n'est pas une copie : c'est le même lien lu de l'autre côté. */
  check('un lien déclaré existe des deux côtés', people.g1.rel.some((r) => r.label === 'Parent' && r.to === 'g2') && people.g2.rel.some((r) => r.label === 'Enfant' && r.to === 'g1'));
  check('la réciproque est le même lien lu de l’autre côté', people.g1.rel.find((r) => r.to === 'g2').label === 'Parent' && people.g2.rel.find((r) => r.to === 'g1').label === 'Enfant');
  check('le lien privé est marqué', people.g1.rel.find((r) => r.to === 'g3' && r.private));
  check('aucun lien inventé', people.g4.rel.every((r) => ['Parent', 'Enfant'].includes(r.label)));

  // la fiche permet de régler la génération : le bouton « Générations » en dépend
  w.__store.getState().openProfile('g1'); await wait(800);
  check('la fiche propose la génération', /Génération/.test(txt()));
  check('la fiche propose l’année de naissance', /Année de naissance/.test(txt()));
  w.__store.getState().setPanel(null); await wait(500);

  // la constellation relit sans réordonner
  w.__store.getState().setConstellation(true); await wait(1000);
  check('la constellation s’ouvre', /Constellation de vie/.test(txt()));
  check('les quatre personnes y sont', ['Hélène', 'Camille', 'Gabriel', 'Léa'].every((n) => new RegExp(n).test(txt())));
  /* Un lien = un trait. Compter les traits est plus sûr que compter un libellé. */
  const traits = () => qa('svg line').filter((l) => !l.getAttribute('stroke-dasharray') || l.getAttribute('stroke-dasharray') === '2 6').length;
  const dashed = () => qa('svg line').filter((l) => l.getAttribute('stroke-dasharray') === '4 5').length;
  check('les liens privés sont masqués par défaut', dashed() === 0);
  check('les liens déclarés sont dessinés', qa('svg line').length >= 4);
  const gen = qa('button').find((b) => /Générations/.test(b.textContent || ''));
  click(gen); await wait(700);
  const rangs = (txt().match(/(MA GÉNÉRATION|1 AVANT|1 APRÈS) · \d/g) || []).join(' | ');
  check(`les rangs réels s’affichent (${rangs})`, /1 AVANT · 1/.test(txt()) && /MA GÉNÉRATION · 2/.test(txt()) && /1 APRÈS · 1/.test(txt()));
  check('l’étendue des vies est lue, pas choisie', /\d{4} — \d{4}/.test(txt()));

  const priv = qa('button').find((b) => /Liens privés/.test(b.textContent || ''));
  click(priv); await wait(600);
  check('les liens privés s’affichent sur demande', dashed() === 2);

  click(qa('button').find((b) => b.getAttribute('aria-label') === 'Retour')); await wait(600);
  check('la constellation se ferme', !/Constellation de vie/.test(txt()));
  done();
})();
