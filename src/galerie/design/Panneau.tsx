/**
 * AIME® — LIVING DESIGN SYSTEM / LE PANNEAU
 * -----------------------------------------
 * La barre flottante inférieure. C'est le centre de contrôle du système, et
 * il doit tenir sur une seule rangée qu'on n'a pas besoin de lire : un
 * sélecteur de portée, dix catégories, trois actions irréversibles-mais-
 * annulables. Le reste s'ouvre au-dessus, dans une feuille.
 *
 * CE QUI CHANGE PAR RAPPORT À LA VERSION PRÉCÉDENTE
 *
 *  - les réglages sont GROUPÉS (dix catégories) et repliés par défaut, sauf
 *    ceux qu'on vient d'ouvrir : une barre de vingt curseurs ne se lit pas ;
 *  - chaque réglage peut s'appliquer à trois portées, et l'interface montre
 *    si la valeur est HÉRITÉE ou une EXCEPTION, avec le retour à l'origine ;
 *  - l'univers (Jour / Nuit / Monochrome) a son propre interrupteur, hors
 *    des catégories : c'est le geste le plus fréquent, il ne doit pas être
 *    enterré.
 *
 * Le panneau ne décide rien : il lit `moteur` et le modifie. Toute la
 * logique de cascade est dans `moteur.ts`, testable sans DOM.
 */

import { useMemo, useState } from 'react';
import {
  CATEGORIES, FAMILLES_OBJETS, OBJETS, OBJET_PAR_ID, SURR_LABELS,
  resoudre, accentEffectif, encreEffective,
  type CategorieId, type Moteur, type Portee, type Resolu,
} from './moteur';
import {
  FAMILLES_TYPO, ECHELLES_TYPO, UNIVERS_INFO, contraste, corrigerContraste,
  type Univers, type EchelleId,
} from './univers';
import { Curseur, Segmente, Interrupteur, Etat } from './Controles';

/* ------------------------------------------------------------- la coquille */

export interface PanneauProps {
  moteur: Moteur;
  ouvert: boolean;
  onOuvrir: (v: boolean) => void;
  /** Réglages de la V1 : la page entière reste inchangée si on n'y touche pas. */
  actif: boolean;
  onActif: (v: boolean) => void;
}

