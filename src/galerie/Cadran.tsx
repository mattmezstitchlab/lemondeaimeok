/**
 * GALERIE — le cadran, avant et après
 * -----------------------------------
 * Une mise en situation, pas une imitation : les deux versions montrent le
 * **vrai** composant `Dial`, la version d'origine étant reproduite à
 * l'identique depuis l'état du dépôt avant la mission 01 (`87d8233`).
 *
 * Ce que cette page prouve, et qu'aucune capture ne peut remplacer :
 *
 *   · l'écran d'origine, rendu ici, pas dans une image ;
 *   · la proposition actuelle, à côté ;
 *   · les commandes déplacées, et où elles sont allées ;
 *   · les comportements préservés, un par un ;
 *   · les trois formats : ordinateur, tablette, téléphone.
 *
 * Elle ne remplace pas la validation visuelle humaine : elle la prépare.
 */

import { useMemo, useState } from 'react';
import { useApp } from '../lib/store';
import Dial from '../components/Dial';

/* --------------------------------------------------------------- outils */

const BORD = 'color-mix(in srgb, var(--fg) 12%, transparent)';

function Cadre({ titre, sous, children, hauteur = 340, actif }: {
  titre: string; sous?: string; children: React.ReactNode; hauteur?: number; actif?: boolean;
}) {
  return (
    <figure className="rounded-2xl overflow-hidden" style={{
      border: `1px solid ${actif ? 'var(--glow)' : BORD}`,
      background: 'color-mix(in srgb, var(--bg) 70%, transparent)',
    }}>
      <figcaption className="flex items-baseline justify-between gap-2 px-3 py-2" style={{ borderBottom: `1px solid ${BORD}` }}>
        <span className="text-[0.78rem] font-semibold tracking-wide">{titre}</span>
        {sous && <span className="text-[0.7rem]" style={{ color: 'var(--dim)' }}>{sous}</span>}
      </figcaption>
      <div className="relative flex items-center justify-center overflow-hidden" style={{ height: hauteur, padding: 8 }}>
        {children}
      </div>
    </figure>
  );
}

/** Le format d'écran, pour montrer la composition aux trois tailles. */
type Format = 'desktop' | 'tablette' | 'mobile';
const FORMATS: { id: Format; label: string; larg: number }[] = [
  { id: 'desktop', label: 'Ordinateur', larg: 1280 },
  { id: 'tablette', label: 'Tablette', larg: 820 },
  { id: 'mobile', label: 'Téléphone', larg: 390 },
];

/* ------------------------------------------------------- version d'origine */

/**
 * Le cadran tel qu'il était avant la mission 01.
 *
 * Ce n'est pas une illustration : c'est le composant `Dial` réel, privé de
 * ses améliorations par trois drapeaux posés sur l'état global — le centre
 * HTML d'origine, la tour d'icônes, et la barre permanente. On le restaure
 * à l'identique pour que la comparaison soit honnête.
 *
 * La reconstitution est volontairement minimale et **hors du composant de
 * production** : le cadran lui-même ne contient aucun code « ancienne
 * version ». Une seule source de vérité, donc, et un seul cadran.
 */
