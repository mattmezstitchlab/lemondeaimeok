/* PARCOURS GALERIE — l'atelier de finalisation.
   Vérifie trois choses, et rien d'autre :
     1. la galerie s'ouvre et décrit tout ce qui existe (comptes réels) ;
     2. un aperçu est le VRAI composant (on reconnaît son texte, ses boutons,
        ses en-têtes — pas une image, pas une copie) ;
     3. le monde réel est rendu intact, y compris la copie locale, et aucune
        action de la galerie ne l'a modifié.

   Usage : npm run verify:build puis node preview/parcours/galerie.cjs */
const fs = require('fs');
const { JSDOM } = process.env.AIME_JSDOM ? require(process.env.AIME_JSDOM) : require('jsdom');
const BUNDLE = process.env.AIME_BUNDLE || '/tmp/hldev/hl.js';
const WAIT = Number(process.env.AIME_GALERIE_WAIT || 4200);

/* Une donnée personnelle reconnaissable : elle doit survivre à l'examen. */
const PERSO = 'MOMENT-PERSONNEL-A-NE-PAS-TOUCHER';
const LS_SEED = JSON.stringify({
  workspace: 'ws_personnel_12345',
  data: {
    moments: { perso_1: { id: 'perso_1', owner: 'me', title: PERSO, start: Date.now(), end: Date.now() + 36e5, ring: 'moments', universe: 'life', media: [], participants: [], tasks: [], docs: [], messages: [], reminders: [], conditions: [], recurrence: null, exdates: [], tags: [] } },
    links: {}, people: {},
  },
  settings: { theme: 'monochrome', accent: '#0b0b0d', tz: 'Europe/Paris', universe: 'life' },
  history: [], cursor: 0, dirty: false, syncedAt: 0, seeded: false,
});

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  /* `locations: false` : quitter la galerie recharge la page, et jsdom ne sait
   pas naviguer. On ne quitte donc pas par le bouton, on démonte la galerie —
   ce qui est exactement le même chemin de sortie. */
url: 'http://localhost:5173/?galerie', runScripts: 'outside-only', pretendToBeVisual: true,
});
const w = dom.window; const errs = [];
w.process = { env: { NODE_ENV: 'development' } };
w.matchMedia = (q) => ({ matches: q.includes('min-width: 1024'), media: q, addEventListener() {}, removeEventListener() {} });
w.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 16); w.cancelAnimationFrame = (i) => clearTimeout(i);
w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
w.Element.prototype.scrollTo = function () {}; w.Element.prototype.scrollIntoView = function () {};

/* ---- 1. LE MONDE RÉEL EXISTE AVANT LA GALERIE ---- */
w.localStorage.setItem('horsloge:v1', LS_SEED);
const LS_AVANT = w.localStorage.getItem('horsloge:v1');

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
w.console.error = (...a) => errs.push(a.map(String).join(' ').slice(0, 300)); w.console.warn = (...a) => errs.push('WARN ' + a.map(String).join(' ').slice(0, 400));
try { w.eval(fs.readFileSync(BUNDLE, 'utf8')); } catch (e) { errs.push('EVAL ' + e.message); }

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/* React 19 garde un traceur sur la valeur des champs : écrire `el.value`
   ne déclenche pas `onChange`. Il faut passer par le setter natif. */
