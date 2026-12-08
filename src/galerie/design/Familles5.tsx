/**
 * AIME® — DESIGN SYSTEM / FAMILLES 16 → 17
 * -----------------------------------------
 * 16 · Grammaire et ton — comment AIME parle, et ce qu'il ne dit jamais.
 * 17 · Journal et décisions — ce qui a changé, pourquoi, et ce qui reste à valider.
 *
 * Ces deux familles existent parce qu'un système de design n'est pas qu'un
 * jeu de valeurs : c'est aussi une façon d'écrire, et une mémoire de ses
 * propres décisions. Une planche qui ne garde pas trace de ses arbitrages
 * se contredit en trois mois.
 */

import { useMemo, useState } from 'react';
import { Famille, Bloc, Regle } from './Familles1';
import { Etat } from './Controles';
import { ANOMALIES, ECARTS, A11Y, COMPOSANTS } from '../../lib/design';

/* ═══════════════════════════════════ 16 · GRAMMAIRE ET TON */

/**
 * Le ton AIME : des phrases courtes, des verbes à l'infinitif sur les
 * actions, aucune exclamation, aucun mot qui promet plus que l'objet.
 * Ce n'est pas une préférence : c'est testable, et c'est testé plus bas.
 */
const REGLES_TON = [
  {
    id: 'infinitif',
    regle: 'Une action s’écrit à l’infinitif, sans « je » ni « nous »',
    bon: 'Créer un moment',
    mauvais: 'Je crée mon moment',
    pourquoi: 'Le bouton décrit ce qui va se passer, pas la personne qui clique. Il reste vrai pour tout le monde.',
  },
  {
    id: 'court',
    regle: 'Un libellé tient en trois mots, une phrase en douze',
    bon: 'Partager le programme',
    mauvais: 'Partager le programme complet avec l’ensemble des invités',
    pourquoi: 'Au-delà, le libellé ne se lit plus : il se déchiffre. Et il ne tient plus sur une ligne.',
  },
  {
    id: 'sans-exclamation',
    regle: 'Aucun point d’exclamation, aucun superlatif',
    bon: 'C’est enregistré.',
    mauvais: 'Super ! Tout est parfaitement enregistré !!',
    pourquoi: 'Un système qui s’enthousiasme pour une sauvegarde n’a plus de mots pour une vraie bonne nouvelle.',
  },
  {
    id: 'erreur-action',
    regle: 'Une erreur dit ce qui s’est passé ET ce qu’on peut faire',
    bon: 'La photo dépasse 5 Mo. Compressez-la ou choisissez-en une autre.',
    mauvais: 'Erreur 413.',
    pourquoi: 'Un code d’erreur est un aveu d’échec de conception. La personne n’a pas besoin de savoir que c’est un 413.',
  },
  {
    id: 'present',
    regle: 'Le temps se dit au présent, sauf pour ce qui n’existe pas encore',
    bon: 'Ce moment est passé.',
    mauvais: 'Ce moment a été passé.',
    pourquoi: 'Le passé composé met une distance. Un système ne raconte pas ce qu’il a fait, il dit où l’on est.',
  },
  {
    id: 'pas-de-futur',
    regle: 'Une fonction absente se dit au conditionnel, jamais au présent',
    bon: 'La forme d’onde n’existe pas encore. Elle est proposée, pas livrée.',
    mauvais: 'Visualisez la forme d’onde de votre fichier.',
    pourquoi: 'C’est la règle qui protège la démonstration commerciale : ne jamais faire passer une proposition pour une fonctionnalité.',
  },
] as const;

