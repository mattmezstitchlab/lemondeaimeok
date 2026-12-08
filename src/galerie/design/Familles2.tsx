/**
 * AIME — DESIGN SYSTEM / FAMILLES 05 → 08
 * ----------------------------------------
 * Boutons · Champs · Conteneurs · Médias.
 *
 * La famille 05 est une priorité absolue : elle reproduit le défaut observé
 * AVANT de le corriger, pour que la correction soit vérifiable à l'œil et
 * pas seulement dans un rapport. Le bouton fautif est gardé, nommé, et mis
 * à côté du bouton sain.
 */

import { useState } from 'react';
import { ANOMALIES, COMPOSANTS, ETATS_BOUTON, type ComposantDS } from '../../lib/design';
import { Bloc, Famille, Regle, EcartMesure, TableTokens } from './Familles1';
import { TOKENS } from '../../lib/design';
import { Curseur, Etat, Interrupteur, Segmente } from './Controles';

/* ══════════════════════════════════════════════════════ 05 BOUTONS */

/**
 * Le défaut, reproduit tel quel. `.ds-defaut-chip-actif` imite la règle
 * d'origine : fond --fg, texte --ink, mais un survol qui retombe sur la
 * couleur de base. On ne simule rien : on applique les couleurs mesurées.
 */
function ReproductionDefaut() {
  return (
    <div className="ds-defaut">
      <div className="ds-defaut-cote">
        <span className="ds-defaut-titre">Tel qu’il est</span>
        <button className="ds-defaut-chip ds-defaut-chip-actif">Sélectionné</button>
        <p className="ds-defaut-msg">
          Au survol : fond <code>--fg</code>, texte <code>--fg</code>.
          <br />
          <strong>1.00:1</strong> — le libellé disparaît.
        </p>
      </div>
      <div className="ds-defaut-fleche" aria-hidden>→</div>
      <div className="ds-defaut-cote">
        <span className="ds-defaut-titre">Après correction</span>
        <button className="ds-corrige-chip ds-corrige-chip-actif">Sélectionné</button>
        <p className="ds-defaut-msg">
          Au survol : fond <code>--fg</code>, texte <code>--ink</code>.
          <br />
          <strong>18.09:1</strong> — il reste lisible.
        </p>
      </div>
    </div>
  );
}

/** Les dix natures de bouton, montrées ensemble. */
function GalerieBoutons() {
  return (
    <div className="ds-boutons-grille">
      <div className="ds-bouton-case">
        <span className="ds-bouton-titre">Primaire</span>
        <button className="ds-btn ds-btn-primaire">Enregistrer</button>
        <code className="ds-mono ds-petit ds-dim">.btn-solid</code>
      </div>
      <div className="ds-bouton-case">
        <span className="ds-bouton-titre">Secondaire</span>
        <button className="ds-btn ds-btn-ghost">Annuler</button>
        <code className="ds-mono ds-petit ds-dim">.btn-ghost</code>
      </div>
      <div className="ds-bouton-case">
        <span className="ds-bouton-titre">Tertiaire</span>
        <button className="ds-btn ds-btn-tertiaire">Voir tout</button>
        <code className="ds-mono ds-petit ds-dim">lien</code>
      </div>
      <div className="ds-bouton-case">
        <span className="ds-bouton-titre">Contour</span>
        <button className="ds-btn ds-btn-contour">Choisir</button>
        <code className="ds-mono ds-petit ds-dim">.chip</code>
      </div>
      <div className="ds-bouton-case">
        <span className="ds-bouton-titre">Transparent</span>
        <button className="ds-btn ds-btn-nu">Ignorer</button>
        <code className="ds-mono ds-petit ds-dim">sans fond</code>
      </div>
      <div className="ds-bouton-case">
        <span className="ds-bouton-titre">Danger</span>
        <button className="ds-btn ds-btn-danger">Supprimer</button>
        <code className="ds-mono ds-petit ds-dim">--coral</code>
      </div>
      <div className="ds-bouton-case">
        <span className="ds-bouton-titre">Icône seule</span>
        <button className="ds-btn-icone" aria-label="Fermer">✕</button>
        <code className="ds-mono ds-petit ds-dim">aria-label obligatoire</code>
      </div>
      <div className="ds-bouton-case">
        <span className="ds-bouton-titre">Pilule</span>
        <button className="ds-btn ds-btn-pilule">AI · ✦ · ME</button>
        <code className="ds-mono ds-petit ds-dim">.aime-pill</code>
      </div>
      <div className="ds-bouton-case">
        <span className="ds-bouton-titre">Action flottante</span>
        <button className="ds-btn-flottant" aria-label="Créer un moment">✦</button>
        <code className="ds-mono ds-petit ds-dim">centrale</code>
      </div>
      <div className="ds-bouton-case">
        <span className="ds-bouton-titre">Navigation</span>
        <button className="ds-btn ds-btn-nav" aria-pressed="false">Journée</button>
        <code className="ds-mono ds-petit ds-dim">aria-pressed</code>
      </div>
    </div>
  );
}