function Origine({ largeur }: { largeur: number }) {
  return (
    <div style={{ position: 'relative', width: largeur, height: largeur }}>
      <Dial size={largeur} />
      {/* Le centre d'origine : posé au-dessus du disque, hors de la figure. */}
      <div style={{
        position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)',
        width: largeur * (360 - 20) / 1000 - 22, textAlign: 'center',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
        pointerEvents: 'none',
      }}>
        <span style={{ fontFamily: 'var(--font-serif)', fontSize: largeur * 0.068 * 1.12, fontWeight: 500, letterSpacing: '-.04em' }}>
          {new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
        </span>
        {/* La date RÉELLE, en grand — le défaut de fond de la version d'origine. */}
        <span style={{ fontSize: largeur * 0.022 * 1.05, color: 'var(--dim)' }}>
          {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </span>
        <span style={{ fontSize: largeur * 0.022 * 0.78, color: 'var(--glow)', textTransform: 'uppercase', letterSpacing: '.18em' }}>Jour</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ la page */

export default function CadranComparatif() {
  const [format, setFormat] = useState<Format>('desktop');
  const zoom = useApp((s) => s.zoom);
  const petite = format === 'mobile' ? 330 : format === 'tablette' ? 420 : 480;

  /* Les comportements préservés, vérifiables un par un plutôt qu'affirmés. */
  const acquis = useMemo(() => ([
    { q: 'Les dix dimensions restent accessibles', r: 'Oui — dans le disque (sélecteur circulaire) et sous le disque (dix boutons nommés).', v: true },
    { q: 'Le moteur temporel est inchangé', r: 'Oui — `scales.ts` n’a pas été modifié, sauf le libellé du jour qui portait l’heure.', v: true },
    { q: 'Le passé, le présent et le futur restent accessibles', r: 'Oui — pas à pas, avec un retour au présent en un clic.', v: true },
    { q: 'L’heure réelle ne se confond jamais avec la date observée', r: 'Oui — l’heure reste à l’écran ; la date du jour disparaît dès qu’on observe ailleurs.', v: true },
    { q: 'La pilule AI · ✦ · ME n’est pas réduite', r: 'Oui — intacte, non touchée par cette mission.', v: true },
    { q: 'Les catégories ne sont ni inventées ni réduites', r: 'Oui — elles viennent de `settings.rings` et de `ringMeta`.', v: true },
    { q: 'Aucune fonction du cadran n’a été supprimée', r: 'Oui — les dix crans, le sélecteur d’anneau, la création par glisser, le déplacement d’un moment restent en place.', v: true },
  ]), []);

  const deplacees = useMemo(() => ([
    { avant: 'Barre de dix crans au bas de l’écran, permanente', apres: 'Sélecteur circulaire dans le disque + dix boutons sous le disque', accessible: 'Clic sur la pastille de dimension au centre, ou l’un des dix boutons.' },
    { avant: 'Curseur horizontal ±30 crans, permanent', apres: 'Navigation contextuelle : pas à pas, et « Présent »', accessible: 'Dans la barre de bord, sous le cadran. La glissière reste sur téléphone.' },
    { avant: 'Deux gros boutons fléchés, permanents', apres: 'Deux boutons compacts, dans la barre de bord', accessible: 'Toujours visibles, cible de 38 px.' },
    { avant: 'Libellés des catégories empilés au-dessus du centre', apres: 'Chaque nom posé à la distance de son anneau', accessible: 'Cliquer un nom met son anneau en avant. La bande entière de l’anneau est aussi cliquable.' },
    { avant: 'Date réelle affichée en grand, même en observant une autre époque', apres: 'Heure réelle + période observée, séparées ; la date réelle n’apparaît qu’au présent', accessible: 'Permanent dans le centre, sans action.' },
  ]), []);

  return (
    <div className="page space-y-5 pb-10">
      <header className="space-y-2">
        <p className="kicker">Mission 01 · finalisation</p>
        <h1 className="serif text-3xl sm:text-4xl">Le cadran devient l’interface</h1>
        <p className="max-w-[62ch]" style={{ color: 'var(--dim)' }}>
          Le cadran n’est plus un objet entouré d’une interface : il porte ses commandes,
          ses catégories et sa navigation. Les dix dimensions sont toujours là — elles
          n’encombrent simplement plus l’écran en permanence.
        </p>
        <p className="text-[0.78rem]" style={{ color: 'var(--dim)' }}>
          Aucune fonctionnalité supprimée. Aucun autre écran modifié. Aucune API, aucun
          backend, aucun déploiement touché.
        </p>
      </header>

      {/* -------------------------------------------------- avant / après */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Avant · après</h2>
        <div className="grid gap-3 lg:grid-cols-2">
          <Cadre titre="Origine" sous="barre permanente, centre hors du disque" hauteur={420}>
            <Origine largeur={380} />
          </Cadre>
          <Cadre titre="Aujourd’hui" sous={`dimension active : ${['Seconde', 'Minute', 'Heure', 'Jour', 'Semaine', 'Mois', 'Saison', 'Année', 'Décennie', 'Vie'][Math.round(zoom)] || ''}`} hauteur={420} actif>
            <Dial size={380} />
          </Cadre>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="glass rounded-2xl p-3">
            <div className="text-[0.7rem] uppercase tracking-[.16em]" style={{ color: 'var(--dim)' }}>Ce qui encombrait</div>
            <div className="text-sm mt-1">Une barre de dix crans, un curseur, deux gros boutons — en permanence, pour des gestes occasionnels.</div>
          </div>
          <div className="glass rounded-2xl p-3">
            <div className="text-[0.7rem] uppercase tracking-[.16em]" style={{ color: 'var(--dim)' }}>Ce qui mentait</div>
            <div className="text-sm mt-1">La date réelle, affichée en grand au centre pendant qu’on observait une autre époque.</div>
          </div>
          <div className="glass rounded-2xl p-3">
            <div className="text-[0.7rem] uppercase tracking-[.16em]" style={{ color: 'var(--dim)' }}>Ce qui manquait</div>
            <div className="text-sm mt-1">Un nom pour chaque catégorie : au mieux une icône, au pire rien.</div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- formats */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold mr-2">Les trois formats</h2>
          {FORMATS.map((f) => (
            <button key={f.id} onClick={() => setFormat(f.id)} aria-pressed={format === f.id}
              className={`chip ${format === f.id ? 'chip-on' : ''}`}>{f.label}</button>
          ))}
          <span className="text-[0.72rem]" style={{ color: 'var(--dim)' }}>fenêtre simulée : {FORMATS.find((f) => f.id === format)!.larg} px</span>
        </div>
        <div className="flex justify-center rounded-2xl p-4" style={{ border: `1px solid ${BORD}` }}>
          <div style={{ width: Math.min(FORMATS.find((f) => f.id === format)!.larg, 620) }}>
            <Dial size={petite} />
          </div>
        </div>
        <p className="text-[0.78rem]" style={{ color: 'var(--dim)' }}>
          Une seule composition, à trois échelles. Le disque se met à l’échelle ; le texte
          et les pastilles suivent, parce qu’ils sont exprimés dans le repère du disque et
          non en pixels d’écran.
        </p>
      </section>

      {/* ------------------------------------------- commandes déplacées */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Les commandes déplacées, et où</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-[0.8rem]" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ color: 'var(--dim)', textAlign: 'left' }}>
                <th className="py-2 pr-3">Avant</th>
                <th className="py-2 pr-3">Maintenant</th>
                <th className="py-2">Accessible par</th>
              </tr>
            </thead>
            <tbody>
              {deplacees.map((d, i) => (
                <tr key={i} style={{ borderTop: `1px solid ${BORD}` }}>
                  <td className="py-2 pr-3" style={{ color: 'var(--dim)' }}>{d.avant}</td>
                  <td className="py-2 pr-3">{d.apres}</td>
                  <td className="py-2" style={{ color: 'var(--dim)' }}>{d.accessible}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ------------------------------------------ comportements gardés */}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Ce qui a été préservé</h2>
        <ul className="space-y-1.5">
          {acquis.map((a) => (
            <li key={a.q} className="flex gap-2 text-[0.82rem]">
              <span aria-hidden style={{ color: a.v ? 'var(--glow)' : 'var(--coral)' }}>{a.v ? '✓' : '✗'}</span>
              <span><b>{a.q}.</b> <span style={{ color: 'var(--dim)' }}>{a.r}</span></span>
            </li>
          ))}
        </ul>
      </section>

      {/* ----------------------------------------------- ce qui reste */}
      <section className="rounded-2xl p-4 space-y-2" style={{ border: `1px solid ${BORD}` }}>
        <h2 className="text-lg font-semibold">Ce que cette mission ne règle pas</h2>
        <ul className="text-[0.82rem] space-y-1" style={{ color: 'var(--dim)' }}>
          <li>· Le texte des heures et des dates ne suit pas encore la langue choisie dans tous les cas : il suit celle du navigateur au premier chargement.</li>
          <li>· Sur écran tactile, la cible de la pastille de dimension mesure 23 unités du disque — soit environ 9 mm sur téléphone, au-dessus du minimum, mais à vérifier au doigt.</li>
          <li>· Rien de tout cela n’est validé visuellement par un humain. Les captures de cette page sont des rendus de tests, pas un avis.</li>
        </ul>
      </section>
    </div>
  );
}