export function Panneau({ moteur, ouvert, onOuvrir, actif, onActif }: PanneauProps) {
  const [portee, setPortee] = useState<Portee>('global');
  const [familleSelect, setFamilleSelect] = useState<string>('boutons');
  const [objetSelect, setObjetSelect] = useState<string>('bouton-primaire');
  const [categorie, setCategorie] = useState<CategorieId | null>('typographie');
  const g = moteur.etat.global;

  const cible = portee === 'famille' ? familleSelect : portee === 'local' ? objetSelect : 'global';
  const valeurs = useMemo(
    () => resoudre(
      moteur.etat,
      portee === 'local' ? (objetSelect as never) : undefined,
      portee === 'famille' ? (familleSelect as never) : undefined,
    ),
    [moteur.etat, portee, objetSelect, familleSelect],
  );

  /** Lit une valeur surréglable à la portée courante, avec sa provenance. */
  /* Le nommage diffère volontairement entre les deux mondes : les curseurs
     GLOBAUX parlent de « rayon bouton », « rayon carte » (quatre réglages
     distincts) ; la SURCHARGE parle de « rayon », une seule décision posée
     sur un groupe. C'est `lireSurcharge` qui fait la correspondance. */
  const lireSurcharge = (cle: keyof Resolu) => {
    const p = valeurs.provenance.find((x) => x.cle === cle);
    return { valeur: valeurs.valeur[cle], provenance: p };
  };
  const lire = lireSurcharge;

  return (
    <>
      {/* ------------------------------------------ l'interrupteur d'univers */}
      <InterrupteurUnivers
        univers={g.univers}
        onChange={(u) => moteur.reglerGlobal('univers', u)}
        actif={actif}
        onActif={onActif}
      />

      {/* --------------------------------------------------- la feuille haute */}
      {ouvert && (
        <section className="pf-feuille" aria-label="Réglages du système">
          <header className="pf-feuille-tete">
            <div>
              <div className="pf-kicker">Le centre de contrôle</div>
              <h2 className="pf-titre">Une source. Plusieurs expressions.</h2>
            </div>
            <div className="pf-feuille-actions">
              <button className="pf-btn" onClick={moteur.annuler} disabled={!moteur.peutAnnuler} title="Annuler le dernier réglage">↶ Annuler</button>
              <button className="pf-btn" onClick={moteur.retablir} disabled={!moteur.peutRetablir} title="Rétablir">↷ Rétablir</button>
              <button className="pf-btn pf-btn-danger" onClick={() => moteur.reinitialiser('tout')}>Réinitialiser</button>
              <button className="pf-fermer" onClick={() => onOuvrir(false)} aria-label="Fermer les réglages">✕</button>
            </div>
          </header>

          {/* ------------------------------------------------ barre de portée */}
          <div className="pf-portees" role="radiogroup" aria-label="Portée des réglages">
            {(['global', 'famille', 'local'] as const).map((p) => (
              <button
                key={p}
                role="radio"
                aria-checked={portee === p}
                className={`pf-portee ${portee === p ? 'on' : ''}`}
                onClick={() => setPortee(p)}
              >
                <span className="pf-portee-nom">{p === 'global' ? 'Global' : p === 'famille' ? 'Famille' : 'Local'}</span>
                <span className="pf-portee-sous">
                  {p === 'global' ? 'toutes les compositions' : p === 'famille' ? 'tous les composants de même nature' : 'l’objet sélectionné'}
                </span>
              </button>
            ))}

            {portee === 'famille' && (
              <label className="pf-cible">
                <span>Famille</span>
                <select value={familleSelect} onChange={(e) => setFamilleSelect(e.target.value)}>
                  {FAMILLES_OBJETS.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
                </select>
              </label>
            )}
            {portee === 'local' && (
              <label className="pf-cible">
                <span>Objet</span>
                <select value={objetSelect} onChange={(e) => setObjetSelect(e.target.value)}>
                  {OBJETS.map((o) => <option key={o.id} value={o.id}>{o.nom}</option>)}
                </select>
              </label>
            )}
          </div>

          <div className="pf-corps">
            {/* --------------------------------------------- liste catégories */}
            <nav className="pf-categories" aria-label="Catégories de réglages">
              {CATEGORIES.map((c) => {
                const nb = compterExceptions(moteur, c.id);
                return (
                  <button
                    key={c.id}
                    className={`pf-categorie ${categorie === c.id ? 'on' : ''}`}
                    aria-expanded={categorie === c.id}
                    onClick={() => setCategorie(categorie === c.id ? null : c.id)}
                  >
                    <span className="pf-categorie-glyphe" aria-hidden>{c.glyphe}</span>
                    <span className="pf-categorie-nom">{c.nom}</span>
                    {nb > 0 && <span className="pf-categorie-badge" title={`${nb} réglage(s) hors valeur d’origine`}>{nb}</span>}
                    <span className="pf-categorie-chevron" aria-hidden>›</span>
                  </button>
                );
              })}
              <div className="pf-legende">
                <span><i className="pf-pastille pf-pastille-defaut" /> héritée</span>
                <span><i className="pf-pastille pf-pastille-exc" /> exception</span>
                <span>{moteur.nbExceptions} exception(s) au total</span>
              </div>
            </nav>

            {/* ----------------------------------------------- le corps du réglage */}
            <div className="pf-reglages">
              {!categorie && (
                <p className="pf-vide">Choisissez une catégorie. Chaque réglage est appliqué en direct ; rien n’est écrit avant que vous le demandiez.</p>
              )}

              {categorie === 'univers' && <CatUnivers moteur={moteur} />}
              {categorie === 'typographie' && (
                <CatTypographie moteur={moteur} portee={portee} cible={cible} lire={lire} />
              )}
              {categorie === 'couleurs' && (
                <CatCouleurs moteur={moteur} portee={portee} cible={cible} lire={lire} />
              )}
              {categorie === 'espacements' && (
                <CatSimple moteur={moteur} portee={portee} cible={cible} lire={lire}
                  titre="Espacements" effet={CATEGORIES.find((c) => c.id === 'espacements')!.effet}
                  reglages={[{ cle: 'espacement', global: 'espacement' }]} />
              )}
              {categorie === 'rayons' && (
                <CatRayons moteur={moteur} portee={portee} cible={cible} lire={lire} />
              )}
              {categorie === 'bordures' && (
                <CatSimple moteur={moteur} portee={portee} cible={cible} lire={lire}
                  titre="Bordures" effet={CATEGORIES.find((c) => c.id === 'bordures')!.effet}
                  reglages={[{ cle: 'bordure', global: 'bordure' }]} />
              )}
              {categorie === 'ombres' && (
                <CatSimple moteur={moteur} portee={portee} cible={cible} lire={lire}
                  titre="Ombres" effet={CATEGORIES.find((c) => c.id === 'ombres')!.effet}
                  reglages={[{ cle: 'ombre', global: 'ombre' }]} />
              )}
              {categorie === 'densite' && (
                <CatSimple moteur={moteur} portee={portee} cible={cible} lire={lire}
                  titre="Densité" effet={CATEGORIES.find((c) => c.id === 'densite')!.effet}
                  reglages={[{ cle: 'densite', global: 'densite' }]} />
              )}
              {categorie === 'icones' && (
                <CatSimple moteur={moteur} portee={portee} cible={cible} lire={lire}
                  titre="Icônes" effet={CATEGORIES.find((c) => c.id === 'icones')!.effet}
                  reglages={[{ cle: 'taille', global: 'icone', facteur: 1 }]} />
              )}
              {categorie === 'animations' && <CatAnimations moteur={moteur} />}
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------- la barre inférieure */}
      <div className={`pf-barre ${actif ? 'pf-barre-active' : ''}`} role="toolbar" aria-label="Barre du Design System">
        <button
          className="pf-poignee"
          onClick={() => onOuvrir(!ouvert)}
          aria-expanded={ouvert}
          aria-controls="panneau-design"
        >
          <span className="pf-etoile" aria-hidden>✦</span>
          <span>{ouvert ? 'Fermer' : 'Contrôler'}</span>
          <span className="pf-poignee-caret" aria-hidden>{ouvert ? '▾' : '▴'}</span>
        </button>

        <span className="pf-sep" aria-hidden />

        <div className="pf-raccourcis">
          {CATEGORIES.slice(1, 6).map((c) => (
            <button
              key={c.id}
              className={`pf-raccourci ${ouvert && categorie === c.id ? 'on' : ''}`}
              onClick={() => { onOuvrir(true); setCategorie(c.id); }}
              title={c.effet}
            >
              <span aria-hidden>{c.glyphe}</span> {c.nom}
            </button>
          ))}
        </div>

        <span className="pf-sep" aria-hidden />

        <div className="pf-mode">
          <span className="pf-mode-nom">Univers</span>
          <Segmente<Univers>
            label="univers-rapide"
            options={[{ id: 'jour', nom: 'Jour' }, { id: 'nuit', nom: 'Nuit' }, { id: 'monochrome', nom: 'Mono' }]}
            valeur={g.univers}
            onChange={(u) => moteur.reglerGlobal('univers', u)}
          />
        </div>

        <span className="pf-sep" aria-hidden />

        <label className="pf-interrupteur-moteur">
          <span className="pf-mode-nom">Appliquer</span>
          <button
            type="button"
            role="switch"
            aria-checked={actif}
            className={`pf-switch ${actif ? 'on' : ''}`}
            onClick={() => onActif(!actif)}
            aria-label={actif ? 'Désactiver les réglages' : 'Activer les réglages sur la planche'}
          >
            <span className="pf-switch-bille" />
          </button>
        </label>

        <span className="pf-etat" role="status">
          {actif ? `${moteur.nbExceptions} exception(s)` : 'valeurs d’origine'}
        </span>
      </div>
    </>
  );
}

/* ══════════════════════════════════════ l'interrupteur d'univers (Dabbit) */

/**
 * L'interrupteur flottant, à droite, au-dessus de la barre. Deux positions
 * seulement, une étoile qui traverse : c'est le geste signature, il doit se
 * comprendre sans libellé. Le monochrome est une troisième position, plus
 * discrète, parce qu'il sert rarement.
 */
function InterrupteurUnivers({ univers, onChange, actif, onActif }: {
  univers: Univers; onChange: (u: Univers) => void; actif: boolean; onActif: (v: boolean) => void;
}) {
  const info = UNIVERS_INFO[univers];
  return (
    <div className="pf-univers" role="group" aria-label="Univers visuel" data-univers={univers}>
      <button
        className="pf-univers-bouton"
        onClick={() => onChange(univers === 'jour' ? 'nuit' : 'jour')}
        aria-label={`Passer en univers ${univers === 'jour' ? 'Nuit' : 'Jour'}`}
      >
        <span className={`pf-univers-piste pf-univers-piste-${univers}`} aria-hidden>
          <span className="pf-univers-astre">{univers === 'jour' ? '☀' : '☾'}</span>
          <span className="pf-univers-bille" />
        </span>
        <span className="pf-univers-nom">{info.nom}</span>
      </button>
      <button
        className={`pf-univers-mono ${univers === 'monochrome' ? 'on' : ''}`}
        onClick={() => onChange(univers === 'monochrome' ? 'nuit' : 'monochrome')}
        aria-pressed={univers === 'monochrome'}
        title="Monochrome — aucune couleur d’accent"
      >
        ◐ Mono
      </button>
      <button
        className={`pf-univers-moteur ${actif ? 'on' : ''}`}
        onClick={() => onActif(!actif)}
        aria-pressed={actif}
        title={actif ? 'Les réglages sont appliqués' : 'La planche affiche ses valeurs d’origine'}
      >
        {actif ? '● en direct' : '○ origine'}
      </button>
    </div>
  );
}

/* ══════════════════════════════════════════════════ les blocs de catégorie */

/** Le cadre commun : un titre, l'effet réel, les contrôles. */
function Cadre({ titre, effet, portee, children }: {
  titre: string; effet: string; portee?: Portee; children: React.ReactNode;
}) {
  return (
    <section className="pf-cat">
      <header className="pf-cat-tete">
        <h3 className="pf-cat-titre">{titre}</h3>
        {portee && (
          <span className={`pf-badge pf-badge-${portee}`}>
            {portee === 'global' ? 'global' : portee === 'famille' ? 'famille' : 'local'}
          </span>
        )}
      </header>
      <p className="pf-cat-effet">{effet}</p>
      {children}
    </section>
  );
}

/**
 * La ligne d'un réglage surréglable. Elle porte trois informations que la
 * version précédente n'avait pas : la valeur effectivement appliquée, son
 * ORIGINE (héritée, exception, défaut), et le moyen d'y renoncer.
 */
function ReglageLigne({ moteur, portee, cible, cle, nom, unite, min, max, pas, lire }: {
  moteur: Moteur; portee: Portee; cible: string;
  cle: keyof Resolu; nom: string; unite: string; min: number; max: number; pas: number;
  lire: (cle: keyof Resolu) => { valeur: number | string; provenance?: { origine: string; heritee?: number | string; usine: number | string } };
}) {
  const { valeur, provenance } = lire(cle);
  /* Une surcharge posée à la portée courante est TOUJOURS une exception,
     même si sa valeur égale celle du global : ce qui compte est qu'elle soit
     figée ici. C'est cette nuance que le badge doit dire. */
  const posee = portee !== 'global' && provenance?.origine === portee;
  const heritee = portee !== 'global' && !posee;
  const origine = heritee ? 'herite' : 'exception';

  return (
    <div className={`pf-reglage pf-reglage-${origine}`}>
      <div className="pf-reglage-tete">
        <span className="pf-reglage-nom">{nom}</span>
        <span className={`pf-origine pf-origine-${posee ? 'exc' : 'herite'}`}>
          {posee ? (portee === 'famille' ? 'exception de famille' : 'exception locale') : 'héritée'}
        </span>
        {heritee && (
          <span className="pf-heritee ds-mono">valeur héritée</span>
        )}
        {posee && (
          <button className="pf-revenir" onClick={() => moteur.heriter(portee, cible, cle as never)}>
            ↩ revenir à l’héritage
          </button>
        )}
      </div>
      <Curseur
        label=""
        valeur={Number(valeur)}
        min={min}
        max={max}
        pas={pas}
        unite={unite}
        defaut={Number(provenance?.usine ?? valeur)}
        onChange={(v) => moteur.surcharger(portee, cible, cle as never, v)}
        aide={portee === 'global' ? undefined : 'Double-clic : valeur d’origine'}
      />
    </div>
  );
}

/* ------------------------------------------------------------- les onglets */

function CatUnivers({ moteur }: { moteur: Moteur }) {
  const courant = moteur.etat.global.univers;
  return (
    <Cadre titre="Univers" effet="Trois jeux complets de couleurs. Ce n’est pas un filtre : chaque univers fournit ses surfaces, ses filets et ses encres.">
      <div className="pf-univers-grille">
        {(['jour', 'nuit', 'monochrome'] as const).map((u) => {
          const info = UNIVERS_INFO[u];
          return (
            <button
              key={u}
              className={`pf-univers-case pf-univers-case-${u} ${courant === u ? 'on' : ''}`}
              aria-pressed={courant === u}
              onClick={() => moteur.reglerGlobal('univers', u)}
            >
              <span className={`pf-univers-echantillon pf-univers-echantillon-${u}`} aria-hidden>
                <i /><i /><i />
              </span>
              <span className="pf-univers-case-nom">{info.nom}</span>
              <span className="pf-univers-case-sous">{info.sous}</span>
              <span className="pf-univers-case-desc">{info.description}</span>
            </button>
          );
        })}
      </div>
      <p className="pf-note">
        Le monochrome existe pour une raison précise : si la planche ne tient pas debout sans couleur,
        c’est la typographie et l’espace qui sont en cause, pas la palette.
      </p>
    </Cadre>
  );
}

function CatTypographie({ moteur, portee, cible, lire }: {
  moteur: Moteur; portee: Portee; cible: string; lire: (c: keyof Resolu) => { valeur: number | string; provenance?: { origine: string; heritee?: number | string; usine: number | string } };
}) {
  const g = moteur.etat.global;
  return (
    <Cadre titre="Typographie" effet="Trois familles, deux graisses, une échelle, un interlignage. Tout se propage : les specimens en bas de la planche et chaque titre de chaque famille." portee={portee}>
      <div className="pf-deux">
        <label className="pf-selecteur">
          <span className="pf-selecteur-nom">Famille des titres</span>
          <select value={g.policeTitre} onChange={(e) => moteur.reglerGlobal('policeTitre', e.target.value)}>
            {FAMILLES_TYPO.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
          </select>
          <span className="pf-apercu" style={{ fontFamily: FAMILLES_TYPO.find((f) => f.id === g.policeTitre)!.pile, fontWeight: g.graisseTitre }}>
            Du chaos à l’harmonie
          </span>
        </label>
        <label className="pf-selecteur">
          <span className="pf-selecteur-nom">Famille du texte</span>
          <select value={g.policeTexte} onChange={(e) => moteur.reglerGlobal('policeTexte', e.target.value)}>
            {FAMILLES_TYPO.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
          </select>
          <span className="pf-apercu" style={{ fontFamily: FAMILLES_TYPO.find((f) => f.id === g.policeTexte)!.pile, fontWeight: g.graisseTexte }}>
            Les textes techniques restent lisibles.
          </span>
        </label>
        <label className="pf-selecteur">
          <span className="pf-selecteur-nom">Famille éditoriale</span>
          <select value={g.policeEditoriale} onChange={(e) => moteur.reglerGlobal('policeEditoriale', e.target.value)}>
            {FAMILLES_TYPO.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
          </select>
          <span className="pf-apercu" style={{ fontFamily: FAMILLES_TYPO.find((f) => f.id === g.policeEditoriale)!.pile }}>
            « Une source. Plusieurs expressions. »
          </span>
        </label>
        <label className="pf-selecteur">
          <span className="pf-selecteur-nom">Échelle typographique</span>
          <select value={g.echelle} onChange={(e) => moteur.reglerGlobal('echelle', e.target.value as EchelleId)}>
            {ECHELLES_TYPO.map((e) => <option key={e.id} value={e.id}>{e.nom} — ×{e.ratio}</option>)}
          </select>
          <span className="pf-apercu pf-apercu-echelle">
            {[1, 0, 1, 2, 3].map((c, i) => (
              <i key={i} style={{ fontSize: `${0.62 * Math.pow(ECHELLES_TYPO.find((e) => e.id === g.echelle)!.ratio, c + i * 0.4)}rem` }}>Aa</i>
            ))}
          </span>
        </label>
      </div>

      <div className="pf-ligne-curseurs">
        <Curseur label="Graisse des titres" valeur={g.graisseTitre} min={200} max={800} pas={100}
          onChange={(v) => moteur.reglerGlobal('graisseTitre', v)} defaut={300} />
        <Curseur label="Graisse du texte" valeur={g.graisseTexte} min={200} max={800} pas={100}
          onChange={(v) => moteur.reglerGlobal('graisseTexte', v)} defaut={400} />
        <Curseur label="Interlignage" valeur={g.interlignage} min={1.2} max={2} pas={0.05} unite="×"
          onChange={(v) => moteur.reglerGlobal('interlignage', v)} defaut={1.55} />
        <Curseur label="Interlettrage" valeur={g.interlettrage} min={-0.04} max={0.14} pas={0.005} unite="em"
          onChange={(v) => moteur.reglerGlobal('interlettrage', v)} defaut={0} />
      </div>

      <div className="pf-specimen">
        <div className="pf-specimen-titre">Aa — Tournez la graisse, l’échelle et l’interlignage.</div>
        <div className="pf-specimen-corps">
          Le corps de base ne bouge pas : c’est autour de lui que l’échelle se déploie. Un texte technique
          à 62 % de la taille de base doit rester lisible — sinon ce n’est pas une échelle, c’est un dégradé.
        </div>
        <div className="pf-specimen-micro">MENTION TECHNIQUE · 0.66rem · INTERLETTRAGE LARGE · LISIBLE</div>
      </div>

      {portee !== 'global' && (
        <div className="pf-surcharges">
          <p className="pf-surcharges-titre">Sur cette portée seulement :</p>
          <ReglageLigne moteur={moteur} portee={portee} cible={cible} cle="graisse" nom="Graisse" unite="" min={200} max={800} pas={100} lire={lire} />
          <ReglageLigne moteur={moteur} portee={portee} cible={cible} cle="taille" nom="Taille de texte" unite="rem" min={0.7} max={2} pas={0.05} lire={lire} />
        </div>
      )}
    </Cadre>
  );
}

function CatCouleurs({ moteur, portee, cible, lire }: {
  moteur: Moteur; portee: Portee; cible: string; lire: (c: keyof Resolu) => { valeur: number | string; provenance?: { origine: string; heritee?: number | string; usine: number | string } };
}) {
  const g = moteur.etat.global;
  const accent = accentEffectif(moteur.etat);
  const encre = encreEffective(moteur.etat);
  const fond = jeuDeLocal(g.univers).bg;
  const ratio = contraste(accent, fond);
  const correction = corrigerContraste(accent, fond, 4.5);

  return (
    <Cadre titre="Couleurs et chroma" effet="L’accent, l’encre et la saturation globale. Le contraste est recalculé à chaque frappe, et une correction accessible est proposée avant toute validation." portee={portee}>
      <div className="pf-couleurs">
        <label className="pf-couleur">
          <span className="pf-couleur-nom">Accent</span>
          <input type="color" value={accent} onChange={(e) => moteur.reglerGlobal('accent', e.target.value)} aria-label="Couleur d’accent" />
          <span className="pf-couleur-val ds-mono">{accent.toUpperCase()}</span>
          {g.accent === null && <span className="pf-couleur-herite">de l’univers</span>}
        </label>
        <label className="pf-couleur">
          <span className="pf-couleur-nom">Encre</span>
          <input type="color" value={encre} onChange={(e) => moteur.reglerGlobal('encre', e.target.value)} aria-label="Couleur d’encre" />
          <span className="pf-couleur-val ds-mono">{encre.toUpperCase()}</span>
          {g.encre === null && <span className="pf-couleur-herite">de l’univers</span>}
        </label>
      </div>

      <Curseur label="Chroma — saturation de l’accent" valeur={g.chroma} min={0} max={100} pas={1} unite="%"
        onChange={(v) => moteur.reglerGlobal('chroma', v)} defaut={100}
        aide="Le chroma agit sur l’accent, jamais sur les images : une photo de famille ne perd pas ses couleurs parce qu’un curseur de charte a baissé." />

      {/* ---------------- le contrôle de contraste, en direct */}
      <div className={`pf-contraste ${ratio >= 4.5 ? 'ok' : 'ko'}`}>
        <div className="pf-contraste-tete">
          <span>Accent sur le fond</span>
          <span className="pf-contraste-ratio">{ratio.toFixed(2)}:1</span>
          <Etat ton={ratio >= 4.5 ? 'ok' : 'err'}>{ratio >= 4.5 ? 'conforme AA' : 'sous le seuil'}</Etat>
        </div>
        <div className="pf-contraste-barre" style={{ background: fond }} aria-hidden>
          <span style={{ background: accent }} />
          <b style={{ color: fond, background: accent }}>Aa</b>
        </div>
        {ratio < 4.5 && (
          <div className="pf-contraste-correction">
            <p>
              Cette teinte ne peut pas porter du texte sur ce fond. <strong>Proposition</strong> : la même teinte,
              éclaircie juste assez — le contraste passe à <strong>{correction.ratio.toFixed(2)}:1</strong>, la teinte est conservée.
            </p>
            <div className="pf-contraste-choix">
              <span className="pf-swatch" style={{ background: accent }} title={accent} />
              <span className="pf-swatch-texte ds-mono">{accent.toUpperCase()}</span>
              <span aria-hidden>→</span>
              <span className="pf-swatch" style={{ background: correction.corrige }} title={correction.corrige} />
              <span className="pf-swatch-texte ds-mono">{correction.corrige.toUpperCase()}</span>
              <button className="pf-btn" onClick={() => moteur.reglerGlobal('accent', correction.corrige)}>
                Appliquer la correction
              </button>
              <button className="pf-btn pf-btn-nu" onClick={() => { /* on garde : c'est un choix, pas une erreur */ }}>
                Garder ma couleur
              </button>
            </div>
            {!correction.atteint && (
              <p className="pf-note">
                Aucune variation de cette teinte n’atteint 4.5:1 sur ce fond. Le maximum trouvé est
                {correction.ratio.toFixed(2)}:1 — il faudrait changer la teinte, pas la luminosité.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Les cinq états interactifs, vérifiés avec la couleur courante */}
      <EtatsContrastes accent={accent} fond={fond} encre={encre} />

      {portee !== 'global' && (
        <div className="pf-surcharges">
          <ReglageLigne moteur={moteur} portee={portee} cible={cible} cle="accent" nom="Accent" unite="" min={0} max={0} pas={0} lire={lire} />
        </div>
      )}
    </Cadre>
  );
}

/** Les cinq états interactifs, mesurés avec la couleur choisie. */
function EtatsContrastes({ accent, fond, encre }: { accent: string; fond: string; encre: string }) {
  const etats = [
    { nom: 'repos', teinte: encre, sur: fond },
    { nom: 'survol', teinte: encre, sur: melange(fond, encre, 0.08) },
    { nom: 'focus', teinte: accent, sur: fond },
    { nom: 'actif', teinte: encre, sur: melange(fond, encre, 0.14) },
    { nom: 'désactivé', teinte: melange(fond, encre, 0.46), sur: fond },
    { nom: 'sélectionné', teinte: fond, sur: encre },
  ];
  return (
    <div className="pf-etats">
      <p className="pf-surcharges-titre">Les six états, mesurés à chaque réglage :</p>
      <div className="pf-etats-grille">
        {etats.map((e) => {
          const r = contraste(e.teinte, e.sur);
          return (
            <div key={e.nom} className="pf-etat-case">
              <span className="pf-etat-exemple" style={{ background: e.sur, color: e.teinte }}>Aa</span>
              <span className="pf-etat-nom">{e.nom}</span>
              <span className={`pf-etat-ratio ${r >= 4.5 ? 'ok' : r >= 3 ? 'limite' : 'ko'}`}>{r.toFixed(2)}:1</span>
            </div>
          );
        })}
      </div>
      {(() => {
        /* Le système se juge lui-même : si un état tombe sous son seuil, il
           le dit ici, avec le chiffre. Un état mesuré à 2.7:1 et affiché sans
           commentaire serait pire qu'un état non mesuré. */
        const faibles = etats
          .map((e) => ({ ...e, r: contraste(e.teinte, e.sur) }))
          .filter((e) => e.r < (e.nom === 'désactivé' ? 3 : 4.5));
        return faibles.length === 0 ? (
          <p className="pf-note">
            Aucun texte invisible : le désactivé reste lisible au-dessus de 3:1 (norme des composants
            désactivés), le sélectionné inverse encre et fond.
          </p>
        ) : (
          <p className="pf-note pf-note-ko">
            <strong>{faibles.length} état(s) sous le seuil.</strong>{' '}
            {faibles.map((f) => `${f.nom} à ${f.r.toFixed(2)}:1`).join(', ')}.
            Éclaircissez l’encre, ou choisissez une correction ci-dessus : le système ne valide pas
            une combinaison qu’il mesure comme illisible.
          </p>
        );
      })()}
    </div>
  );
}

function CatRayons({ moteur, portee, cible, lire }: {
  moteur: Moteur; portee: Portee; cible: string; lire: (c: keyof Resolu) => { valeur: number | string; provenance?: { origine: string; heritee?: number | string; usine: number | string } };
}) {
  const g = moteur.etat.global;
  return (
    <Cadre titre="Rayons" effet="Quatre rayons, pas douze. Chacun a un usage et un seul : bouton, carte, champ, pilule. C’est ce qui met fin aux boutons demi-cercle." portee={portee}>
      <div className="pf-ligne-curseurs">
        <Curseur label="Bouton" valeur={g.rayonBouton} min={0} max={24} pas={1} unite="px" onChange={(v) => moteur.reglerGlobal('rayonBouton', v)} defaut={2} />
        <Curseur label="Carte" valeur={g.rayonCarte} min={0} max={32} pas={1} unite="px" onChange={(v) => moteur.reglerGlobal('rayonCarte', v)} defaut={4} />
        <Curseur label="Champ" valeur={g.rayonChamp} min={0} max={24} pas={1} unite="px" onChange={(v) => moteur.reglerGlobal('rayonChamp', v)} defaut={3} />
        <Curseur label="Pilule" valeur={g.rayonPilule} min={0} max={999} pas={1} unite="px" onChange={(v) => moteur.reglerGlobal('rayonPilule', v)} defaut={999} />
      </div>
      <div className="pf-rayons-apercu">
        {[
          { nom: 'bouton', v: g.rayonBouton },
          { nom: 'carte', v: g.rayonCarte },
          { nom: 'champ', v: g.rayonChamp },
          { nom: 'pilule', v: g.rayonPilule },
        ].map((r) => (
          <div key={r.nom} className="pf-rayon-case" style={{ borderRadius: r.v >= 99 ? 999 : r.v }}>
            <span>{r.nom}</span>
            <span className="ds-mono">{r.v >= 99 ? '999' : r.v}px</span>
          </div>
        ))}
      </div>
      {portee !== 'global' && (
        <div className="pf-surcharges">
          <ReglageLigne moteur={moteur} portee={portee} cible={cible} cle="rayon" nom="Rayon" unite="px" min={0} max={999} pas={1} lire={lire} />
        </div>
      )}
    </Cadre>
  );
}

function CatAnimations({ moteur }: { moteur: Moteur }) {
  const g = moteur.etat.global;
  return (
    <Cadre titre="Animations" effet="Une seule durée pour tous les mouvements. À zéro, tout répond instantanément — c’est un choix, pas une dégradation.">
      <Curseur label="Durée des transitions" valeur={g.duree} min={0} max={600} pas={10} unite="ms"
        onChange={(v) => moteur.reglerGlobal('duree', v)} defaut={150}
        aide="150 ms dit « ceci répond ». 600 ms dit « ceci prend forme ». Au-delà, l’interface fait attendre." />
      <div className="pf-durees">
        {[150, 300, 600].map((d) => (
          <div key={d} className="pf-duree-case">
            <span className="ds-mono ds-petit">{d} ms</span>
            <span className="pf-duree-piste"><i style={{ animationDuration: `${g.duree}ms` }} /></span>
          </div>
        ))}
      </div>
      <p className="pf-note">
        La préférence système <code>prefers-reduced-motion</code> reste respectée : elle passe avant ce réglage,
        toujours. Un système qui ignore cette préférence n’est pas un système, c’est une animation.
      </p>
    </Cadre>
  );
}

/** Un bloc de réglage simple : une liste de curseurs liés à une variable. */
function CatSimple({ moteur, portee, cible, lire, titre, effet, reglages }: {
  moteur: Moteur; portee: Portee; cible: string;
  lire: (c: keyof Resolu) => { valeur: number | string; provenance?: { origine: string; heritee?: number | string; usine: number | string } };
  titre: string; effet: string;
  reglages: { cle: keyof Resolu; global: 'espacement' | 'bordure' | 'ombre' | 'densite' | 'icone'; facteur?: number }[];
}) {
  const infos: Record<string, { nom: string; min: number; max: number; pas: number; unite: string }> = {
    espacement: { nom: 'Multiplicateur d’espacement', min: 60, max: 160, pas: 1, unite: '%' },
    bordure: { nom: 'Épaisseur du filet', min: 0, max: 4, pas: 0.5, unite: 'px' },
    ombre: { nom: 'Intensité des ombres', min: 0, max: 200, pas: 5, unite: '%' },
    densite: { nom: 'Densité des contrôles', min: 70, max: 140, pas: 1, unite: '%' },
    icone: { nom: 'Taille des icônes', min: 60, max: 160, pas: 1, unite: '%' },
  };
  return (
    <Cadre titre={titre} effet={effet} portee={portee}>
      {reglages.map((r) => {
        const i = infos[r.global];
        const valeurGlobale = moteur.etat.global[r.global];
        return portee === 'global' ? (
          <Curseur key={r.global} label={i.nom} valeur={valeurGlobale} min={i.min} max={i.max} pas={i.pas} unite={i.unite}
            onChange={(v) => moteur.reglerGlobal(r.global, v)} defaut={GLOBAL_DEFAUT_POUR(r.global)} />
        ) : (
          <ReglageLigne key={r.global} moteur={moteur} portee={portee} cible={cible} cle={r.cle}
            nom={i.nom} unite={i.unite} min={i.min} max={i.max} pas={i.pas} lire={lire} />
        );
      })}
      <p className="pf-note">
        Ce réglage agit sur toutes les compositions à la fois. C’est ce qui le rend crédible : une seule
        valeur, un seul effet, partout.
      </p>
    </Cadre>
  );
}

const GLOBAL_DEFAUT_POUR = (k: 'espacement' | 'bordure' | 'ombre' | 'densite' | 'icone') => ({
  espacement: 100, bordure: 1, ombre: 100, densite: 100, icone: 100,
}[k]);

/* ------------------------------------------------------------- utilitaires */

function compterExceptions(moteur: Moteur, cat: CategorieId): number {
  const cles: Partial<Record<CategorieId, (keyof import('./moteur').Surreglables)[]>> = {
    typographie: ['graisse', 'taille'], rayons: ['rayon'], bordures: ['bordure'],
    espacements: ['espacement'], densite: ['densite'], ombres: ['ombre'], couleurs: ['accent'],
  };
  const c = cles[cat];
  if (!c) return 0;
  let n = 0;
  for (const s of [...Object.values(moteur.etat.familles), ...Object.values(moteur.etat.locaux)]) {
    if (!s) continue;
    n += c.filter((k) => s[k] !== null && s[k] !== undefined).length;
  }
  return n;
}

function jeuDeLocal(u: Univers) {
  /* Petit relais pour éviter d'importer jeuDe dans chaque sous-composant. */
  return u === 'jour'
    ? { bg: '#f7f4ee' }
    : u === 'monochrome'
      ? { bg: '#08080a' }
      : { bg: '#030305' };
}

function melange(a: string, b: string, t: number): string {
  const pa = lirePaire(a), pb = lirePaire(b);
  if (!pa || !pb) return b;
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

function lirePaire(h: string): [number, number, number] | null {
  const s = h.replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(s)) return null;
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}

export { OBJET_PAR_ID };