/** Les trois anomalies exigées, avec leur cause exacte et une démonstration. */
function TroisAnomalies() {
  /* Les trois démonstrations sont de vraies boîtes, pas des images : la même
     cause appliquée à un objet de la planche. */
  return (
    <div className="ds-anomalies">
      {ANOMALIES.map((a, i) => (
        <article key={a.id} className="ds-anomalie">
          <header className="ds-anomalie-tete">
            <span className="ds-mono ds-micro ds-dim">{String(i + 1).padStart(2, '0')}</span>
            <h4 className="ds-anomalie-titre">{a.symptome}</h4>
            {a.applique ? <Etat ton="ok">corrigé</Etat> : <Etat ton="err">existant</Etat>}
          </header>

          <div className="ds-anomalie-demo" aria-hidden>
            {a.id === 'trop-arrondis' && (
              <>
                <span className="ds-demo-pilule">999px</span>
                <span className="ds-demo-carre">6px</span>
              </>
            )}
            {a.id === 'libelles-deux-lignes' && (
              <>
                <span className="ds-demo-etroit">Créer un moment partagé</span>
                <span className="ds-demo-etroit ds-demo-nowrap">Créer</span>
              </>
            )}
            {a.id === 'noir-sur-noir' && (
              <>
                <span className="ds-demo-illisible">Sélectionné</span>
                <span className="ds-demo-lisible">Sélectionné</span>
              </>
            )}
          </div>

          <div className="ds-anomalie-corps">
            <p className="ds-anomalie-cause"><strong>La cause.</strong> {a.cause}</p>
            <p className="ds-mono ds-micro ds-dim ds-anomalie-preuve">{a.preuve}</p>
            <p className="ds-petit ds-dim"><strong>Ce que ça coûte.</strong> {a.cout}</p>
            <p className="ds-petit"><strong>La correction.</strong> {a.correction}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

/** Les neuf états, sur deux natures : primaire et contour. */
function MatriceEtats() {
  return (
    <div className="ds-matrice">
      {ETATS_BOUTON.map((e) => (
        <div key={e.etat} className="ds-matrice-ligne">
          <div className="ds-matrice-nom">
            <span>{e.etat}</span>
            {e.defini ? <Etat ton="ok">défini</Etat> : <Etat ton="err">absent</Etat>}
          </div>
          <div className="ds-matrice-cases">
            <button
              className={`ds-btn ds-btn-primaire ds-etat-${e.etat}`}
              disabled={e.etat === 'desactive'}
              aria-busy={e.etat === 'chargement' ? true : undefined}
              aria-pressed={e.etat === 'selectionne' ? true : undefined}
              data-chargement={e.etat === 'chargement' ? '' : undefined}
            >
              {e.etat === 'chargement' ? 'Enregistrement…' : e.etat === 'succes' ? '✓ Enregistré' : e.etat === 'erreur' ? '✕ Échec' : 'Action'}
            </button>
            <button
              className={`ds-btn ds-btn-contour ds-etat-${e.etat}`}
              disabled={e.etat === 'desactive'}
              aria-pressed={e.etat === 'selectionne' ? true : undefined}
            >
              Secondaire
            </button>
          </div>
          <div className="ds-matrice-note ds-petit ds-dim">{e.ecart || (e.source ? `Source : ${e.source}` : '')}</div>
        </div>
      ))}
    </div>
  );
}

export function FamilleBoutons() {
  const boutons = COMPOSANTS.filter((c) => c.famille === 'boutons');
  return (
    <Famille numero="05" titre="Boutons et actions" intention="Choisir le bon bouton, et ne jamais le casser. Un bouton qui devient illisible pendant une interaction est un bouton qui n’existe pas.">
      <Bloc titre="Le défaut observé, reproduit puis corrigé" sous="Ce n’est pas une capture d’écran : les deux boutons sont de vrais boutons, avec les règles réelles. Survolez celui de gauche." large>
        <ReproductionDefaut />
        <EcartMesure id="chip-survol" />
      </Bloc>

      <Bloc titre="Trois anomalies, trois causes" sous="Ni un manque de goût ni un manque de finition : chaque défaut vient d’une règle précise, écrite à un endroit précis. Les trois boîtes de démonstration sont construites, pas photographiées." large>
        <TroisAnomalies />
      </Bloc>

      <Bloc titre="Dix natures" sous="Ce qui existe aujourd’hui. Chaque case nomme la classe réelle qui la produit." large>
        <GalerieBoutons />
      </Bloc>

      <Bloc titre="Neuf états, deux natures" sous="La colonne « défini » dit la vérité du code : trois états sur neuf n’existent nulle part." large>
        <MatriceEtats />
        <Regle>Aucun bouton ne doit changer de taille en changeant d’état. Le libellé de chargement garde la longueur du libellé final, sinon toute la ligne saute.</Regle>
      </Bloc>

      <div className="ds-duo">
        <Bloc titre="Les règles de hauteur" sous="Ce qui fait qu’une ligne de boutons s’aligne.">
          <div className="ds-hauteurs">
            {[
              { nom: 'Petit', h: 28, usage: 'Barre d’outils dense' },
              { nom: 'Moyen', h: 36, usage: 'Le défaut' },
              { nom: 'Grand', h: 44, usage: 'Action principale, tactile' },
            ].map((x) => (
              <div key={x.nom} className="ds-hauteur-ligne">
                <button className="ds-btn ds-btn-ghost" style={{ height: x.h, padding: '0 14px' }}>{x.nom}</button>
                <span className="ds-mono ds-petit ds-dim">{x.h}px</span>
                <span className="ds-petit ds-dim">{x.usage}</span>
                {x.h >= 44 && <Etat ton="ok">cible tactile</Etat>}
              </div>
            ))}
          </div>
          <Regle>Une seule hauteur par rangée. Le padding horizontal seul varie. C’est ce qui règle l’écart « boutons qui ne s’alignent pas ».</Regle>
          <EcartMesure id="boutons-hauteur" />
        </Bloc>

        <Bloc titre="Libellé et icône" sous="Ce qui doit tenir sur une ligne, et comment.">
          <div className="ds-libelles">
            <div className="ds-libelle-bon">
              <Etat ton="ok">correct</Etat>
              <button className="ds-btn ds-btn-ghost"><span aria-hidden>✦</span> Créer un moment</button>
            </div>
            <div className="ds-libelle-mauvais">
              <Etat ton="err">à éviter</Etat>
              <button className="ds-btn ds-btn-ghost" style={{ whiteSpace: 'normal', width: 120 }}>Créer un nouveau moment partagé</button>
            </div>
          </div>
          <ul className="ds-liste-regles">
            <li><strong>Un libellé tient sur une ligne.</strong> Au-delà de 24 caractères, le libellé est trop long — c’est le texte qu’il faut raccourcir, pas le bouton qu’il faut élargir.</li>
            <li><strong>L’icône précède le texte</strong>, sauf pour une action destructive (elle suit, pour ne pas attirer l’œil).</li>
            <li><strong>Jamais deux icônes</strong> dans un bouton avec texte.</li>
            <li><strong>Sur petit écran</strong>, le libellé peut disparaître au profit de l’icône — mais alors <code>aria-label</code> devient obligatoire, et l’icône doit être universelle.</li>
          </ul>
        </Bloc>
      </div>

      <Bloc titre="La fiche de chaque bouton" sous="Source, variantes, tokens, occurrences, états, usage, restriction, test." large>
        <div className="ds-fiches">
          {boutons.map((c) => <FicheComposant key={c.id} c={c} />)}
        </div>
      </Bloc>
    </Famille>
  );
}

/** Une fiche de composant, identique pour les douze familles. */
export function FicheComposant({ c }: { c: ComposantDS }) {
  return (
    <div className="ds-fiche">
      <div className="ds-fiche-tete">
        <code className="ds-mono ds-petit">{c.id}</code>
        <span className="ds-fiche-nom">{c.nom}</span>
        <Etat ton={c.statut === 'existant' ? 'ok' : c.statut === 'incomplet' ? 'warn' : 'info'}>
          {c.statut === 'existant' ? 'existant' : c.statut === 'incomplet' ? 'incomplet' : 'proposé'}
        </Etat>
        <Etat ton={c.teste === 'oui' ? 'ok' : c.teste === 'partiel' ? 'warn' : 'neutre'}>
          {c.teste === 'oui' ? 'testé' : c.teste === 'partiel' ? 'test partiel' : 'non testé'}
        </Etat>
      </div>
      <dl className="ds-fiche-corps">
        <div><dt>Source</dt><dd><code>{c.source}</code></dd></div>
        <div><dt>Variantes</dt><dd>{c.variantes.length ? c.variantes.join(' · ') : '—'}</dd></div>
        <div><dt>Tokens</dt><dd>{c.tokens.length ? c.tokens.map((t) => <code key={t} className="ds-token-mini">{t}</code>) : '—'}</dd></div>
        <div><dt>Occurrences</dt><dd className="ds-num">{c.occurrences}</dd></div>
        <div><dt>États</dt><dd>{c.etatsDefinis.join(', ') || '—'}{c.etatsManquants.length > 0 && <span className="ds-dim"> · manquent : {c.etatsManquants.join(', ')}</span>}</dd></div>
        <div><dt>Usage</dt><dd>{c.usage}</dd></div>
        <div><dt>Restriction</dt><dd>{c.restriction}</dd></div>
      </dl>
    </div>
  );
}

/* ══════════════════════════════════════════════════════ 06 CHAMPS */

export function FamilleChamps() {
  const [texte, setTexte] = useState('');
  const [recherche, setRecherche] = useState('');
  const [ville, setVille] = useState('Lyon');
  const [cocher, setCocher] = useState(true);
  const [radio, setRadio] = useState('prive');
  const [volume, setVolume] = useState(62);
  const [duree, setDuree] = useState(90);
  const [granularite, setGranularite] = useState<'jour' | 'semaine' | 'mois'>('semaine');
  const [dateHeure, setDateHeure] = useState('2027-06-26T17:00');
  const [couleurAccent, setCouleurAccent] = useState('#8fb0ff');
  const [avance, setAvance] = useState(false);

  const composants = COMPOSANTS.filter((c) => c.famille === 'champs');

  return (
    <Famille numero="06" titre="Champs et réglages" intention="Régler précisément, sans notice. Un curseur porte sa valeur ; un panneau montre ce qu’il change.">
      <Bloc titre="Le langage des contrôles" sous="Tous ces contrôles sont neufs dans la planche — ils montrent ce qui manque à l’application, et à quoi ressemblerait un panneau de propriétés." large>
        <div className="ds-controles">
          <div className="ds-controles-col">
            <div className="ds-ctrl">
              <label className="ds-ctrl-label" htmlFor="ds-t1">Texte</label>
              <input id="ds-t1" className="ds-input" value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="Le prénom d’une personne" />
              <p className="ds-ctrl-aide">Le champ de base : 36 px de haut, 12 px de rayon, bordure à 3:1 en focus.</p>
            </div>
            <div className="ds-ctrl">
              <label className="ds-ctrl-label" htmlFor="ds-t2">Recherche</label>
              <div className="ds-input-groupe">
                <span className="ds-input-avant" aria-hidden>⌕</span>
                <input id="ds-t2" className="ds-input" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Chercher un moment, une personne" />
                {recherche && <button className="ds-input-apres" onClick={() => setRecherche('')} aria-label="Effacer la recherche">✕</button>}
              </div>
              <p className="ds-ctrl-aide">L’effacement n’apparaît que s’il y a quelque chose à effacer.</p>
            </div>
            <div className="ds-ctrl">
              <label className="ds-ctrl-label" htmlFor="ds-t3">Sélection</label>
              <select id="ds-t3" className="ds-input" value={ville} onChange={(e) => setVille(e.target.value)}>
                {['Lyon', 'Paris', 'Bordeaux', 'Armentières'].map((v) => <option key={v}>{v}</option>)}
              </select>
            </div>
            <div className="ds-ctrl">
              <label className="ds-ctrl-label" htmlFor="ds-t4">Date et heure</label>
              <input id="ds-t4" type="datetime-local" className="ds-input" value={dateHeure} onChange={(e) => setDateHeure(e.target.value)} />
              <p className="ds-ctrl-aide">Le contrôle natif, assumé : il est accessible au clavier et traduit par le système.</p>
            </div>
            <Fieldset />
          </div>

          <div className="ds-controles-col">
            <Curseur label="Volume" valeur={volume} min={0} max={100} unite="%" onChange={setVolume} defaut={62} aide="La valeur est dans le contrôle, pas à côté. Double-clic pour revenir." />
            <Curseur label="Durée du moment" valeur={duree} min={15} max={240} pas={15} unite=" min" onChange={setDuree} defaut={90} aide="Pas de 15 minutes : une durée ne se règle pas à la seconde." />
            <Segmente label="Granularité" valeur={granularite} options={[{ id: 'jour', nom: 'Jour' }, { id: 'semaine', nom: 'Semaine' }, { id: 'mois', nom: 'Mois' }]} onChange={setGranularite} />
            <div className="ds-ctrl">
              <span className="ds-ctrl-label">Couleur du changement</span>
              <div className="ds-couleur">
                <input type="color" className="ds-swatch-input" value={couleurAccent} onChange={(e) => setCouleurAccent(e.target.value)} aria-label="Couleur du changement" />
                <span className="ds-couleur-pastille" style={{ background: couleurAccent }} aria-hidden />
                <code className="ds-mono ds-petit">{couleurAccent}</code>
              </div>
            </div>
            <div className="ds-switchs">
              <label className="ds-case">
                <input type="checkbox" checked={cocher} onChange={(e) => setCocher(e.target.checked)} />
                <span>Recevoir un rappel la veille</span>
              </label>
              <label className="ds-case">
                <input type="radio" name="ds-vis" checked={radio === 'prive'} onChange={() => setRadio('prive')} />
                <span>Privé</span>
              </label>
              <label className="ds-case">
                <input type="radio" name="ds-vis" checked={radio === 'invite'} onChange={() => setRadio('invite')} />
                <span>Sur invitation</span>
              </label>
            </div>
            <Interrupteur label="Régler les options avancées" actif={avance} onChange={setAvance} aide="Un réglage avancé est derrière une décision, jamais exposé d’emblée." />
          </div>
        </div>
      </Bloc>

      <Bloc titre="Le panneau de propriétés — la pièce qui manque" sous="Ce que Framer et ScreenTune font de mieux : régler l’objet qu’on voit, sans quitter l’objet. AIME n’en a pas. Voici la proposition, à valider." large>
        <PanneauProprietes />
      </Bloc>

      <Bloc titre="Ce qui existe, ce qui est proposé" sous="Trois contrôles sur sept n’existent pas. Ils sont nommés « proposés », jamais présentés comme opérationnels." large>
        <div className="ds-fiches">
          {composants.map((c) => <FicheComposant key={c.id} c={c} />)}
        </div>
      </Bloc>

      <Bloc titre="Les tokens de champ" sous="Un seul token pour une seule décision : la bordure d’un contrôle mesurant 3:1." large>
        <TableTokens tokens={TOKENS.filter((t) => ['field', 'focus'].includes(t.id))} />
      </Bloc>
    </Famille>
  );
}

function Fieldset() {
  return (
    <div className="ds-ctrl">
      <span className="ds-ctrl-label">Case et radio</span>
      <div className="ds-cases-demo">
        <label className="ds-case"><input type="checkbox" defaultChecked /> <span>Cochée</span></label>
        <label className="ds-case"><input type="checkbox" /> <span>Non cochée</span></label>
        <label className="ds-case"><input type="radio" name="ds-r" defaultChecked /> <span>Radio</span></label>
      </div>
      <p className="ds-ctrl-aide">La cible tactile englobe le libellé : on clique sur le mot, pas seulement sur le carré.</p>
    </div>
  );
}

/** Le panneau de propriétés, simulé sur un objet réel de la planche. */
function PanneauProprietes() {
  const [opacite, setOpacite] = useState(100);
  const [rayon, setRayon] = useState(26);
  const [teinte, setTeinte] = useState('#8fb0ff');
  const [ombrage, setOmbrage] = useState(true);
  const [portee, setPortee] = useState<'composant' | 'page' | 'univers'>('composant');

  return (
    <div className="ds-pp">
      <div className="ds-pp-scene">
        <div
          className="ds-pp-objet"
          style={{ opacity: opacite / 100, borderRadius: rayon, borderColor: teinte, boxShadow: ombrage ? `0 18px 50px -20px ${teinte}` : 'none' }}
        >
          <div className="ds-pp-objet-titre">Carte sélectionnée</div>
          <p className="ds-pp-objet-sous">Elle réagit au panneau, en direct.</p>
          <span className="ds-pp-selection" aria-hidden>Carte · 1 élément</span>
        </div>
      </div>
      <aside className="ds-pp-panneau" aria-label="Panneau de propriétés">
        <div className="ds-pp-tete">
          <span className="ds-pp-titre">Carte</span>
          <code className="ds-mono ds-petit ds-dim">.card</code>
        </div>
        <div className="ds-pp-section">
          <span className="ds-pp-kicker">Apparence</span>
          <Curseur label="Opacité" valeur={opacite} min={20} max={100} unite="%" onChange={setOpacite} defaut={100} />
          <Curseur label="Rayon" valeur={rayon} min={0} max={40} unite="px" onChange={setRayon} defaut={26} />
          <div className="ds-ctrl">
            <span className="ds-ctrl-label">Teinte du contour</span>
            <div className="ds-couleur">
              <input type="color" className="ds-swatch-input" value={teinte} onChange={(e) => setTeinte(e.target.value)} aria-label="Teinte du contour" />
              <span className="ds-couleur-pastille" style={{ background: teinte }} aria-hidden />
            </div>
          </div>
          <Interrupteur label="Ombre portée" actif={ombrage} onChange={setOmbrage} />
        </div>
        <div className="ds-pp-section">
          <span className="ds-pp-kicker">Portée du réglage</span>
          <Segmente label="Portée" valeur={portee} options={[{ id: 'composant', nom: 'Composant' }, { id: 'page', nom: 'Page' }, { id: 'univers', nom: 'Univers' }]} onChange={setPortee} />
          <p className="ds-pp-portee">
            {portee === 'composant' && 'Cette carte, ici, seulement. Les autres cartes ne bougent pas.'}
            {portee === 'page' && 'Toutes les cartes de cet écran. Les autres pages ne bougent pas.'}
            {portee === 'univers' && 'Toutes les cartes de tous les écrans de cet univers — et de lui seul.'}
          </p>
        </div>
        <div className="ds-pp-pied">
          <button className="ds-btn ds-btn-ghost" onClick={() => { setOpacite(100); setRayon(26); setTeinte('#8fb0ff'); setOmbrage(true); }}>Réinitialiser</button>
          <span className="ds-dim ds-petit">Rien n’est enregistré.</span>
        </div>
      </aside>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════ 07 CONTENEURS */

export function FamilleConteneurs() {
  const composants = COMPOSANTS.filter((c) => c.famille === 'conteneurs');
  return (
    <Famille numero="07" titre="Conteneurs et navigation" intention="Savoir où poser une chose, et pourquoi. Un conteneur qui n’a pas de raison d’être est une décoration.">
      <Bloc titre="Cartes et densités" sous="Trois densités pour trois usages. Une carte n’est jamais seulement « un bloc avec une bordure » — elle regroupe ce qui se comprend ensemble." large>
        <div className="ds-cartes">
          <div className="ds-carte-dem ds-carte-large">
            <span className="ds-carte-etiquette">Large — une idée par carte</span>
            <div className="ds-carte-titre">La cérémonie</div>
            <p>Dix-sept heures, dans le jardin. Le moment que tout le reste attend.</p>
          </div>
          <div className="ds-carte-dem">
            <span className="ds-carte-etiquette">Standard</span>
            <div className="ds-carte-titre">Les témoins</div>
            <p>Deux personnes, deux histoires.</p>
          </div>
          <div className="ds-carte-dem ds-carte-dense">
            <span className="ds-carte-etiquette">Dense</span>
            <div className="ds-carte-ligne"><span>Repas</span><span className="ds-num">18:30</span></div>
            <div className="ds-carte-ligne"><span>Danse</span><span className="ds-num">21:00</span></div>
            <div className="ds-carte-ligne"><span>Fin</span><span className="ds-num">02:00</span></div>
          </div>
        </div>
        <Regle>Trois densités, une seule bordure, un seul rayon. La densité change l’espace intérieur et le nombre d’informations, jamais la forme.</Regle>
      </Bloc>

      <div className="ds-duo">
        <Bloc titre="Barres" sous="La barre du haut tient en quatre objets. C’est un exploit de retenue — à préserver.">
          <div className="ds-barre-dem">
            <div className="ds-barre-gauche"><span className="ds-marque-mini">AIME</span><span className="ds-dim ds-petit">Camille &amp; Gabriel</span></div>
            <div className="ds-barre-droite">
              <span className="ds-pastille-sync" aria-hidden />
              <span className="ds-dim ds-petit">Synchronisé</span>
              <span className="ds-avatar-mini">CG</span>
            </div>
          </div>
          <div className="ds-barre-outils">
            <button className="ds-outil" aria-pressed="true">Lieux</button>
            <button className="ds-outil">Personnes</button>
            <button className="ds-outil">Trajets</button>
            <span className="ds-barre-sep" aria-hidden />
            <button className="ds-outil" aria-label="Assistant">✦</button>
          </div>
          <Regle>Une barre d’outils se lit de gauche à droite : d’abord ce qu’on voit, ensuite ce qu’on peut faire.</Regle>
        </Bloc>

        <Bloc titre="Onglets, pilule, notifications" sous="Trois manières de signaler un changement de contexte.">
          <div className="ds-onglets" role="tablist" aria-label="Démonstration">
            {['Inventaire', 'Examen', 'Diagnostic'].map((o, i) => (
              <button key={o} role="tab" aria-selected={i === 0} className={`ds-onglet ${i === 0 ? 'on' : ''}`}>{o}</button>
            ))}
          </div>
          <div className="ds-pilule-dem" role="group" aria-label="AI, créer, ME">
            <button className="ds-pilule-cote">AI</button>
            <button className="ds-pilule-coeur" aria-label="Créer un moment">✦</button>
            <button className="ds-pilule-cote">ME</button>
          </div>
          <div className="ds-notif-dem" role="status">
            <span className="ds-notif-icone" aria-hidden>✓</span>
            <span>Le moment a été enregistré.</span>
            <button className="ds-notif-action">Annuler</button>
          </div>
          <EcartMesure id="orphelins-panneaux" />
        </Bloc>
      </div>

      <Bloc titre="La fiche de chaque conteneur" sous="Y compris les deux qui n’ont pas de rendu — dits orphelins, pas inventés." large>
        <div className="ds-fiches">{composants.map((c) => <FicheComposant key={c.id} c={c} />)}</div>
      </Bloc>
    </Famille>
  );
}

/* ══════════════════════════════════════════════════════════ 08 MÉDIAS */

export function FamilleMedias() {
  const [lecture, setLecture] = useState(false);
  const [position, setPosition] = useState(34);
  const composants = COMPOSANTS.filter((c) => c.famille === 'medias');

  return (
    <Famille numero="08" titre="Médias" intention="Distinguer ce qui existe de ce qui est proposé. Aucun moteur multimédia n’est développé dans cette mission.">
      <div className="ds-bandeau-chiffres">
        <div><span className="ds-num-grand">{composants.filter((c) => c.statut !== 'propose').length}</span><span className="ds-dim">composants existants</span></div>
        <div><span className="ds-num-grand">{composants.filter((c) => c.statut === 'propose').length}</span><span className="ds-dim">propositions identifiées</span></div>
        <div><span className="ds-num-grand">0</span><span className="ds-dim">nouveau moteur ajouté</span></div>
      </div>

      <Bloc titre="Portraits et avatars" sous="Ce qui existe : un rond, des initiales, une image. Ce qui manque : le repli quand l’image ne vient pas." large>
        <div className="ds-avatars">
          {[
            { t: 'Camille', taille: 56, img: false },
            { t: 'Gabriel', taille: 44, img: false },
            { t: 'Léa', taille: 36, img: true },
            { t: '---', taille: 28, img: false },
            { t: '', taille: 52, img: false, vide: true },
          ].map((a, i) => (
            <div key={i} className="ds-avatar-case">
              <span className={`ds-avatar ${a.vide ? 'vide' : ''}`} style={{ width: a.taille, height: a.taille, fontSize: a.taille * 0.36 }}>
                {a.vide ? '?' : a.t.length > 2 ? a.t.slice(0, 2) : a.t}
              </span>
              <span className="ds-petit ds-dim">{a.vide ? 'image absente' : `${a.taille}px`}</span>
              {a.vide && <Etat ton="err">aucun repli</Etat>}
            </div>
          ))}
        </div>
      </Bloc>

      <div className="ds-duo">
        <Bloc titre="Lecteur — ce qui existe" sous="La position, la lecture, la durée. Pas de forme d’onde.">
          <div className="ds-player">
            <div className="ds-player-vignette" aria-hidden>♫</div>
            <div className="ds-player-corps">
              <div className="ds-player-titre">Entrée de la mariée</div>
              <div className="ds-player-sous ds-dim ds-petit">Pachelbel · 4:12</div>
              <div className="ds-player-barre">
                <span className="ds-player-rempli" style={{ width: `${position}%` }} />
              </div>
              <input
                type="range" min={0} max={100} value={position}
                onChange={(e) => setPosition(Number(e.target.value))}
                className="ds-range ds-player-range" aria-label="Position de lecture"
                aria-valuetext={`${position} %`}
              />
            </div>
            <button className="ds-btn-icone" onClick={() => setLecture(!lecture)} aria-label={lecture ? 'Pause' : 'Lecture'}>
              {lecture ? '❚❚' : '▶'}
            </button>
          </div>
          <Regle>Le lecteur a une position accessible au clavier. Il n’a pas de forme d’onde : c’est une proposition, pas un manque caché.</Regle>
        </Bloc>

        <Bloc titre="Forme d’onde — proposition" sous="Montrée comme proposition, jamais comme fonctionnalité. Aucun moteur n’est ajouté.">
          <div className="ds-onde" aria-hidden>
            {Array.from({ length: 64 }).map((_, i) => {
              const h = 8 + Math.abs(Math.sin(i * 0.7) * 26) + Math.abs(Math.cos(i * 0.31) * 12);
              const actif = i / 64 < position / 100;
              return <span key={i} className={`ds-onde-barre ${actif ? 'on' : ''}`} style={{ height: h }} />;
            })}
          </div>
          <div className="ds-onde-legende">
            <Etat ton="info">proposition</Etat>
            <span className="ds-petit ds-dim">Une forme d’onde dit où l’on est dans le son mieux qu’un trait.</span>
          </div>
        </Bloc>
      </div>

      <Bloc titre="Import, export, recadrage, partage" sous="Ce qui existe et ce qui manque, sans flatterie." large>
        <div className="ds-medias-grille">
          {[
            { nom: 'Import de fichier', statut: 'existe', note: 'Limite de 3 Mo annoncée après l’échec, pas avant. À corriger : dire la limite avant le geste.' },
            { nom: 'Export JSON / ICS', statut: 'existe', note: 'Fonctionne, couvert par les vérifications. C’est la fonction la plus fiable du dépôt.' },
            { nom: 'Galerie photo', statut: 'partiel', note: 'Bande et grille existent. Ni zoom, ni légende, ni navigation clavier.' },
            { nom: 'Recadrage', statut: 'proposition', note: 'N’existe pas. Indispensable pour des portraits venus de téléphones.' },
            { nom: 'Partage', statut: 'partiel', note: 'L’interface existe ; aucune permission n’est vérifiée côté serveur. À traiter avec Supabase.' },
            { nom: 'Vidéo', statut: 'proposition', note: 'La bande-annonce compose une séquence, mais aucun lecteur vidéo natif n’est monté.' },
          ].map((m) => (
            <div key={m.nom} className="ds-media-carte">
              <div className="ds-media-tete">
                <span className="ds-media-nom">{m.nom}</span>
                <Etat ton={m.statut === 'existe' ? 'ok' : m.statut === 'partiel' ? 'warn' : 'info'}>{m.statut}</Etat>
              </div>
              <p className="ds-petit ds-dim">{m.note}</p>
            </div>
          ))}
        </div>
      </Bloc>

      <Bloc titre="La fiche de chaque média" sous="Une proposition n’est pas un composant : elle n’a ni source, ni occurrences, ni test. La fiche le dit." large>
        <div className="ds-fiches">{composants.map((c) => <FicheComposant key={c.id} c={c} />)}</div>
      </Bloc>
    </Famille>
  );
}
