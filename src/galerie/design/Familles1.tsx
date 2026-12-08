/**
 * AIME — DESIGN SYSTEM / FAMILLES 01 → 04
 * ----------------------------------------
 * Identité · Couleurs · Typographie · Géométrie.
 *
 * Chaque famille suit le même rythme, pour que l'œil apprenne la page en une
 * seule fois : une intention (ce qu'on doit comprendre), une planche (ce
 * qu'on voit), un écart mesuré (ce qui ne va pas), une règle (ce qu'on en
 * fait). C'est la structure du DSFR — sa rigueur —, mais avec les valeurs
 * d'AIME et sans rien de son identité.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PRIMITIFS_COULEUR, PRIMITIFS_VERRE, TOKENS, TYPOGRAPHIE, TYPO_ECART,
  ESPACEMENTS, GEOMETRIE, MOUVEMENT, MOUVEMENT_REGLES, ECARTS,
  type Token, type Primitive,
} from '../../lib/design';
import { THEMES } from '../../lib/themes';
import { Curseur, Segmente, Etat, Depliant } from './Controles';

/* ═══════════════════════════════════════════════════ outils partagés */

/** En-tête de famille : numéro, titre, objectif. */
export function Famille({ numero, titre, intention, children }: {
  numero: string; titre: string; intention: string; children: React.ReactNode;
}) {
  return (
    <section className="ds-famille" id={`ds-${numero}`} aria-labelledby={`ds-t-${numero}`}>
      <header className="ds-famille-tete">
        <span className="ds-famille-num">{numero}</span>
        <div>
          <h2 id={`ds-t-${numero}`} className="ds-famille-titre">{titre}</h2>
          <p className="ds-famille-intention">{intention}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

/** Un bloc titre + corps, avec un filet. */
export function Bloc({ titre, sous, children, large }: {
  titre: string; sous?: string; children: React.ReactNode; large?: boolean;
}) {
  return (
    <div className={`ds-bloc ${large ? 'large' : ''}`}>
      <div className="ds-bloc-tete">
        <h3 className="ds-bloc-titre">{titre}</h3>
        {sous && <p className="ds-bloc-sous">{sous}</p>}
      </div>
      {children}
    </div>
  );
}

/** La règle tirée d'un constat. Toujours en bas d'un bloc. */
export function Regle({ children }: { children: React.ReactNode }) {
  return (
    <p className="ds-regle">
      <span className="ds-regle-marque" aria-hidden>→</span>
      {children}
    </p>
  );
}

/** Un écart, tel qu'il est mesuré — pas tel qu'on l'imagine. */
export function EcartMesure({ id }: { id: string }) {
  const e = ECARTS.find((x) => x.id === id);
  if (!e) return null;
  return (
    <div className={`ds-ecart ds-grav-${e.gravite}`}>
      <div className="ds-ecart-tete">
        <Etat ton={e.gravite === 'haute' ? 'err' : e.gravite === 'moyenne' ? 'warn' : 'neutre'}>
          {e.gravite}
        </Etat>
        <span className="ds-ecart-resume">{e.resume}</span>
        {e.traite && <Etat ton="ok">traité</Etat>}
      </div>
      <p className="ds-ecart-mesure"><strong>Mesuré :</strong> {e.mesure}</p>
      <p className="ds-ecart-source"><code>{e.fichier}</code></p>
      <p className="ds-ecart-correction"><strong>Correction :</strong> {e.correction}</p>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════ 01 IDENTITÉ */

/** L'étoile ✦ — le signe d'AIME, dessiné ici pour la planche. */
export function Etoile({ taille = 24, className = '' }: { taille?: number; className?: string }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" className={className} aria-hidden focusable="false">
      <path
        d="M12 1.6c.5 4.1 2.3 6.9 5.4 8.4 1.6.8 3.3 1.4 5 2-4.1.5-6.9 2.3-8.4 5.4-.8 1.6-1.4 3.3-2 5-.5-4.1-2.3-6.9-5.4-8.4-1.6-.8-3.3-1.4-5-2 4.1-.5 6.9-2.3 8.4-5.4.8-1.6 1.4-3.3 2-5Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Le mot-symbole : AIME en capitales espacées, sans fioriture. */
export function MotSymbole({ taille = 'clamp(2.4rem, 7vw, 5rem)' }: { taille?: string }) {
  return (
    <div className="ds-marque">
      <span className="ds-marque-mot" style={{ fontSize: taille }}>AIME</span>
      <span className="ds-marque-reg" aria-hidden>®</span>
    </div>
  );
}

export function FamilleIdentite() {
  return (
    <Famille numero="01" titre="Identité" intention="Reconnaître AIME sans lire son nom. Ce qui reste quand tout le reste change.">
      <Bloc titre="Le signe" sous="L’étoile à quatre branches. Elle remplace le + de la pilule : créer n’est pas ajouter, c’est faire apparaître." large>
        <div className="ds-identite">
          <div className="ds-identite-piece ds-identite-grand">
            <Etoile taille={96} />
            <span className="ds-piece-legende">✦ — le signe</span>
          </div>
          <div className="ds-identite-piece">
            <MotSymbole />
            <span className="ds-piece-legende">AIME® — le mot-symbole</span>
          </div>
          <div className="ds-identite-piece">
            <div className="ds-signature">Une source. Plusieurs expressions.<br />Des relations maîtrisées.</div>
            <span className="ds-piece-legende">La signature</span>
          </div>
        </div>
      </Bloc>

      <div className="ds-duo">
        <Bloc titre="Proportions" sous="Quatre tailles, pas davantage. Une seule règle : le signe ne descend jamais sous 16 px.">
          <div className="ds-echelle-signes">
            {[16, 24, 40, 64].map((t) => (
              <div key={t} className="ds-signes-item">
                <Etoile taille={t} />
                <span className="ds-mono ds-dim">{t}px</span>
              </div>
            ))}
          </div>
          <Regle>Le signe est toujours tracé à la même épaisseur optique : sa taille change, sa présence non.</Regle>
        </Bloc>

        <Bloc titre="Iconographie" sous="Une seule famille d’icônes : traits de 18 à 20 px, jamais deux familles dans le même écran.">
          <div className="ds-icones">
            {['cadran', 'anneau', 'personne', 'lieu', 'budget', 'mémoire', 'temps', 'lien'].map((n) => (
              <div key={n} className="ds-icone-pastille">
                <Etoile taille={14} />
                <span>{n}</span>
              </div>
            ))}
          </div>
          <EcartMesure id="signe-plus" />
        </Bloc>
      </div>

      <Bloc titre="Univers graphiques" sous="Six thèmes existants, deux univers. Ce qui bascule, et ce qui ne bascule jamais." large>
        <div className="ds-themes-grille">
          {Object.values(THEMES).map((t) => (
            <div key={t.id} className="ds-theme-carte" style={{ background: t.vars.bg, color: t.vars.fg, borderColor: t.vars.faint }}>
              <div className="ds-theme-apercu">
                <span style={{ background: t.vars.accent }} className="ds-theme-point" />
                <span className="ds-theme-trait" style={{ background: t.vars.fg }} />
                <span className="ds-theme-trait court" style={{ background: t.vars.dim }} />
              </div>
              <div className="ds-theme-nom">{t.label}</div>
              <div className="ds-theme-blurb" style={{ color: t.vars.dim }}>{t.blurb}</div>
              <div className="ds-theme-vars ds-mono" style={{ color: t.vars.dim }}>
                {t.vars.bg} · {t.vars.fg}
              </div>
            </div>
          ))}
        </div>
        <Regle>L’identité ne se joue pas dans la couleur — elle se joue dans le cercle, l’étoile et le silence autour d’eux. Les six thèmes le prouvent : aucun ne ressemble à un autre, tous sont AIME.</Regle>
      </Bloc>
    </Famille>
  );
}

/* ════════════════════════════════════════════════════════════ 02 COULEURS */

function LignePrimitive({ p }: { p: Primitive }) {
  const couleur = /^#[0-9a-f]{3,6}$/i.test(p.valeur);
  return (
    <tr>
      <td><code>--{p.id}</code></td>
      <td>
        <span className="ds-couleur-cellule">
          {couleur && <span className="ds-pastille" style={{ background: p.valeur }} aria-hidden />}
          <code className="ds-mono">{p.valeur}</code>
        </span>
      </td>
      <td className="ds-num">{p.occurrences}</td>
      <td className="ds-dim ds-petit">{p.source}</td>
      <td className="ds-dim ds-petit">{p.note}</td>
    </tr>
  );
}

export function FamilleCouleurs() {
  const [couleurs, setCouleurs] = useState<Record<string, string>>({});
  const enDur = useMemo(() => PRIMITIFS_COULEUR.filter((p) => p.occurrences > 0), []);
  const totalEnDur = useMemo(() => enDur.reduce((n, p) => n + p.occurrences, 0), [enDur]);

  return (
    <Famille numero="02" titre="Couleurs" intention="Savoir quelle couleur choisir sans en inventer une. Ce qui est mesuré est mesuré ; ce qui est codé en dur est nommé.">
      {/* --- le constat d'abord --- */}
      <div className="ds-bandeau-chiffres">
        <div><span className="ds-num-grand">{enDur.length}</span><span className="ds-dim">couleurs sans token</span></div>
        <div><span className="ds-num-grand">{totalEnDur}</span><span className="ds-dim">occurrences en dur</span></div>
        <div><span className="ds-num-grand">{PRIMITIFS_COULEUR.length}</span><span className="ds-dim">couleurs recensées</span></div>
        <div><span className="ds-num-grand">1</span><span className="ds-dim">défaut de contraste bloquant</span></div>
      </div>

      <Bloc titre="Palette primitive" sous="Chaque couleur réellement présente, sa source, son nombre d’occurrences. La colonne « en dur » compte les usages qui n’utilisent aucun token." large>
        <div className="ds-tableau-enveloppe">
          <table className="ds-tableau">
            <thead>
              <tr><th>Nom</th><th>Valeur</th><th className="ds-num">Usages</th><th>Source</th><th>Constat</th></tr>
            </thead>
            <tbody>{PRIMITIFS_COULEUR.map((p) => <LignePrimitive key={p.id} p={p} />)}</tbody>
          </table>
        </div>
        <EcartMesure id="blancs-ivoire" />
      </Bloc>

      <div className="ds-duo">
        <Bloc titre="Surfaces et élévation" sous="Le verre n’a pas besoin de flou pour exister — mais il ne doit jamais passer sous 3:1 de bordure.">
          <div className="ds-surfaces">
            {PRIMITIFS_VERRE.map((v) => (
              <div key={v.id} className="ds-surface" style={{ background: v.valeur }}>
                <div className="ds-surface-nom">{v.id}</div>
                <code className="ds-mono ds-petit">{v.valeur}</code>
              </div>
            ))}
          </div>
          <Regle>Quatre niveaux suffisent. Le verre le plus opaques sert aux décisions (modale) ; le plus clair, au décor (tuile).</Regle>
        </Bloc>

        <Bloc titre="Thèmes et modes" sous="Six thèmes réels. Choisir un thème change les couleurs, jamais la structure.">
          <Segmente
            label="Aperçu du thème"
            valeur=""
            options={Object.values(THEMES).map((t) => ({ id: t.id, nom: t.label }))}
            onChange={() => { /* la démonstration vit dans Identité — ici on renvoie la comparaison */ }}
          />
          <p className="ds-ctrl-aide">La comparaison complète est en 01 — Identité, où chaque thème est montré avec ses vraies valeurs.</p>
          <Regle>Le monochrome est le seul mode clair. C’est aussi celui où les contrastes cassent le plus : il sert de banc d’essai à chaque correction.</Regle>
        </Bloc>
      </div>

      <Bloc titre="Couleurs d’état — et leur lisibilité réelle" sous="Mesurées sur le fond noir, selon WCAG 2.2. Le ratio affiché est celui du texte sur le fond." large>
        <div className="ds-etats-couleurs">
          {[
            { nom: 'Succès', v: '#86efac', r: '14.68:1', usage: 'Ce qui est fait' },
            { nom: 'Avertissement', v: '#fcd34d', r: '14.29:1', usage: 'Ce qui demande attention' },
            { nom: 'Attention', v: '#f9a8d4', r: '11.36:1', usage: 'Ce qui touche une personne' },
            { nom: 'Information', v: '#7dd3fc', r: '12.36:1', usage: 'Ce qui informe' },
            { nom: 'Danger', v: '#ff6b57', r: '7.35:1', usage: 'Ce qui menace le temps' },
            { nom: 'Accent', v: '#8fb0ff', r: '9.64:1', usage: 'Ce qui est actif' },
          ].map((e) => (
            <div key={e.nom} className="ds-etat-couleur">
              <span className="ds-pastille-grande" style={{ background: e.v }} aria-hidden />
              <div>
                <div className="ds-etat-couleur-nom">{e.nom}</div>
                <code className="ds-mono ds-petit ds-dim">{e.v}</code>
                <div className="ds-ratio">{e.r}<span className="ds-dim"> sur fond</span></div>
              </div>
              <span className="ds-dim ds-petit">{e.usage}</span>
            </div>
          ))}
        </div>
        <Regle>Chaque état a une couleur ET un mot. Aucun état ne doit se lire par la seule couleur : c’est la règle 1.4.1, et elle est tenue ici.</Regle>
      </Bloc>

      <Bloc titre="Le laboratoire de couleur" sous="Changez une valeur : trois composants réels réagissent. Rien n’est enregistré, rien n’est appliqué à l’application." large>
        <LaboratoireCouleur couleurs={couleurs} setCouleurs={setCouleurs} />
      </Bloc>

      <Bloc titre="Ce que la mesure a trouvé" sous="Les défauts ne sont pas décrits : ils sont calculés. Le ratio est reproductible." large>
        <div className="ds-contrastes">
          <EcartMesure id="chip-survol" />
          <div className="ds-ecart ds-grav-haute">
            <div className="ds-ecart-tete"><Etat ton="err">haute</Etat><span className="ds-ecart-resume">Les bordures de champ sont sous le seuil</span></div>
            <p className="ds-ecart-mesure"><strong>Mesuré :</strong> <code>--faint</code> rgba(243,240,232,.13) → <strong>1.31:1</strong>. WCAG 2.2 (1.4.11) demande 3:1 pour délimiter un contrôle.</p>
            <p className="ds-ecart-source"><code>src/index.css:6, .field</code></p>
            <p className="ds-ecart-correction"><strong>Correction :</strong> une bordure de champ à un ton mesurant ≥3:1, sans toucher aux séparateurs décoratifs qui, eux, peuvent rester discrets.</p>
          </div>
          <div className="ds-ecart ds-grav-moyenne">
            <div className="ds-ecart-tete"><Etat ton="warn">moyenne</Etat><span className="ds-ecart-resume">Le bouton désactivé devient illisible</span></div>
            <p className="ds-ecart-mesure"><strong>Mesuré :</strong> <code>opacity: .4</code> sur fond noir → libellé autour de <strong>2.4:1</strong>.</p>
            <p className="ds-ecart-source"><code>src/index.css:12, 208</code></p>
            <p className="ds-ecart-correction"><strong>Correction :</strong> garder le texte lisible, retirer l’affordance (curseur, fond, ombre).</p>
          </div>
        </div>
      </Bloc>
    </Famille>
  );
}

/* ------------------------------------------- le laboratoire de couleur */

const BASE_LABO = { accent: '#8fb0ff', surface: '#0a0a14', texte: '#f3f0e8' };

function LaboratoireCouleur({ couleurs, setCouleurs }: {
  couleurs: Record<string, string>;
  setCouleurs: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}) {
  const v = { ...BASE_LABO, ...couleurs };
  const [compare, setCompare] = useState(false);
  return (
    <div className="ds-labo">
      <div className="ds-labo-controles">
        <label className="ds-ctrl">
          <span className="ds-ctrl-label">Accent</span>
          <div className="ds-couleur">
            <input type="color" className="ds-swatch-input" value={v.accent} onChange={(e) => setCouleurs((c) => ({ ...c, accent: e.target.value }))} aria-label="Couleur d’accent" />
            <span className="ds-couleur-pastille" style={{ background: v.accent }} aria-hidden />
            <code className="ds-mono ds-petit">{v.accent}</code>
          </div>
        </label>
        <label className="ds-ctrl">
          <span className="ds-ctrl-label">Surface</span>
          <div className="ds-couleur">
            <input type="color" className="ds-swatch-input" value={v.surface} onChange={(e) => setCouleurs((c) => ({ ...c, surface: e.target.value }))} aria-label="Couleur de surface" />
            <span className="ds-couleur-pastille" style={{ background: v.surface }} aria-hidden />
            <code className="ds-mono ds-petit">{v.surface}</code>
          </div>
        </label>
        <label className="ds-ctrl">
          <span className="ds-ctrl-label">Texte</span>
          <div className="ds-couleur">
            <input type="color" className="ds-swatch-input" value={v.texte} onChange={(e) => setCouleurs((c) => ({ ...c, texte: e.target.value }))} aria-label="Couleur de texte" />
            <span className="ds-couleur-pastille" style={{ background: v.texte }} aria-hidden />
            <code className="ds-mono ds-petit">{v.texte}</code>
          </div>
        </label>
        <div className="ds-labo-actions">
          <button className="ds-btn ds-btn-ghost" onClick={() => setCompare(!compare)} aria-pressed={compare}>
            {compare ? 'Masquer l’avant' : 'Comparer à l’avant'}
          </button>
          <button className="ds-btn ds-btn-ghost" onClick={() => setCouleurs({})}>Réinitialiser</button>
        </div>
      </div>

      <div className="ds-labo-apercus">
        <div className="ds-labo-paquet" style={{ background: v.surface, color: v.texte, borderColor: `color-mix(in srgb, ${v.texte} 14%, transparent)` }}>
          <div className="ds-labo-paquet-titre">Carte réelle</div>
          <p style={{ color: `color-mix(in srgb, ${v.texte} 62%, transparent)` }}>Le même composant, une autre source de couleur.</p>
          <div className="ds-labo-paquet-actions">
            <button className="ds-btn" style={{ background: v.texte, color: v.surface }}>Action</button>
            <button className="ds-btn ds-btn-ghost" style={{ color: v.texte, borderColor: `color-mix(in srgb, ${v.texte} 22%, transparent)` }}>Secondaire</button>
            <span className="ds-pastille" style={{ background: v.accent }} />
          </div>
        </div>
        {compare && (
          <div className="ds-labo-paquet ds-labo-avant" style={{ background: BASE_LABO.surface, color: BASE_LABO.texte }}>
            <div className="ds-labo-paquet-titre">Avant</div>
            <p style={{ color: `color-mix(in srgb, ${BASE_LABO.texte} 62%, transparent)` }}>{BASE_LABO.accent} · {BASE_LABO.surface} · {BASE_LABO.texte}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════ 03 TYPOGRAPHIE */

export function FamilleTypographie() {
  return (
    <Famille numero="03" titre="Typographie" intention="Placer un texte sans hésiter. Douze styles, pas soixante.">
      <div className="ds-bandeau-chiffres">
        <div><span className="ds-num-grand">{TYPO_ECART.taillesDistinctes}</span><span className="ds-dim">tailles distinctes</span></div>
        <div><span className="ds-num-grand">{TYPO_ECART.stylesAttendus}</span><span className="ds-dim">styles utiles</span></div>
        <div><span className="ds-num-grand">2</span><span className="ds-dim">polices déclarées, jamais chargées</span></div>
        <div><span className="ds-num-grand">1</span><span className="ds-dim">famille réellement rendue</span></div>
      </div>

      <Bloc titre="La hiérarchie, sur ses vrais usages" sous="Douze styles. Le nombre à droite est celui des occurrences mesurées dans le code — il dit quelle ligne travaille vraiment." large>
        <div className="ds-typo">
          {TYPOGRAPHIE.map((t) => (
            <div key={t.id} className="ds-typo-ligne">
              <div className="ds-typo-meta">
                <span className="ds-typo-nom">{t.nom}</span>
                <code className="ds-mono ds-petit ds-dim">{t.taille} · {t.graisse} · {t.interligne}</code>
                <span className="ds-dim ds-petit">{t.usage}</span>
                {t.enDur && <Etat ton="warn">composé en dur</Etat>}
              </div>
              <div
                className="ds-typo-specimen"
                style={{
                  fontSize: t.id === 'monument' ? '3.2rem' : t.id === 'page' ? '1.7rem' : t.id === 'section' ? '1.4rem' : t.id === 'carte' ? '1.15rem' : t.id === 'courant' ? '1rem' : t.id === 'label' ? '0.72rem' : '0.9rem',
                  fontWeight: t.graisse,
                  lineHeight: t.interligne,
                  letterSpacing: t.id === 'monument' ? '-.05em' : t.id === 'label' ? '.2em' : undefined,
                  textTransform: t.id === 'label' ? 'uppercase' : undefined,
                  fontVariantNumeric: t.id === 'montant' || t.id === 'chiffre' || t.id === 'horaire' ? 'tabular-nums' : undefined,
                }}
              >
                {t.id === 'monument' ? 'Camille & Gabriel' : t.id === 'page' ? 'Votre journée' : t.id === 'section' ? 'Les anneaux' : t.id === 'carte' ? 'Cérémonie laïque' : t.id === 'courant' ? 'Le temps n’est plus une mesure. C’est un espace.' : t.id === 'label' ? 'Dépend de' : t.id === 'horaire' ? '17:00 — 17:45' : t.id === 'montant' ? '12 400 €' : t.id === 'date' ? 'samedi 26 juin 2027' : t.id === 'chiffre' ? 'J−200' : 'Ce qui accompagne sans concurrencer.'}
              </div>
              <div className="ds-typo-compte ds-num ds-dim">{t.occurrences}</div>
            </div>
          ))}
        </div>
      </Bloc>

      <div className="ds-duo">
        <Bloc titre="Les polices, sans mensonge" sous="Ce qui est déclaré, ce qui est chargé, ce qui est rendu.">
          <ul className="ds-liste-constat">
            <li><code>--font-sans</code> déclare <em>Manrope</em> — jamais chargée, écrasée 97 lignes plus loin.</li>
            <li><code>--font-serif</code> prétend une police à empattements — il n’y en a aucune.</li>
            <li><code>index.html</code> charge <strong>Inter</strong>. C’est la seule famille effectivement rendue.</li>
            <li>Le second <code>:root</code> impose <em>-apple-system</em> : sur macOS c’est SF Pro, ailleurs Inter. Deux rendus pour un même écran.</li>
          </ul>
          <Regle>Un token qui ne dit pas la vérité est pire qu’aucun token. Renommer <code>--font-serif</code> en <code>--font-titre</code>, et garder une seule déclaration.</Regle>
        </Bloc>

        <Bloc titre="Lisibilité mesurée" sous="Ce qui se lit, ce qui se devine.">
          <div className="ds-lisibilite">
            {[
              { t: '0.95rem — corps réel', ok: true, note: 'La taille la plus fréquente. Bonne.' },
              { t: '0.82rem — légende', ok: true, note: 'Acceptable si le contraste est ≥4.5:1.' },
              { t: '0.62rem — label', ok: false, note: 'Sous 12 px : illisible sur écran dense, à éviter hors étiquette courte.' },
              { t: '0.55rem — badge', ok: false, note: 'Décoratif seulement. Ne devrait jamais porter une information utile.' },
            ].map((l) => (
              <div key={l.t} className="ds-lisibilite-ligne">
                <span style={{ fontSize: l.t.split(' — ')[0] }}>{l.t.split(' — ')[1]}</span>
                <Etat ton={l.ok ? 'ok' : 'err'}>{l.ok ? 'lisible' : 'trop petit'}</Etat>
                <span className="ds-dim ds-petit">{l.note}</span>
              </div>
            ))}
          </div>
        </Bloc>
      </div>

      <Bloc titre="Ce qu’il faut faire" sous="Le chantier n°1 du système, et le plus rentable." large>
        <EcartMesure id="tailles-texte" />
        <Regle>Convertir 51 tailles en 12 styles nommés est un travail mécanique, vérifiable, sans risque visuel : chaque remplacement garde la taille la plus proche du style. C’est la première harmonisation à valider.</Regle>
      </Bloc>
    </Famille>
  );
}

/* ═════════════════════════════════════════════════════════ 04 GÉOMÉTRIE */

export function FamilleGeometrie() {
  const [rayon, setRayon] = useState(26);
  const [densite, setDensite] = useState(16);
  const [grille, setGrille] = useState(true);

  return (
    <Famille numero="04" titre="Géométrie et composition" intention="Composer sans mesurer au hasard. Le rectangle et le cercle appartiennent au même langage — sans qu’on impose au cercle les règles du rectangle.">
      <Bloc titre="La grille" sous="Douze colonnes, quatre points de rupture. Les gouttières sont des multiples de 4, pas de 8 : c’est le pas d’AIME." large>
        <div className="ds-grille-demo" data-grille={grille || undefined}>
          {Array.from({ length: 12 }).map((_, i) => <div key={i} className="ds-grille-col" />)}
        </div>
        <div className="ds-grille-barre">
          <Segmente label="Grille" valeur={grille ? 'on' : 'off'} options={[{ id: 'on', nom: 'Visible' }, { id: 'off', nom: 'Masquée' }]} onChange={(v) => setGrille(v === 'on')} />
          <span className="ds-dim ds-petit">12 colonnes · gouttière 24px · marge 32px · points de rupture 520 / 768 / 1024 / 1280</span>
        </div>
      </Bloc>

      <div className="ds-duo">
        <Bloc titre="Espacements" sous="Huit paliers. Le pas d’AIME est 4px, pas 8 : un contrôle dense a besoin de respirer moins qu’une section.">
          <div className="ds-espacements">
            {ESPACEMENTS.map((e) => (
              <div key={e.id} className="ds-espacement-ligne">
                <span className="ds-mono ds-petit ds-dim">{e.valeur}</span>
                <div className="ds-espacement-barre" style={{ width: e.id === '8' ? 200 : `${Number(e.valeur.split('/')[1].replace('px', '').trim()) * 3}px` }} />
                <span className="ds-petit ds-dim">{e.usage}</span>
                {!e.conforme && <Etat ton="warn">hors échelle</Etat>}
              </div>
            ))}
          </div>
          <Regle>56 px n’est pas un multiple de 4 × un palier : c’est 3.5rem. La section devrait utiliser 3rem ou 4rem, pas une valeur intermédiaire inventée.</Regle>
        </Bloc>

        <Bloc titre="Rayons et densité" sous="Ce que le curseur change vraiment : trois composants réels, une seule variable.">
          <Curseur label="Rayon" valeur={rayon} min={0} max={40} unite="px" onChange={setRayon} defaut={26} aide="Double-clic pour revenir à 26 px — le rayon de la carte." />
          <Curseur label="Densité" valeur={densite} min={8} max={28} unite="px" onChange={setDensite} defaut={16} aide="Espace intérieur d’un contrôle. En dessous de 12, la cible tactile passe sous 24 px." />
          <div className="ds-densite-apercu" style={{ gap: densite / 2 }}>
            <div className="ds-densite-carte" style={{ borderRadius: rayon, padding: densite }}>Carte</div>
            <button className="ds-btn" style={{ borderRadius: rayon, padding: `${densite / 2}px ${densite}px` }}>Action</button>
            <input className="ds-input" style={{ borderRadius: rayon, padding: `${densite / 2}px ${densite}px` }} placeholder="Champ" />
          </div>
        </Bloc>
      </div>

      <Bloc titre="Géométrie radiale" sous="Le cercle n’obéit pas aux mêmes règles : il a un centre, un rayon, des angles. Le forcer dans une grille serait une faute." large>
        <div className="ds-radial">
          <svg viewBox="0 0 220 220" className="ds-radial-svg" role="img" aria-label="Démonstration de la géométrie radiale du cadran : trois anneaux et dix repères.">
            {[104, 78, 52].map((r, i) => (
              <circle key={r} cx={110} cy={110} r={r} fill="none" stroke="currentColor" strokeOpacity={0.22 - i * 0.05} strokeWidth={1} />
            ))}
            {Array.from({ length: 10 }).map((_, i) => {
              const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
              const x1 = 110 + Math.cos(a) * 96, y1 = 110 + Math.sin(a) * 96;
              const x2 = 110 + Math.cos(a) * 104, y2 = 110 + Math.sin(a) * 104;
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} strokeLinecap="round" />;
            })}
            <circle cx={110} cy={110} r={3} fill="currentColor" />
            <circle cx={110 + Math.cos(-Math.PI / 2 - 0.9) * 78} cy={110 + Math.sin(-Math.PI / 2 - 0.9) * 78} r={5} fill="#fcd34d" />
          </svg>
          <div className="ds-radial-legende">
            <p><strong>Un rayon, dix échelles.</strong> Le rayon du cadran dépend du zoom : de 1 à 10, il décrit toujours le même cercle.</p>
            <p><strong>Des angles, pas des colonnes.</strong> Un moment occupe un arc : sa durée est un angle, pas une largeur.</p>
            <p><strong>Le cercle et le rectangle se rencontrent</strong> dans les panneaux latéraux. Aucune marge minimale n’empêche aujourd’hui un panneau de recouvrir le centre.</p>
          </div>
        </div>
        <EcartMesure id="cartes-rayons" />
      </Bloc>

      <Bloc titre="Mouvement — une animation doit dire quelque chose" sous="Six paliers utiles, vingt-cinq durées en circulation. Le sens avant la durée." large>
        <div className="ds-mouvements">
          {MOUVEMENT.map((m) => (
            <div key={m.id} className="ds-mouvement-ligne">
              <span className="ds-mouvement-id">{m.id}</span>
              <code className="ds-mono ds-petit">{m.duree}</code>
              <code className="ds-mono ds-petit ds-dim">{m.courbe}</code>
              <span className="ds-dim ds-petit">{m.usage}</span>
              <span className="ds-num ds-dim ds-petit">{m.occurrences}</span>
            </div>
          ))}
        </div>
        <div className="ds-demo-mouvement">
          <DemoMouvement />
        </div>
        <Regle>{MOUVEMENT_REGLES.sens} {MOUVEMENT_REGLES.reduction}</Regle>
      </Bloc>
    </Famille>
  );
}

function DemoMouvement() {
  const [n, setN] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const lancer = () => { setN((x) => x + 1); };
  useEffect(() => { if (n && ref.current) { ref.current.classList.remove('joue'); void ref.current.offsetWidth; ref.current.classList.add('joue'); } }, [n]);
  return (
    <div className="ds-demo-mouvement-boitier">
      <div ref={ref} className="ds-demo-balle" />
      <button className="ds-btn ds-btn-ghost" onClick={lancer}>Rejouer 150 ms · ease</button>
      <span className="ds-dim ds-petit">Le déplacement dit « ceci devient actif ». Il n’ajoute rien : il informe.</span>
    </div>
  );
}

/* ------------------------------------------------ un tableau de tokens */

export function TableTokens({ tokens }: { tokens: Token[] }) {
  return (
    <table className="ds-tableau">
      <thead>
        <tr><th>Token</th><th>Valeur</th><th>Étage</th><th>Rôle</th><th>Consommé par</th></tr>
      </thead>
      <tbody>
        {tokens.map((t) => (
          <tr key={t.id}>
            <td><code>{t.css ?? t.id}</code></td>
            <td><code className="ds-mono ds-petit">{t.valeur}</code></td>
            <td><Etat ton={t.etage === 'semantique' ? 'info' : t.etage === 'composant' ? 'neutre' : 'warn'}>{t.etage}</Etat></td>
            <td className="ds-petit">{t.role}</td>
            <td className="ds-petit ds-dim">{t.consomme.join(' · ')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function RegistreTokens() {
  return (
    <Bloc titre="Le registre, étage par étage" sous="Un token ne dit pas seulement une valeur : il dit à quel étage il appartient. Un primitif ne s’applique jamais directement." large>
      <Depliant titre="Primitifs" sous={`${PRIMITIFS_COULEUR.length + PRIMITIFS_VERRE.length} valeurs brutes`}>
        <TableTokens tokens={TOKENS.filter((t) => t.etage === 'primitif')} />
      </Depliant>
      <Depliant titre="Sémantiques" sous={`${TOKENS.filter((t) => t.etage === 'semantique').length} intentions`} ouvertParDefaut>
        <TableTokens tokens={TOKENS.filter((t) => t.etage === 'semantique')} />
      </Depliant>
      <Depliant titre="Composants" sous={`${TOKENS.filter((t) => t.etage === 'composant').length} usages nommés`}>
        <TableTokens tokens={TOKENS.filter((t) => t.etage === 'composant')} />
      </Depliant>
      <Depliant titre="Thèmes" sous={`${TOKENS.filter((t) => t.etage === 'theme').length} substitutions`}>
        <TableTokens tokens={TOKENS.filter((t) => t.etage === 'theme')} />
      </Depliant>
    </Bloc>
  );
}