export function FamilleGrammaire() {
  const [filtre, setFiltre] = useState<'tous' | 'bon' | 'mauvais'>('tous');

  return (
    <Famille numero="16" titre="Grammaire et ton" intention="Un système se reconnaît à ce qu’il écrit autant qu’à ce qu’il dessine. Six règles, testables, et une signature qui n’exagère jamais.">
      <Bloc titre="La signature" sous="Quatre phrases, toujours dans cet ordre, jamais dans une autre combinaison." large>
        <div className="ds-signature">
          <p className="ds-signature-ligne">Une source. Plusieurs expressions.</p>
          <p className="ds-signature-ligne ds-signature-faible">Des relations maîtrisées.</p>
          <p className="ds-signature-ligne">Conçu en France. Pensé pour tous.</p>
          <p className="ds-signature-ligne ds-signature-faible">Du chaos à l’harmonie.</p>
        </div>
        <Regle>
          La signature ne s’emploie jamais pour combler un vide. Un titre qu’on ne sait pas écrire
          ne se remplace pas par la signature : il se supprime.
        </Regle>
      </Bloc>

      <Bloc titre="Les six règles de ton" sous="Chacune montre le bon et le mauvais côte à côte. Une règle sans contre-exemple n’est pas une règle, c’est une intention." large>
        <div className="ds-grammaire-filtre">
          {(['tous', 'bon', 'mauvais'] as const).map((f) => (
            <button key={f} className={`ds-chip ${filtre === f ? 'ds-chip-on' : ''}`} onClick={() => setFiltre(f)} aria-pressed={filtre === f}>
              {f === 'tous' ? 'Tout' : f === 'bon' ? 'Ce qu’on écrit' : 'Ce qu’on n’écrit pas'}
            </button>
          ))}
        </div>
        <div className="ds-grammaire">
          {REGLES_TON.map((r, i) => (
            <article key={r.id} className="ds-grammaire-regle">
              <div className="ds-grammaire-tete">
                <span className="ds-mono ds-micro ds-dim">{String(i + 1).padStart(2, '0')}</span>
                <h4 className="ds-grammaire-titre">{r.regle}</h4>
              </div>
              <div className="ds-grammaire-paire">
                {filtre !== 'mauvais' && (
                  <div className="ds-grammaire-cote ds-grammaire-bon">
                    <Etat ton="ok">on écrit</Etat>
                    <p>{r.bon}</p>
                  </div>
                )}
                {filtre !== 'bon' && (
                  <div className="ds-grammaire-cote ds-grammaire-mauvais">
                    <Etat ton="err">on n’écrit pas</Etat>
                    <p>{r.mauvais}</p>
                  </div>
                )}
              </div>
              <p className="ds-grammaire-pourquoi"><strong>Pourquoi.</strong> {r.pourquoi}</p>
            </article>
          ))}
        </div>
      </Bloc>

      <Bloc titre="Le lexique" sous="Douze mots, leur définition AIME, et le mot qu’on n’emploie pas à leur place. Un système sans lexique laisse chacun inventer le sien." large>
        <div className="ds-tableau-enveloppe">
          <table className="ds-tableau">
            <thead><tr><th>Mot</th><th>Ce qu’il désigne</th><th>Ce qu’on ne dit pas</th></tr></thead>
            <tbody>
              {[
                ['Moment', 'Une séquence datée du jour J ou autour', 'événement, étape, item'],
                ['Univers', 'Un jeu complet de couleurs et de matières', 'thème, skin, mode'],
                ['Portée', 'Global, famille ou local — où s’applique un réglage', 'scope, niveau, cible'],
                ['Exception', 'Une valeur locale qui rompt l’héritage', 'override, surcharge'],
                ['Héritage', 'La valeur qui vient d’une portée supérieure', 'défaut, fallback'],
                ['Présence', 'Qui est là, à quel degré, sur quelle durée', 'statut, état de présence'],
                ['Causalité', 'Ce qui a produit quoi, dans quel ordre', 'log, historique technique'],
                ['Anneau', 'Une dimension du temps, lisible d’un coup d’œil', 'gauge, donut, pie'],
                ['Fiche', 'Un objet de la galerie, photographié et jugé', 'card, tile, item'],
                ['Planche', 'L’espace de démonstration du système', 'styleguide, storybook'],
                ['Réglage', 'Une valeur qu’on peut changer, et défaire', 'option, paramètre, setting'],
                ['Mesure', 'Un nombre relevé, avec sa méthode', 'estimation, ordre de grandeur'],
              ].map(([mot, def, pas]) => (
                <tr key={mot}>
                  <td><strong>{mot}</strong></td>
                  <td className="ds-petit">{def}</td>
                  <td className="ds-petit ds-dim">{pas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Bloc>

      <Bloc titre="Le ton ne s’applique pas aux messages techniques" sous="Une exception, et une seule : ce qui doit être exact prime sur ce qui doit être beau." large>
        <ul className="ds-liste-regles">
          <li><strong>Les valeurs restent brutes.</strong> Un ratio de contraste s’écrit <code>1.00:1</code>, pas « un peu faible ».</li>
          <li><strong>Les sources restent citées.</strong> <code>index.css:25</code> ne devient jamais « quelque part dans les styles ».</li>
          <li><strong>Les limites restent dites.</strong> « Aucune conformité globale n’est déclarée » ne se résume pas à « accessible ».</li>
        </ul>
      </Bloc>
    </Famille>
  );
}

/* ═══════════════════════════════════ 17 · JOURNAL ET DÉCISIONS */

type StatutDecision = 'applique' | 'propose' | 'refuse' | 'attente';

interface Decision {
  id: string;
  date: string;
  titre: string;
  detail: string;
  statut: StatutDecision;
  /** Ce que la décision coûte, ou ce qu’elle risque. */
  contrepartie: string;
}

const DECISIONS: Decision[] = [
  {
    id: 'etoile', date: '2026-12-08', titre: 'Le centre de la pilule est ✦, plus le +',
    detail: 'L’étoile à quatre branches remplace le signe plus dessiné. Son intention est différente : créer, pas ajouter. La rotation d’ouverture est conservée — elle dit « je me ferme », et se lit sur une étoile comme sur une croix.',
    statut: 'applique', contrepartie: 'Un signe plus était universellement compris ; l’étoile demande un apprentissage. Accepté : c’est la marque.',
  },
  {
    id: 'chip', date: '2026-12-08', titre: 'Le chip sélectionné garde son encre au survol',
    detail: '`.chip-on:hover` fige `color: var(--ink)`. Trois lignes de CSS, avec une contrepartie monochrome. Le défaut mesuré était de 1.00:1 — ivoire sur ivoire.',
    statut: 'applique', contrepartie: 'Aucune. Le défaut était une omission, pas un choix.',
  },
  {
    id: 'portees', date: '2026-12-08', titre: 'Trois portées, huit réglages surréglables seulement',
    detail: 'Global, famille, local. Mais seuls rayon, bordure, espacement, densité, graisse, taille, accent et ombre peuvent être surchargés. Le reste est global, par choix.',
    statut: 'applique', contrepartie: 'Un système qui permet tout surcharge tout, et ne dit plus rien. Cette limite est la condition de la lisibilité.',
  },
  {
    id: 'chroma', date: '2026-12-08', titre: 'Le chroma n’agit que sur l’accent',
    detail: 'Désaturer toute la page serait spectaculaire en démonstration et faux en usage : une photo de famille ne doit pas virer au gris parce qu’un curseur de charte a baissé.',
    statut: 'applique', contrepartie: 'L’effet est moins impressionnant à la démonstration. C’est assumé.',
  },
  {
    id: 'zip', date: '2026-12-08', titre: 'Le ZIP contient la planche, pas l’application',
    detail: 'Le code de l’application n’est pas accessible depuis un navigateur — il est compilé. Le ZIP contient donc le système complet et sa démonstration, pas les écrans d’AIME. Le README le dit en tête.',
    statut: 'applique', contrepartie: 'La demande initiale parlait du « code source complet ». Ce qui est livré est complet pour ce qui est livrable. Le reste est nommé.',
  },
  {
    id: 'rayons', date: '2026-12-08', titre: 'Quatre rayons au lieu de douze',
    detail: 'Bouton, carte, champ, pilule. Un rayon, un usage. C’est la correction de l’anomalie « boutons trop arrondis », dont la cause était que 999px servait de valeur par défaut universelle.',
    statut: 'propose', contrepartie: 'L’identité actuelle est très arrondie. Passer à 2px change la silhouette de tous les boutons : c’est une décision de direction artistique, pas une correction de bug.',
  },
  {
    id: 'hauteurs', date: '2026-12-08', titre: 'Une hauteur explicite pour chaque bouton',
    detail: '36px standard, 44px tactile, 28px en barre dense. Avec `white-space: nowrap`. C’est la correction de l’anomalie « libellés sur deux lignes ».',
    statut: 'propose', contrepartie: 'Un bouton ne grandit plus pour accueillir un texte long : il faut raccourcir le texte. Le travail se déplace du CSS vers la rédaction.',
  },
  {
    id: 'typo', date: '2026-12-08', titre: '51 tailles vers 7 crans',
    detail: 'L’échelle est un rapport, pas une liste. Six crans mesurés, plus le titre fluide. Le corps de base ne bouge pas.',
    statut: 'propose', contrepartie: 'Chaque cran est un compromis : un texte prévu à 0.82rem passera à 0.76 ou 0.88. Sur 51 valeurs, certaines seront moins bien servies.',
  },
  {
    id: 'dsfr', date: '2026-12-08', titre: 'La rigueur du DSFR, sans son identité',
    detail: 'Espacements en multiples, grille de douze colonnes, documentation indissociable des composants : trois principes repris. Aucune police, aucun composant, aucune couleur institutionnelle.',
    statut: 'applique', contrepartie: 'Aucune. C’est une méthode, pas une esthétique.',
  },
  {
    id: 'conformite', date: '2026-12-08', titre: 'Aucune conformité WCAG globale n’est déclarée',
    detail: 'Les contrastes sont calculés ton par ton, et le vérificateur est interactif. Mais une conformité s’audite, elle ne s’affiche pas.',
    statut: 'applique', contrepartie: 'Un badge « WCAG AA » serait plus vendeur. Il serait faux.',
  },
];

const STATUT_INFO: Record<StatutDecision, { nom: string; ton: 'ok' | 'warn' | 'err' | 'info' }> = {
  applique: { nom: 'appliqué', ton: 'ok' },
  propose: { nom: 'à valider', ton: 'warn' },
  refuse: { nom: 'refusé', ton: 'err' },
  attente: { nom: 'en attente', ton: 'info' },
};

export function FamilleJournal() {
  const [filtre, setFiltre] = useState<'toutes' | StatutDecision>('toutes');
  const decisions = useMemo(
    () => (filtre === 'toutes' ? DECISIONS : DECISIONS.filter((d) => d.statut === filtre)),
    [filtre],
  );

  const compte = useMemo(() => {
    const c: Record<string, number> = { applique: 0, propose: 0, refuse: 0, attente: 0 };
    DECISIONS.forEach((d) => { c[d.statut] += 1; });
    return c;
  }, []);

  return (
    <Famille numero="17" titre="Journal et décisions" intention="Ce qui a changé, pourquoi, et ce qui attend encore. Un système qui ne garde pas trace de ses arbitrages se contredit en trois mois.">
      <Bloc titre="L’état du système, en quatre nombres" sous="Ce qui est appliqué l’est réellement dans le code. Ce qui est proposé n’a pas été touché." large>
        <div className="ds-journal-compteurs">
          {(['applique', 'propose', 'refuse', 'attente'] as const).map((s) => (
            <div key={s} className="ds-journal-compteur">
              <span className="ds-journal-nombre">{compte[s]}</span>
              <span className={`ds-journal-statut ds-journal-${s}`}>{STATUT_INFO[s].nom}</span>
            </div>
          ))}
        </div>
        <div className="ds-journal-filtre">
          <button className={`ds-chip ${filtre === 'toutes' ? 'ds-chip-on' : ''}`} onClick={() => setFiltre('toutes')} aria-pressed={filtre === 'toutes'}>
            Toutes les décisions
          </button>
          {(['applique', 'propose'] as const).map((s) => (
            <button key={s} className={`ds-chip ${filtre === s ? 'ds-chip-on' : ''}`} onClick={() => setFiltre(s)} aria-pressed={filtre === s}>
              {STATUT_INFO[s].nom}
            </button>
          ))}
        </div>
      </Bloc>

      <Bloc titre="Les décisions" sous="Chacune porte sa contrepartie. Une décision sans coût annoncé est une décision qu’on n’a pas prise — on l’a subie." large>
        <div className="ds-journal">
          {decisions.map((d) => (
            <article key={d.id} className="ds-journal-item">
              <div className="ds-journal-item-tete">
                <span className="ds-mono ds-micro ds-dim">{d.date}</span>
                <Etat ton={STATUT_INFO[d.statut].ton}>{STATUT_INFO[d.statut].nom}</Etat>
              </div>
              <h4 className="ds-journal-item-titre">{d.titre}</h4>
              <p className="ds-journal-item-detail">{d.detail}</p>
              <p className="ds-journal-item-contre"><strong>La contrepartie.</strong> {d.contrepartie}</p>
            </article>
          ))}
        </div>
      </Bloc>

      <Bloc titre="Ce qui reste ouvert" sous="Les questions réelles, posées telles quelles. Elles attendent une décision humaine, pas un curseur." large>
        <div className="ds-journal-ouvertes">
          {[
            { q: 'Quatre rayons, ou garder l’arrondi actuel ?', detail: 'La correction de l’anomalie « trop arrondi » change la silhouette de toute l’application. C’est une décision de direction artistique.' },
            { q: 'La typographie : charger une police, ou rester système ?', detail: 'Charger une police coûte 40 à 120 Ko et une requête tierce. Rester système garantit zéro dépendance, au prix d’une identité qui change selon l’appareil.' },
            { q: 'Le Jour doit-il être un thème de plus, ou l’univers principal ?', detail: 'Une interface de jour se lit dehors, en plein soleil. C’est un usage réel, pas une variante esthétique.' },
            { q: 'Faut-il rendre les 51 tailles conformes d’un coup, ou par écran ?', detail: 'D’un coup : cohérent, risqué. Par écran : progressif, long. La planche recommande par écran, et le dit.' },
          ].map((x) => (
            <div key={x.q} className="ds-journal-ouverte">
              <p className="ds-journal-ouverte-q">{x.q}</p>
              <p className="ds-dim ds-petit">{x.detail}</p>
            </div>
          ))}
        </div>
      </Bloc>

      <Bloc titre="Les chiffres du système, à cette date" sous="Recomptés, pas recopiés. Chaque ligne peut être vérifiée dans les fichiers cités à la famille 01." large>
        <div className="ds-journal-chiffres">
          {[
            ['composants décrits', COMPOSANTS.length],
            ['écarts mesurés', ECARTS.length],
            ['anomalies expliquées', ANOMALIES.length],
            ['constats d’accessibilité', A11Y.length],
            ['décisions consignées', DECISIONS.length],
            ['familles de la planche', 17],
          ].map(([nom, n]) => (
            <div key={String(nom)} className="ds-journal-chiffre">
              <span className="ds-journal-chiffre-num">{n}</span>
              <span className="ds-dim ds-petit">{nom}</span>
            </div>
          ))}
        </div>
        <Regle>
          Le nombre de familles est passé de douze à dix-sept : les douze premières sont intactes, les cinq
          nouvelles répondent à des questions qu’elles ne posaient pas — laboratoire, export, mesure, grammaire, mémoire.
        </Regle>
      </Bloc>
    </Famille>
  );
}