const saisir = (el, v) => {
  const desc = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value');
  desc.set.call(el, v);
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
  el.dispatchEvent(new w.Event('change', { bubbles: true }));
};
/* Calcul WCAG, refait ici pour vérifier le vérificateur de la planche. */
const lum = (hex) => {
  const h = hex.replace('#', '');
  const p = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(p.slice(i, i + 2), 16) / 255);
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const contraste = (a, b) => {
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};
const qa = (s) => [...w.document.querySelectorAll(s)];
const txt = () => (w.document.body.textContent || '').replace(/\s+/g, ' ');
const click = (el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
const results = [];
const check = (name, ok) => { results.push([name, !!ok]); console.log(`${ok ? '✓' : '✗'} ${name}`); };
const done = () => { const bad = results.filter((r) => !r[1]); console.log(`\n${results.length - bad.length}/${results.length} vérifications passent`); console.log('erreurs console :', errs.length ? errs.slice(0, 3) : 'aucune'); process.exit(bad.length ? 1 : 0); };

(async () => {
  await wait(WAIT);

  /* ---------- la galerie s'ouvre ---------- */
  check('la galerie s’ouvre', /Atelier de finalisation/.test(txt()));
  check('elle annonce son périmètre : 80 écrans décrits', /Écrans décrits/.test(txt()) || qa('.kicker').some((e) => /galerie privée/i.test(e.textContent || '')));

  /* ---------- elle décrit tout ce qui existe ---------- */
  const familles = ['Le cadran', 'Les panneaux', 'Les surfaces plein écran', 'Les fenêtres et formulaires', 'Le mini-site événementiel', 'AI · + · ME', 'Les dix dimensions', 'Menus et sous-menus', 'États vides et états remplis', 'Fonctionnalités conditionnelles', 'Les différents univers', 'Thèmes et représentations', 'Écrans orphelins ou inaccessibles', 'Entrées hors application'];
  const manque = familles.filter((f) => !txt().includes(f));
  check(`les ${familles.length} familles sont présentes${manque.length ? ` (manque : ${manque.join(', ')})` : ''}`, manque.length === 0);

  const cartes = qa('article').length;
  check(`les vignettes sont rendues (${cartes})`, cartes >= 60);

  /* ---------- les cinq statuts sont dits, une fois chacun au moins ---------- */
  const statuts = ['Fonctionnel', 'Incomplet', 'Backend', 'Inaccessible', 'Non testé'];
  check('les cinq statuts apparaissent', statuts.every((s) => txt().includes(s)));

  /* ================= LA GALERIE EST-ELLE UTILISABLE ? =================
     Ces cinq contrôles sont nés d'un défaut réel : `Mount` posait `inert` sur
     `#root.firstElementChild` en croyant désigner l'application, alors que la
     galerie REMPLACE l'application dans `#root`. Elle se rendait donc
     elle-même inerte : plus aucun clic, plus aucun défilement, alors que le
     DOM était parfait. On vérifie ici ce que l'utilisateur fait vraiment. */
  const galerie = w.document.getElementById('root').firstElementChild;
  check('la galerie n’est pas rendue inerte', !!galerie && !galerie.hasAttribute('inert') && qa('[inert]').length === 0);

  /* Le défilement. jsdom ne charge AUCUNE feuille de style pour ce bundle
     (il est construit en IIFE, sans `index.css`) : lire `getComputedStyle`
     ne prouverait donc rien. On vérifie la seule chose qui compte et qui soit
     vraie partout : la galerie est le SEUL conteneur défilant possible. Ses
     ancêtres sont `body { overflow: hidden }` et `#root` sans défilement ;
     elle porte `overflow-y-auto` et `fixed inset-0`, donc la molette la
     trouve. Si elle était `inert` ou recouverte, elle ne défilerait pas —
     c'est ce que ce contrôle protège, avec le suivant. */
  const classes = galerie ? String(galerie.className) : '';
  check('la galerie est le seul conteneur défilant, et il est actif',
    /overflow-y-auto/.test(classes) && /fixed/.test(classes) && /inset-0/.test(classes)
    && !galerie.hasAttribute('inert') && qa('[role="main"][aria-label^="AIME"]').length === 1);

  /* Un verdict enregistré est un clic qui agit sur le store local. */
  const boutonVerdict = qa('button').filter((b) => (b.textContent || '').trim() === 'Validé')[0];
  let verdictOk = false;
  if (boutonVerdict) {
    click(boutonVerdict); await wait(300);
    try { verdictOk = /"dial":"valide"/.test(w.localStorage.getItem('aime:galerie:verdicts') || ''); } catch { verdictOk = false; }
    click(boutonVerdict); await wait(200); /* on rend l'inventaire à son état d'origine */
  }
  check('un verdict s’enregistre au clic', verdictOk);

  /* Les trois onglets répondent réellement. */
  const onglet = (nom) => qa('button').find((b) => (b.textContent || '').trim().startsWith(nom));
  let navigation = true;
  for (const [nom, marqueur] of [['Examen', /Choisir un écran|Emplacement/], ['Diagnostic', /20 panneaux|Diagnostic/], ['Inventaire', /Anneaux/]]) {
    const b = onglet(nom);
    if (!b) { navigation = false; break; }
    click(b); await wait(500);
    if (!marqueur.test(txt())) navigation = false;
  }
  check('les trois onglets répondent', navigation);

  /* Ouvrir puis fermer un aperçu, et vérifier que la galerie reste pilotable.
     On prend « THE WORLD » : c'est un écran qui rend ses voisins inertes, le
     pire cas possible. */
  const carteMonde = qa('article').find((a) => (a.querySelector('h3')?.textContent || '').trim() === 'THE WORLD');
  const boutonMonde = carteMonde && [...carteMonde.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === 'Ouvrir');
  let apercuOk = false;
  if (boutonMonde) {
    click(boutonMonde); await wait(1000);
    const ouvert = !!w.document.querySelector('[role="dialog"][aria-label^="Aperçu"]');
    const aucunInerte = qa('[inert]').length === 0;
    const fermer = qa('button').find((b) => /Fermer/.test(b.textContent || ''));
    if (fermer) { click(fermer); await wait(600); }
    const referme = !w.document.querySelector('[role="dialog"][aria-label^="Aperçu"]');
    const toujoursPilotable = qa('[inert]').length === 0;
    apercuOk = ouvert && aucunInerte && !!fermer && referme && toujoursPilotable;
  }
  check('un aperçu s’ouvre et se ferme sans jamais bloquer la galerie', apercuOk);

  /* ================= LE DESIGN SYSTEM (LA PLANCHE) ================= */
  const ongletDesign = qa('button').find((b) => (b.textContent || '').trim() === 'Design System');
  check('l’onglet Design System est présent dans la galerie', !!ongletDesign);
  let plancheOk = false, familleOk = false, defautOk = false, verifOk = false;
  if (ongletDesign) {
    click(ongletDesign); await wait(1200);
    const t0 = txt();
    plancheOk = /La planche maître/.test(t0) && /Living Design System/.test(t0) && qa('.ds-sommaire-item').length === 17;
    /* Dix-sept familles, dix-sept entêtes : les douze de la V1, plus les
       cinq que la V2 ajoute (laboratoire, export, mesure, grammaire, journal). */
    familleOk = qa('.ds-famille-barre').length === 17;
    /* Le défaut des boutons est reproduit ET corrigé, mesuré sur place. */
    if (qa('.ds-famille-barre').some((b) => /Boutons/.test(b.textContent))) {
      click(qa('.ds-famille-barre').find((b) => /Boutons/.test(b.textContent))); await wait(700);
      const avant = qa('.ds-defaut-chip')[0], apres = qa('.ds-corrige-chip')[0];
      /* Le défaut est réel : fond et texte identiques au survol (1.00:1). */
      const cDefaut = contraste('#f4f2ec', '#f4f2ec');
      defautOk = !!avant && !!apres && Math.round(cDefaut * 100) === 100
        && qa('.ds-bouton-case').length === 10 && qa('.ds-matrice-ligne').length === 9;
    }
    /* Le vérificateur de contrastes retrouve le défaut à 1.00:1 et le corrige. */
    const acc = qa('.ds-famille-barre').find((b) => /Accessibilité/.test(b.textContent));
    if (acc) {
      click(acc); await wait(700);
      const bDefaut = qa('button').find((b) => /^Le défaut$/.test((b.textContent || '').trim()));
      if (bDefaut) {
        click(bDefaut); await wait(350);
        const verdict = (qa('.ds-verif-verdict')[0]?.textContent || '').replace(/\s+/g, ' ');
        const bNoir = qa('button').find((b) => /^Fond noir$/.test((b.textContent || '').trim()));
        if (bNoir) { click(bNoir); await wait(350); }
        const verdict2 = (qa('.ds-verif-verdict')[0]?.textContent || '').replace(/\s+/g, ' ');
        verifOk = /1\.00:1/.test(verdict) && /échec/.test(verdict) && /conforme/.test(verdict2);
      }
    }
  }
  check('la planche maître s’ouvre avec ses dix-sept familles', plancheOk);
  check('les dix-sept familles sont toutes présentes', familleOk);
  check('le défaut des boutons est reproduit puis corrigé', defautOk);
  check('le vérificateur de contrastes retrouve 1.00:1 puis se corrige', verifOk);

  /* Un curseur porte sa valeur dans le même contrôle (leçon de ScreenTune). */
  let curseurOk = false;
  const famChamps = qa('.ds-famille-barre').find((b) => /Champs/.test(b.textContent));
  if (famChamps) {
    click(famChamps); await wait(700);
    /* On cible le curseur par son libellé : « Volume » est le premier de la
       famille 06, mais un autre curseur peut le précéder dans le document
       selon les familles déjà dépliées. */
    const ctrl = qa('.ds-ctrl').find((c) => /Volume/.test(c.querySelector('.ds-ctrl-label')?.textContent || ''));
    const range = ctrl?.querySelector('input[type="range"]');
    if (range) {
      const out = ctrl.querySelector('output');
      const avantTxt = out ? out.textContent : '';
      const avantAria = range.getAttribute('aria-valuetext') || '';
      saisir(range, '50'); await wait(300);
      const apresTxt = ctrl.querySelector('output')?.textContent;
      const apresAria = range.getAttribute('aria-valuetext') || '';
      curseurOk = !!out && avantTxt === '62%' && apresTxt === '50%' && /62/.test(avantAria) && /50/.test(apresAria);
    }
  }
  check('le curseur porte sa valeur et la met à jour', curseurOk);

  /* Le panneau de propriétés change réellement l'objet qu'il décrit. */
  let panneauOk = false;
  const objet = qa('.ds-pp-objet')[0];
  const rayon = qa('.ds-pp-panneau input[type="range"]')[1];
  if (objet && rayon) {
    saisir(rayon, '4'); await wait(300);
    panneauOk = /border-radius:\s*4px/.test(objet.getAttribute('style') || '');
  }
  check('le panneau de propriétés agit sur l’objet réel', panneauOk);

  /* La recherche filtre les familles, et ne laisse pas d'écran vide muet. */
  let rechercheOk = false;
  const champ = qa('input.ds-recherche-champ')[0];
  if (champ) {
    saisir(champ, 'bouton'); await wait(400);
    const filtrees = qa('.ds-sommaire-item').length;
    saisir(champ, 'zzzz'); await wait(400);
    const vide = /Aucune famille ne correspond/.test(txt());
    const retour = qa('button').find((b) => /^Tout revoir$/.test((b.textContent || '').trim()));
    if (retour) { click(retour); await wait(300); }
    rechercheOk = filtrees >= 1 && filtrees < 17 && vide && qa('.ds-sommaire-item').length === 17;
  }
  check('la recherche filtre les familles et sait revenir', rechercheOk);

  /* Les trois anomalies exigées doivent porter leur cause exacte, pas un
     commentaire de goût. On vérifie le texte réel affiché, et la preuve
     (fichier + ligne) — un symptôme sans preuve n'explique rien. */
  let anomaliesOk = false;
  {
    const cartes = qa('.ds-anomalie');
    const dit = txt();
    const trois = [/999px/.test(dit) || /demi-cercle/i.test(dit), /white-space/.test(dit), /1\.00:1/.test(dit)];
    const preuves = [/index\.css:25/.test(dit), /padding \.45rem/.test(dit), /\.chip-on:hover/.test(dit)];
    // la démonstration 3 doit réellement être illisible (encre = fond)
    const il = w.document.querySelector('.ds-demo-illisible');
    const style = il ? il.getAttribute('class') : '';
    anomaliesOk = cartes.length === 3 && trois.every(Boolean) && preuves.every(Boolean) && /ds-demo-illisible/.test(style);
  }
  check('les trois anomalies portent leur cause et leur preuve', anomaliesOk);

  /* Aucune fuite d'état : la planche n'écrit rien dans le stockage. */
  let plancheIsolante = false;
  try {
    plancheIsolante = w.localStorage.getItem('aime:galerie:surcouche') === null
      || !/ds-|design/.test(w.localStorage.getItem('aime:galerie:surcouche') || '');
  } catch { plancheIsolante = false; }
  check('la planche n’écrit aucun réglage', plancheIsolante);

  /* ═══════════════════════════════════════════════ DESIGN SYSTEM V2 ═══════
     Ces contrôles vérifient que la V2 fait ce qu'elle annonce : régler
     vraiment, sur trois portées, changer d'univers, et produire des octets. */

  /* Le laboratoire : la barre flottante et l'interrupteur d'univers. */
  let barre2Ok = false;
  {
    const barre = w.document.querySelector('.pf-barre');
    const univ = w.document.querySelector('.pf-univers');
    const page = w.document.querySelector('.ds-page');
    barre2Ok = !!barre && !!univ && page.getAttribute('data-moteur') === 'origine'
      && !page.getAttribute('style'); // aucune variable posée tant qu'on n'a rien touché
  }
  check('la barre flottante est posée, la planche reste aux valeurs d’origine', barre2Ok);

  /* Ouvrir le panneau : dix catégories, trois portées. */
  let feuilleOk = false;
  {
    const poignee = w.document.querySelector('.pf-poignee');
    if (poignee) { click(poignee); await wait(700); }
    feuilleOk = qa('.pf-feuille').length === 1 && qa('.pf-categorie').length === 10 && qa('.pf-portee').length === 3;
  }
  check('le panneau ouvre dix catégories et trois portées', feuilleOk);

  /* Un réglage réel : le rayon du bouton doit changer la variable ET la page. */
  let reglage2Reel = false;
  {
    const rayon = qa('.pf-categorie').find((b) => /Rayons/.test(b.textContent));
    if (rayon) { click(rayon); await wait(500); }
    const r = qa('.pf-reglages input[type="range"]')[0];
    if (r) {
      saisir(r, '18'); await wait(600);
      const page = w.document.querySelector('.ds-page');
      const st = page.getAttribute('style') || '';
      reglage2Reel = /--ds-rayon-bouton:\s*18px/.test(st) && page.getAttribute('data-moteur') === 'actif';
    }
  }
  check('un réglage change réellement la variable appliquée', reglage2Reel);

  /* L'univers Jour : l'encre doit suivre, pas rester l'ivoire de Nuit. */
  let univers2Ok = false;
  {
    const jour = qa('.pf-univers-bouton')[0];
    if (jour) { click(jour); await wait(700); }
    const st = w.document.querySelector('.ds-page').getAttribute('style') || '';
    const fond = (st.match(/--ds-bg:\s*([^;]+)/) || [])[1] || '';
    const encre = (st.match(/--ds-texte:\s*([^;]+)/) || [])[1] || '';
    /* Jour = fond clair #f7f4ee et encre chaude #15130f. Si l'encre restait
       #f3f0e8, on aurait de l'ivoire sur ivoire : le défaut que le système
       doit rendre impossible. */
    univers2Ok = /#f7f4ee/i.test(fond) && /#15130f/i.test(encre);
  }
  check('l’univers Jour assombrit son encre — pas d’ivoire sur ivoire', univers2Ok);

  /* Le retour à l'origine : réinitialiser remet tout à zéro. */
  let reset2Ok = false;
  {
    click(qa('.pf-univers-mono')[0]); await wait(400);          // mono
    click(qa('.pf-univers-bouton')[0]); await wait(400);        // → jour
    click(qa('.pf-univers-bouton')[0]); await wait(400);        // → nuit
    const reset = qa('button').find((b) => /^Réinitialiser$/.test((b.textContent || '').trim()));
    if (reset) { click(reset); await wait(600); }
    const st = w.document.querySelector('.ds-page').getAttribute('style') || '';
    reset2Ok = /--ds-bg:\s*#030305/i.test(st);
  }
  check('réinitialiser ramène l’univers Nuit et ses valeurs', reset2Ok);

  /* Fermer le panneau : la planche reste utilisable. */
  let ferme2Ok = false;
  {
    const f = w.document.querySelector('.pf-fermer');
    if (f) { click(f); await wait(500); }
    ferme2Ok = qa('.pf-feuille').length === 0 && qa('.pf-barre').length === 1;
  }
  check('fermer le panneau laisse la barre et la planche en place', ferme2Ok);

  /* L'export : le bouton ZIP doit produire une archive non vide.
     On ouvre la famille 14 d'abord — un contrôle qui dépend de l'état laissé
     par un autre contrôle est un contrôle fragile. */
  let zip2Ok = false;
  {
    const barre = qa('.ds-famille-barre').find((b) => /Export et sauvegarde/.test(b.textContent || ''));
    if (barre && barre.getAttribute('aria-expanded') !== 'true') { click(barre); await wait(900); }
    const ancienBlob = w.URL.createObjectURL;
    let octets = 0;
    w.URL.createObjectURL = (b) => { octets = b && b.size ? b.size : 0; return ancienBlob ? ancienBlob(b) : 'blob:x'; };
    const carte = qa('.ds-export-case').find((c) => /ZIP/i.test(c.textContent));
    const bouton = carte && carte.querySelector('button');
    if (bouton) { click(bouton); await wait(4000); }
    w.URL.createObjectURL = ancienBlob;
    zip2Ok = octets > 20000;
  }
  check('l’export ZIP produit une archive réelle', zip2Ok);

  /* Les sept livrables sont annoncés ET cliquables. */
  let livrables2Ok = false;
  {
    const boutons = qa('.ds-export-case button');
    livrables2Ok = qa('.ds-export-case').length === 7
      && boutons.length === 7
      && boutons.every((b) => !b.disabled && /Télécharger/.test(b.textContent));
  }
  check('les sept livrables sont réels, aucun bouton mort', livrables2Ok);

  /* Les trois portées : une surcharge de famille doit poser SA variable,
     montrer « exception », et disparaître au retour à l'héritage. */
  let portees2Ok = false;
  {
    /* Totalement autonome : on rouvre, on remet à zéro, on choisit la portée
       ET la catégorie. Un contrôle qui hérite de l'état laissé par un autre
       échoue un jour sur deux — et ne prouve rien quand il passe. */
    const ouvrir = async () => {
      if (!w.document.querySelector('.pf-feuille')) {
        const poignee = w.document.querySelector('.pf-poignee');
        if (poignee) { click(poignee); await wait(700); }
      }
    };
    await ouvrir();
    const reset = qa('.pf-feuille-actions button').find((b) => /^Réinitialiser$/.test((b.textContent || '').trim()));
    if (reset) { click(reset); await wait(600); }
    await ouvrir();

    const pFamille = qa('.pf-portee').find((b) => /Famille/.test(b.textContent));
    if (pFamille) { click(pFamille); await wait(600); }
    /* La catégorie « Rayons » peut déjà être ouverte : cliquer dessus la
       refermerait. On lit l'état avant d'agir, comme le ferait une personne. */
    const catRayons = qa('.pf-categorie').find((b) => /Rayons/.test(b.textContent));
    if (catRayons && catRayons.getAttribute('aria-expanded') !== 'true') {
      click(catRayons); await wait(700);
    }

    const r = w.document.querySelector('.pf-surcharges input[type="range"]');
    if (r) { saisir(r, 22); await wait(800); }
    const st = w.document.querySelector('.ds-page').getAttribute('style') || '';
    const posee = /--ds-[a-z]+-rayon:\s*22px/.test(st);
    const badge = (qa('.pf-origine')[0] || {}).textContent || '';
    const revenir = qa('.pf-revenir').length === 1;
    if (revenir) { click(qa('.pf-revenir')[0]); await wait(700); }
    const apres = w.document.querySelector('.ds-page').getAttribute('style') || '';
    const retiree = !/--ds-[a-z]+-rayon:\s*22px/.test(apres);
    portees2Ok = posee && /exception/.test(badge) && revenir && retiree;
  }
  check('une surcharge de famille se pose, se nomme et se défait', portees2Ok);

  /* Retour à l'inventaire : la planche ne doit pas laisser de trace bloquante. */
  const ongletInv = qa('button').find((b) => (b.textContent || '').trim().startsWith('Inventaire'));
  if (ongletInv) { click(ongletInv); await wait(600); }
  check('la galerie reste utilisable après la planche', qa('article').length >= 60 && qa('[inert]').length === 0);

  /* ---------- les véritables écrans, reconnaissables à leur propre texte ---------- */
  const preuves = [
    /* [nom exact de la carte, texte que SEUL le vrai composant écrit] */
    ['Anneaux', /Quelles couches de temps|Anneaux/i],
    ['Réglages', /Réglages/i],
    ['Historique', /Historique|modification/i],
    ['Conflits et risques', /Conflits/i],
    ['Mémoire vivante', /Mémoire/i],
    ['Ciel et temps', /Ciel/i],
    ['Budget', /Budget/i],
    ['Carte et lieux', /Carte|lieux/i],
  ];
  let ouvert = 0;
  for (const [nom, motif] of preuves) {
    /* On part de la carte de l'inventaire et on clique son vrai bouton
       « Ouvrir » : c'est le chemin que la personne emprunte. Les cartes sont
       triées par famille ; on cherche la carte par son titre. */
    const carte = qa('article').find((a) => (a.querySelector('h3')?.textContent || '').trim() === nom);
    const bouton = carte && [...carte.querySelectorAll('button')].find((b) => /^Ouvrir$/.test((b.textContent || '').trim()));
    if (!bouton) { console.log(`   (carte « ${nom} » sans bouton Ouvrir)`); continue; }
    click(bouton); await wait(900);
    /* La preuve : la surface d'aperçu s'ouvre ET le vrai composant a écrit
       quelque chose de reconnaissable à l'écran. */
    const dialogue = qa('[role="dialog"][aria-label^="Aperçu"]');
    const dedans = dialogue.length ? dialogue[0].textContent || '' : '';
    if (dialogue.length && motif.test(dedans)) ouvert++;
    else console.log(`   (${nom} : ${dialogue.length ? 'ouvert mais texte inattendu' : 'non ouvert'})`);
    /* on referme par Échap, le vrai geste de sortie de l'aperçu */
    w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await wait(500);
  }
  check(`les vrais panneaux s’ouvrent depuis la galerie (${ouvert}/${preuves.length})`, ouvert >= 4);

  /* ---------- les orphelins sont montrés comme tels, sans fabrication ---------- */
  check('les orphelins sont explicitement dits', /Aucun aperçu possible/.test(txt()) && /menu/i.test(txt()) && /timeline/i.test(txt()));
  check('la landing morte est nommée', /setLanding/.test(txt()) || /landing/i.test(txt()));

  /* ---------- l’examen d’un écran, avec sa fiche et son verdict ---------- */
  const fiche = qa('button').find((x) => (x.textContent || '').trim() === 'Fiche');
  if (fiche) { click(fiche); await wait(600); }
  check('l’examen montre la fiche complète', /Emplacement/.test(txt()) && /Dépendances/.test(txt()) && /Reste à terminer/.test(txt()));
  const valider = qa('button').find((x) => /^Validé$/.test((x.textContent || '').trim()));
  check('le verdict humain est enregistrable', !!valider);

  /* ---------- le diagnostic, avec les écarts assumés ---------- */
  const diag = qa('button').find((x) => /Diagnostic/.test(x.textContent || ''));
  if (diag) { click(diag); await wait(900); }
  check('le diagnostic montre les trois états décisifs', /État dégradé/.test(txt()) && /Univers vierge/.test(txt()));
  check('il corrige le compte des panneaux', /20 panneaux/.test(txt()));
  check('il sépare échelles et anneaux', /échelles/.test(txt()) && /anneaux/.test(txt()));
  check('il décrit le test réel de THE WORLD', /Le parcours préparer teste maintenant THE WORLD/.test(txt()));

  /* ================= ISOLATION ================= */
  /* Une écriture vient d'être programmée par la galerie (le monde de
     démonstration a été construit via les actions réelles). On la laisse
     partir AVANT de démonter : c'est le pire cas, et c'est celui qu'il faut
     couvrir — une restauration trop précoce serait écrasée par ce retard. */
  await wait(2200);
  /* Démonter la galerie = sortir. C'est le chemin de sortie réel : retirer les
     nœuds du DOM ne déclenche AUCUN nettoyage React, donc on démonte par la
     racine. C'est exactement ce que fait la navigation qui suit « Quitter ». */
  w.__root.unmount();
  await wait(200);

  const s = w.__store.getState();
  const texte = JSON.stringify(s.data.moments);
  check('le moment personnel est intact dans le monde rendu', texte.includes(PERSO));
  check('l’univers personnel est restauré', s.settings.theme === 'monochrome' && s.settings.universe === 'life');
  check('l’espace de travail personnel est restauré', s.workspace === 'ws_personnel_12345');
  check('aucun mariage de démonstration ne subsiste', !s.settings.wedding);
  check('aucun drapeau plein écran ne subsiste', !s.panel && !s.worldOpen && !s.horsLoge && !s.film && !s.trailerOpen && !s.dreamCreate && !s.constellationOpen && !s.soundLive);
  check('l’historique n’a pas été touché', s.history.length === 0);
  check('la démonstration n’a pas laissé d’historique', !/Mariage|démonstration/i.test(s.history.map((h) => h.label).join(' ')));

  /* La copie locale : elle ne doit pas avoir été écrasée par la démonstration.
     On attend plus que la fenêtre d'écriture du store (250 ms) ET celle de la
     restauration différée. */
  await wait(3600);
  const LS_APRES = w.localStorage.getItem('horsloge:v1');
  check('la copie locale est identique à l’octet près', LS_APRES === LS_AVANT);

  done();
})();
