/**
 * AIME — DESIGN SYSTEM / FAMILLES 09 → 12
 * ----------------------------------------
 * États et permissions · Temps et causalité · Accessibilité · Modèles.
 *
 * Deux règles tenues dans ce fichier, et jamais contournées :
 *
 *  1. Une permission affichée n’est pas une autorisation. Tout ce qui touche
 *     aux rôles est dit « représentation », et l’absence de vérification
 *     serveur est écrite en toutes lettres.
 *  2. L’accessibilité n’est pas déclarée : elle est calculée. Chaque ratio
 *     affiché est le résultat d’un calcul WCAG, et le vérificateur de la
 *     planche permet de refaire le calcul sur n’importe quelle paire.
 */

import { useMemo, useState } from 'react';
import {
  A11Y, COMPOSANTS, PROTOCOLE_GAIN, PROTOCOLE_REGLES, METIERS, ECARTS, PLANCHES,
  type ComposantDS,
} from '../../lib/design';
import { Bloc, Famille, Regle, EcartMesure } from './Familles1';
import { FicheComposant } from './Familles2';
import { Curseur, Etat, Segmente } from './Controles';

/* ═══════════════════════════════════════════ 09 ÉTATS ET PERMISSIONS */

const ROLES = [
  { id: 'proprietaire', nom: 'Propriétaire', peut: ['Tout modifier', 'Inviter et retirer', 'Publier', 'Supprimer'], nePeutPas: [], ton: 'ok' },
  { id: 'collaborateur', nom: 'Collaborateur', peut: ['Modifier ce qui lui est confié', 'Voir le programme complet', 'Proposer une modification'], nePeutPas: ['Retirer une personne', 'Publier', 'Supprimer l’événement'], ton: 'info' },
  { id: 'invite', nom: 'Invité', peut: ['Voir le mini-site', 'Répondre à l’invitation', 'Proposer une contribution'], nePeutPas: ['Voir le budget', 'Voir les notes privées', 'Modifier le programme'], ton: 'warn' },
  { id: 'prestataire', nom: 'Prestataire', peut: ['Voir les moments qui le concernent', 'Confirmer ses horaires'], nePeutPas: ['Voir les autres prestataires', 'Voir les invités', 'Voir le budget global'], ton: 'neutre' },
  { id: 'visiteur', nom: 'Visiteur', peut: ['Voir la page publique', 'Demander une invitation'], nePeutPas: ['Voir quoi que ce soit de privé'], ton: 'neutre' },
];

export function FamilleEtats() {
  const [role, setRole] = useState<string>('invite');
  const r = ROLES.find((x) => x.id === role) ?? ROLES[2];
  const composants = COMPOSANTS.filter((c) => c.famille === 'etats');

  return (
    <Famille numero="09" titre="États et permissions" intention="Comprendre ce qui m’appartient, ce que je partage, et ce que les autres voient. Une permission affichée ne remplace jamais une autorisation serveur.">
      <Bloc titre="Les six familles d’état — ne jamais les confondre" sous="Un écran peut être « synchronisé », « publié » et « à risque » en même temps. Ce sont six informations différentes, pas une seule." large>
        <div className="ds-six-etats">
          {[
            { id: 'visuel', nom: 'État visuel', quoi: 'Survolé, sélectionné, désactivé.', exemple: 'Un bouton grisé parce qu’on y a déjà répondu.', source: 'CSS des composants' },
            { id: 'fonctionnel', nom: 'État fonctionnel', quoi: 'Actif, en attente, en échec.', exemple: 'Une action partie au serveur, pas encore revenue.', source: 'store.sync, actions' },
            { id: 'temporel', nom: 'État temporel', quoi: 'Passé, présent, futur, vécu.', exemple: 'Un moment posé sur le cadran avant aujourd’hui.', source: 'moments, wedding.date' },
            { id: 'sync', nom: 'État de synchronisation', quoi: 'Enregistré, en cours, hors ligne.', exemple: '« Synchronisé » dans la barre du haut.', source: 'store.sync (5 valeurs)' },
            { id: 'publication', nom: 'État de publication', quoi: 'Privé, sur invitation, public.', exemple: 'Le mini-site visible par les seuls invités.', source: 'wedding.previewShare' },
            { id: 'verdict', nom: 'Verdict de conception', quoi: 'Validé, à corriger, écarté.', exemple: 'Le vôtre, dans la galerie.', source: 'aime:galerie:verdicts' },
          ].map((e) => (
            <div key={e.id} className="ds-six-etat">
              <div className="ds-six-etat-nom">{e.nom}</div>
              <p className="ds-petit">{e.quoi}</p>
              <p className="ds-petit ds-dim">{e.exemple}</p>
              <code className="ds-mono ds-petit ds-dim">{e.source}</code>
            </div>
          ))}
        </div>
        <Regle>Six états, six vocabulaires. Les mélanger fait croire qu’un écran « fonctionne » parce qu’il est joli, ou qu’il est « publié » parce qu’il est synchronisé.</Regle>
      </Bloc>

      <Bloc titre="Les cinq représentations d’un rôle" sous="Ce que chacun peut faire, et surtout ce qu’il ne peut pas. Choisissez un rôle : la colonne se recompose." large>
        <div className="ds-roles">
          <Segmente label="Rôle" valeur={role} options={ROLES.map((x) => ({ id: x.id, nom: x.nom }))} onChange={setRole} />
          <div className="ds-role-panneau">
            <div className="ds-role-tete">
              <span className="ds-role-nom">{r.nom}</span>
              <Etat ton={r.ton as 'ok' | 'info' | 'warn' | 'neutre'}>représentation</Etat>
            </div>
            <div className="ds-role-colonnes">
              <div>
                <span className="ds-role-sous-titre">Peut</span>
                <ul className="ds-role-liste">{r.peut.map((p) => <li key={p}><span aria-hidden style={{ color: '#86efac' }}>✓</span> {p}</li>)}</ul>
              </div>
              <div>
                <span className="ds-role-sous-titre">Ne peut pas</span>
                <ul className="ds-role-liste">{r.nePeutPas.length ? r.nePeutPas.map((p) => <li key={p}><span aria-hidden style={{ color: '#f9a8d4' }}>⊘</span> {p}</li>) : <li className="ds-dim">Aucune restriction.</li>}</ul>
              </div>
            </div>
          </div>
        </div>
        <div className="ds-alerte-permission" role="note">
          <strong>Aucune de ces permissions n’est vérifiée côté serveur aujourd’hui.</strong> L’API n’est pas raccordée : ce que montre l’écran est une intention d’interface, pas une autorisation. Toute publication avant le raccordement serait une faille, et la décision de publier n’appartient pas à cette mission.
        </div>
      </Bloc>

      <Bloc titre="La fiche de chaque état" sous="Ce qui est déclaré, ce qui est visible, ce qui manque." large>
        <div className="ds-fiches">{composants.map((c) => <FicheComposant key={c.id} c={c} />)}</div>
      </Bloc>
    </Famille>
  );
}

/* ══════════════════════════════════════════════ 10 TEMPS ET CAUSALITÉ */

const ECHELLES = ['seconde', 'minute', 'heure', 'journée', 'semaine', 'mois', 'année', 'décennie', 'génération', 'mémoire'];

export function FamilleTemps() {
  const [etatMoment, setEtatMoment] = useState<'confirme' | 'projete' | 'souhaite' | 'risque' | 'vecu'>('projete');
  const composants = COMPOSANTS.filter((c) => c.famille === 'temps');

  const STYLE_ETAT: Record<string, { trait: string; couleur: string; mot: string; sens: string }> = {
    confirme: { trait: 'solid', couleur: '#86efac', mot: 'Confirmé', sens: 'Ce qui est décidé et accepté.' },
    projete: { trait: 'dashed', couleur: '#8fb0ff', mot: 'Projeté', sens: 'Ce qu’on prévoit, sans engagement.' },
    souhaite: { trait: 'dotted', couleur: '#c4b5fd', mot: 'Souhaité', sens: 'Ce qu’on aimerait, sans date fixe.' },
    risque: { trait: 'dashed', couleur: '#fcd34d', mot: 'À risque', sens: 'Ce qui pourrait ne pas tenir.' },
    vecu: { trait: 'solid', couleur: '#f9a8d4', mot: 'Vécu', sens: 'Ce qui a eu lieu, réellement.' },
  };

  return (
    <Famille numero="10" titre="Temps, mouvement et causalité" intention="Sentir que le temps est un espace. C’est la singularité d’AIME : aucun autre système de design ne peut la copier sans copier son moteur.">
      <Bloc titre="Dix échelles, un même cercle" sous="De la seconde à la mémoire. Le rayon ne change pas : c’est la durée représentée qui change." large>
        <div className="ds-echelles">
          {ECHELLES.map((e, i) => (
            <div key={e} className="ds-echelle">
              <div className="ds-echelle-arc" style={{ transform: `rotate(${i * 36}deg)` }} aria-hidden>
                <span style={{ background: `color-mix(in srgb, #8fb0ff ${100 - i * 8}%, transparent)` }} />
              </div>
              <span className="ds-echelle-nom">{e}</span>
              <span className="ds-dim ds-petit ds-num">{i + 1}/10</span>
            </div>
          ))}
        </div>
        <Regle>Dix échelles ne sont pas dix anneaux. L’échelle dit <em>la durée qu’on regarde</em> ; l’anneau dit <em>la couche de temps qu’on affiche</em>. Deux objets différents, un vocabulaire qui les confond encore.</Regle>
        <EcartMesure id="douze-anneaux" />
      </Bloc>

      <Bloc titre="Cinq manières de poser un moment" sous="Le même moment n’a pas la même valeur selon son état. La forme du trait le dit, et le mot aussi — jamais la couleur seule." large>
        <Segmente<'confirme' | 'projete' | 'souhaite' | 'risque' | 'vecu'>
          label="État du moment"
          valeur={etatMoment}
          options={(['confirme', 'projete', 'souhaite', 'risque', 'vecu'] as const).map((k) => ({ id: k, nom: STYLE_ETAT[k].mot }))}
          onChange={setEtatMoment}
        />
        <div className="ds-moment-demo">
          <svg viewBox="0 0 320 80" className="ds-moment-svg" role="img" aria-label={`Un moment à l’état ${STYLE_ETAT[etatMoment].mot}, montré sur une ligne de temps`}>
            <line x1="20" y1="40" x2="300" y2="40" stroke="currentColor" strokeOpacity=".18" />
            <line
              x1="60" y1="40" x2="230" y2="40"
              stroke={STYLE_ETAT[etatMoment].couleur}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={STYLE_ETAT[etatMoment].trait === 'dashed' ? '10 7' : STYLE_ETAT[etatMoment].trait === 'dotted' ? '2 7' : undefined}
            />
            <circle cx="230" cy="40" r="4" fill={STYLE_ETAT[etatMoment].couleur} />
          </svg>
          <div className="ds-moment-texte">
            <Etat ton={etatMoment === 'risque' ? 'warn' : etatMoment === 'vecu' ? 'info' : 'ok'}>{STYLE_ETAT[etatMoment].mot}</Etat>
            <span className="ds-petit ds-dim">{STYLE_ETAT[etatMoment].sens}</span>
            <code className="ds-mono ds-petit ds-dim">trait {STYLE_ETAT[etatMoment].trait} · {STYLE_ETAT[etatMoment].couleur}</code>
          </div>
        </div>
        <Regle>La forme du trait porte l’information. Retirez la couleur, l’état reste lisible : c’est la règle 1.4.1 appliquée au temps.</Regle>
      </Bloc>

      <Bloc titre="Causalité — ce qui en entraîne quoi" sous="Déplacer un moment peut en déplacer trois autres. Le lien doit être visible avant le geste, pas après." large>
        <div className="ds-causalite">
          <div className="ds-causalite-noeud">
            <span className="ds-causalite-titre">Cérémonie</span>
            <span className="ds-mono ds-petit">17:00</span>
          </div>
          <div className="ds-causalite-liens" aria-hidden>
            <span className="ds-causalite-lien" />
            <span className="ds-causalite-lien court" />
            <span className="ds-causalite-lien long" />
          </div>
          <div className="ds-causalite-suite">
            <div className="ds-causalite-noeud suite"><span className="ds-causalite-titre">Cocktail</span><span className="ds-mono ds-petit">17:45</span></div>
            <div className="ds-causalite-noeud suite"><span className="ds-causalite-titre">Repas</span><span className="ds-mono ds-petit">19:30</span></div>
            <div className="ds-causalite-noeud suite"><span className="ds-causalite-titre">Danse</span><span className="ds-mono ds-petit">21:15</span></div>
          </div>
        </div>
        <Regle>Une dépendance heureuse est montrée avant le déplacement, cochable, et réversible. Une causalité appliquée sans le dire est une trahison du temps de la personne.</Regle>
      </Bloc>

      <div className="ds-duo">
        <Bloc titre="Ce qui est tenu, et qu’il ne faut pas perdre" sous="Quatre gestes rares, vérifiés, présents partout.">
          <ul className="ds-liste-ok">
            <li><strong>Retour au présent.</strong> Toujours accessible, depuis n’importe quelle échelle.</li>
            <li><strong>Simulation.</strong> Les scénarios n’écrivent rien : ils projettent.</li>
            <li><strong>Annulation et rétablissement.</strong> L’historique garde 150 entrées.</li>
            <li><strong>Validation humaine.</strong> Une proposition ne s’applique jamais seule.</li>
          </ul>
          <Regle>Ces quatre gestes sont la ligne rouge du système. Aucune harmonisation ne doit les simplifier.</Regle>
        </Bloc>

        <Bloc titre="Les durées utiles" sous="Six paliers. Une animation qui dure 150 ms dit « ceci répond ». Elle ne décore pas.">
          <div className="ds-durees">
            {[['150 ms', 'Réponse'], ['300 ms', 'Transition'], ['600 ms', 'Apparition'], ['1.2 s', 'Respiration']].map(([d, n]) => (
              <div key={d} className="ds-duree">
                <span className="ds-duree-valeur ds-mono">{d}</span>
                <span className="ds-dim ds-petit">{n}</span>
                <span className={`ds-duree-balle d-${d.replace(/[ .]/g, '')}`} aria-hidden />
              </div>
            ))}
          </div>
        </Bloc>
      </div>

      <Bloc titre="La fiche de chaque objet temporel" sous="Le cadran est un composant de 1418 lignes : il porte l’identité entière, et il est le plus fragile." large>
        <div className="ds-fiches">{composants.map((c) => <FicheComposant key={c.id} c={c} />)}</div>
      </Bloc>
    </Famille>
  );
}

/* ═════════════════════════════════════════════════ 11 ACCESSIBILITÉ */

/* Calcul WCAG 2.2 refait ici, à la vue de tous : luminance relative puis ratio. */
function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const plein = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(plein.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function ratioContraste(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function VerdictContraste({ r }: { r: number }) {
  if (r >= 7) return <Etat ton="ok">AAA · {r.toFixed(2)}:1</Etat>;
  if (r >= 4.5) return <Etat ton="ok">AA · {r.toFixed(2)}:1</Etat>;
  if (r >= 3) return <Etat ton="warn">AA grand texte · {r.toFixed(2)}:1</Etat>;
  return <Etat ton="err">échec · {r.toFixed(2)}:1</Etat>;
}

export function FamilleAccessibilite() {
  const [fg, setFg] = useState('#f3f0e8');
  const [bg, setBg] = useState('#030305');
  const [grand, setGrand] = useState(false);

  const ratio = useMemo(() => ratioContraste(fg, bg), [fg, bg]);
  const seuil = grand ? 3 : 4.5;
  const passe = ratio >= seuil;

  return (
    <Famille numero="11" titre="Accessibilité universelle" intention="Vérifier, pas déclarer. WCAG 2.2 AA comme cible, RGAA comme référence complémentaire. Aucune conformité globale n’est annoncée sans audit.">
      <div className="ds-bandeau-chiffres">
        <div><span className="ds-num-grand">{A11Y.filter((a) => a.verdict === 'echec').length}</span><span className="ds-dim">échecs mesurés</span></div>
        <div><span className="ds-num-grand">{A11Y.filter((a) => a.verdict === 'a-verifier').length}</span><span className="ds-dim">à vérifier</span></div>
        <div><span className="ds-num-grand">{A11Y.filter((a) => a.verdict === 'conforme').length}</span><span className="ds-dim">conformes</span></div>
        <div><span className="ds-num-grand">0</span><span className="ds-dim">conformité globale revendiquée</span></div>
      </div>

      <Bloc titre="Le vérificateur de contrastes" sous="Il calcule ce que calcule le navigateur : luminance relative, puis ratio. Changez les deux couleurs et la taille." large>
        <div className="ds-verif">
          <div className="ds-verif-controles">
            <label className="ds-ctrl">
              <span className="ds-ctrl-label">Texte</span>
              <div className="ds-couleur">
                <input type="color" className="ds-swatch-input" value={fg} onChange={(e) => setFg(e.target.value)} aria-label="Couleur du texte" />
                <span className="ds-couleur-pastille" style={{ background: fg }} aria-hidden />
                <code className="ds-mono ds-petit">{fg}</code>
              </div>
            </label>
            <label className="ds-ctrl">
              <span className="ds-ctrl-label">Fond</span>
              <div className="ds-couleur">
                <input type="color" className="ds-swatch-input" value={bg} onChange={(e) => setBg(e.target.value)} aria-label="Couleur du fond" />
                <span className="ds-couleur-pastille" style={{ background: bg }} aria-hidden />
                <code className="ds-mono ds-petit">{bg}</code>
              </div>
            </label>
            <Segmente label="Taille du texte" valeur={grand ? 'grand' : 'normal'} options={[{ id: 'normal', nom: 'Normal' }, { id: 'grand', nom: 'Grand (≥24px)' }]} onChange={(v) => setGrand(v === 'grand')} />
            <div className="ds-verif-actions">
              <button className="ds-btn ds-btn-ghost" onClick={() => { setFg('#f3f0e8'); setBg('#030305'); }}>Fond noir</button>
              <button className="ds-btn ds-btn-ghost" onClick={() => { setFg('#0b0b0d'); setBg('#f4f2ec'); }}>Monochrome</button>
              <button className="ds-btn ds-btn-ghost" onClick={() => { setFg('#f3f0e8'); setBg('#f3f0e8'); }}>Le défaut</button>
            </div>
          </div>
          <div className="ds-verif-resultat" style={{ background: bg, color: fg }}>
            <p style={{ fontSize: grand ? 26 : 16, margin: 0 }}>
              Le soleil se lève sur le jardin. Ce texte dit exactement ce qu’il dit — ni plus, ni moins.
            </p>
            <div className="ds-verif-verdict">
              <VerdictContraste r={ratio} />
              <span className="ds-petit" style={{ color: fg, opacity: 0.72 }}>
                seuil {seuil}:1 pour ce texte — {passe ? 'conforme' : 'échec'}
              </span>
            </div>
          </div>
        </div>
        <Regle>Le bouton « Le défaut » remet la paire qui produit 1.00:1. C’est le contraste du chip sélectionné au survol : le vérificateur le retrouve sans qu’on le lui dise.</Regle>
      </Bloc>

      <Bloc titre="Ce qui est mesuré, critère par critère" sous="Chaque ligne dit le critère, la mesure, le verdict. Les corrections sont des propositions, pas des promesses." large>
        <div className="ds-a11y">
          {A11Y.map((a) => (
            <div key={a.id} className={`ds-a11y-ligne verdict-${a.verdict}`}>
              <div className="ds-a11y-critere">
                <code className="ds-mono ds-petit">{a.critere}</code>
                <Etat ton="neutre">{a.niveau}</Etat>
              </div>
              <p className="ds-a11y-mesure">{a.mesure}</p>
              <div className="ds-a11y-verdict">
                <Etat ton={a.verdict === 'conforme' ? 'ok' : a.verdict === 'echec' ? 'err' : 'warn'}>
                  {a.verdict === 'conforme' ? 'conforme' : a.verdict === 'echec' ? 'échec' : 'à vérifier'}
                </Etat>
              </div>
              <p className="ds-a11y-correction ds-petit ds-dim">{a.correction}</p>
            </div>
          ))}
        </div>
      </Bloc>

      <div className="ds-duo">
        <Bloc titre="Le clavier, comme on l’utilise" sous="Tabulation, Entrée, Échap. Trois touches qui doivent suffire à tout faire.">
          <div className="ds-clavier">
            <div className="ds-touche-demo">
              <kbd className="ds-kbd">Tab</kbd><span className="ds-petit ds-dim">avancer — le focus doit être visible à chaque pas</span>
            </div>
            <div className="ds-touche-demo">
              <kbd className="ds-kbd">Entrée</kbd><span className="ds-petit ds-dim">valider l’élément qui a le focus</span>
            </div>
            <div className="ds-touche-demo">
              <kbd className="ds-kbd">Échap</kbd><span className="ds-petit ds-dim">fermer la couche la plus haute, jamais l’application</span>
            </div>
            <div className="ds-touche-demo">
              <kbd className="ds-kbd">Home</kbd><span className="ds-petit ds-dim">revenir à la valeur par défaut d’un curseur</span>
            </div>
          </div>
          <Regle>La galerie l’a prouvé : une couche qui ne rend pas le focus bloque tout. C’est exactement le défaut `inert` corrigé plus tôt — l’accessibilité n’est pas une décoration, c’est une condition de fonctionnement.</Regle>
        </Bloc>

        <Bloc titre="Ce qui manque encore, et qui est grave" sous="Trois échecs qui empêchent des personnes d’utiliser AIME aujourd’hui.">
          <ul className="ds-liste-constat">
            <li><strong>Le cadran n’a pas d’alternative textuelle.</strong> Une personne aveugle n’a aucun accès à l’information principale d’AIME. Critère 1.1.1, niveau A.</li>
            <li><strong>Aucune modale ne piège le focus.</strong> La tabulation part dans l’arrière-plan. Critère 2.4.3, niveau A.</li>
            <li><strong>Les cibles tactiles descendent à 26 px.</strong> En dessous des 24 px du critère 2.5.8 et loin des 44 px recommandés.</li>
          </ul>
        </Bloc>
      </div>
    </Famille>
  );
}

/* ═════════════════════════════════════════════════════════════ 12 MODÈLES */

export function FamilleModeles() {
  const [modele, setModele] = useState<string>('accueil');
  const modeles = COMPOSANTS.filter((c) => c.famille === 'modeles');
  const noms: Record<string, string> = {
    accueil: 'Accueil', minisite: 'Mini-site', connexion: 'Connexion',
  };

  return (
    <Famille numero="12" titre="Modèles et écrans complets" intention="Voir un composant dans son vrai contexte. Un bouton seul ne dit rien ; le même bouton dans un formulaire dit tout.">
      <Bloc titre="Les assemblages réels" sous="Chaque modèle est un écran qui existe. Il ouvre le vrai composant dans la galerie : aucun n’est dessiné ici." large>
        <Segmente label="Modèle" valeur={modele} options={modeles.map((m) => ({ id: m.id.replace('modele-', ''), nom: noms[m.id.replace('modele-', '')] ?? m.nom }))} onChange={setModele} />
        <div className="ds-modele-resume">
          {(() => {
            const m = modeles.find((x) => x.id === `modele-${modele}`);
            if (!m) return null;
            return (
              <>
                <div className="ds-modele-tete">
                  <span className="ds-modele-nom">{m.nom}</span>
                  <code className="ds-mono ds-petit ds-dim">{m.source}</code>
                </div>
                <p className="ds-petit">{m.usage}</p>
                <p className="ds-petit ds-dim"><strong>Limite :</strong> {m.restriction}</p>
                <div className="ds-modele-tags">
                  {m.tokens.map((t) => <code key={t} className="ds-token-mini">{t}</code>)}
                </div>
              </>
            );
          })()}
        </div>
      </Bloc>

      <Bloc titre="Les dix-sept assemblbages recensés" sous="La liste vient des 79 fiches de la galerie, pas d’une intention. Cliquez pour ouvrir le vrai écran dans l’onglet Inventaire." large>
        <div className="ds-assemblages">
          {[
            'Accueil', 'Mini-site', 'Connexion', 'Profil', 'Réglages', 'Formulaires', 'Agenda',
            'Timeline', 'Événement', 'Mariage', 'Relations', 'Constellation', 'Budget',
            'Documents', 'Souvenirs', 'Communication', 'États vides',
          ].map((a) => (
            <div key={a} className="ds-assemblage-puce">
              <span className="ds-pastille-mini" aria-hidden />
              {a}
            </div>
          ))}
        </div>
        <Regle>Dix-sept assemblages pour 79 écrans : chaque écran appartient à un modèle. C’est cette appartenance qui permet de valider famille par famille, sans rouvrir tout.</Regle>
      </Bloc>

      <Bloc titre="La fiche de chaque modèle" sous="Ce qui existe, ce qui dépend d’une API absente, ce qui reste à assembler." large>
        <div className="ds-fiches">{modeles.map((c) => <FicheComposant key={c.id} c={c} />)}</div>
      </Bloc>

      <Bloc titre="Les métiers — un socle, plusieurs expressions" sous="Ce que demain pourra hériter sans duplication. Aucune de ces applications n’est construite ici." large>
        <div className="ds-metiers">
          {METIERS.map((m) => (
            <div key={m.id} className="ds-metier">
              <div className="ds-metier-tete">
                <span className="ds-metier-nom">{m.nom}</span>
                <Etat ton={m.statut === 'existant' ? 'ok' : 'info'}>{m.statut}</Etat>
              </div>
              <p className="ds-petit ds-dim"><strong>Hérite :</strong> {m.heritage.join(' · ')}</p>
              <p className="ds-petit ds-dim"><strong>Invariant :</strong> {m.invariant.join(' · ')}</p>
            </div>
          ))}
        </div>
        <Regle>Une expression métier ne redéfinit jamais les règles universelles. Elle choisit une teinte, un vocabulaire, un modèle — jamais une nouvelle façon de mesurer le temps.</Regle>
      </Bloc>

      <Bloc titre="Mesurer le gain de 80 % — le protocole, pas le slogan" sous="Six tâches comparables, à qualité équivalente. Aucun chiffre n’est avancé avant la mesure." large>
        <div className="ds-protocole">
          {PROTOCOLE_GAIN.map((t) => (
            <div key={t.id} className="ds-protocole-ligne">
              <div className="ds-protocole-tete">
                <code className="ds-mono ds-petit">{t.id}</code>
                <span>{t.tache}</span>
              </div>
              <div className="ds-protocole-corps">
                <p className="ds-petit"><strong>Chronométré :</strong> {t.chronometre}</p>
                <p className="ds-petit ds-dim"><strong>Sans :</strong> {t.reference}</p>
                <p className="ds-petit ds-dim"><strong>Avec :</strong> {t.avecSysteme}</p>
                <p className="ds-petit"><strong>Qualité exigée :</strong> {t.qualite}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="ds-protocole-regles">
          <p><strong>Minimum :</strong> {PROTOCOLE_REGLES.minimum}</p>
          <p><strong>Qualité :</strong> {PROTOCOLE_REGLES.qualite}</p>
          <p><strong>Formule :</strong> <code>{PROTOCOLE_REGLES.formule}</code></p>
          <p className="ds-avertissement"><strong>{PROTOCOLE_REGLES.interdiction}</strong></p>
        </div>
      </Bloc>

      <Bloc titre="L’ordre recommandé d’harmonisation" sous="Ce qui est rentable d’abord, ce qui attend. Chaque étape est validable seule." large>
        <ol className="ds-ordre">
          {[
            ['Boutons — contrastes et hauteurs', 'Corrige le défaut observé, aligne les lignes. Une journée.', 'haute'],
            ['Typographie — 51 tailles vers 12 styles', 'Le plus gros gain. Mécanique, vérifiable, sans risque visuel.', 'haute'],
            ['Tokens — fusionner les deux :root', 'Rend le reste possible. Aucun effet visible, tout l’effet caché.', 'haute'],
            ['Champs — bordure à 3:1, un seul rayon', 'Rend la saisie perceptible. Peu de travail, beaucoup d’effet.', 'moyenne'],
            ['Focus et clavier — un seul repère', 'Accessibilité niveau A. Non négociable avant publication.', 'haute'],
            ['Curseurs — la valeur dans le contrôle', 'Prépare le panneau de propriétés d’AIME STUDIO.', 'moyenne'],
            ['Panneau de propriétés — proposition', 'La pièce neuve. À valider avant d’écrire.', 'moyenne'],
            ['Modèles — valider les 17 assemblages', 'Dernière étape : elle dépend de toutes les autres.', 'basse'],
          ].map(([t, pourquoi, gravite], i) => (
            <li key={t} className="ds-ordre-ligne">
              <span className="ds-ordre-num ds-num">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <div className="ds-ordre-titre">{t}</div>
                <p className="ds-petit ds-dim">{pourquoi}</p>
              </div>
              <Etat ton={gravite === 'haute' ? 'err' : gravite === 'moyenne' ? 'warn' : 'neutre'}>{gravite}</Etat>
            </li>
          ))}
        </ol>
        <Regle>Aucune de ces étapes n’est appliquée. Elles attendent votre validation, famille par famille — c’est l’ordre qui les rend digérables.</Regle>
      </Bloc>

      <Bloc titre="Les écarts restants, tous nommés" sous={`${ECARTS.filter((e) => !e.traite).length} écarts non traités dans cette mission, et ${ECARTS.filter((e) => e.traite).length} corrigé.`} large>
        <div className="ds-ecarts-liste">
          {ECARTS.map((e) => (
            <div key={e.id} className={`ds-ecart-ligne ${e.traite ? 'traite' : ''}`}>
              <Etat ton={e.gravite === 'haute' ? 'err' : e.gravite === 'moyenne' ? 'warn' : 'neutre'}>{e.gravite}</Etat>
              <span className="ds-ecart-ligne-resume">{e.resume}</span>
              <code className="ds-mono ds-petit ds-dim">{e.mesure}</code>
              {e.traite ? <Etat ton="ok">traité</Etat> : <Etat ton="neutre">{e.type}</Etat>}
            </div>
          ))}
        </div>
        <p className="ds-dim ds-petit">Les douze familles de la planche : {PLANCHES.map((p) => p.numero).join(' · ')}.</p>
      </Bloc>
    </Famille>
  );
}

/* ---------------------------------------- pièce réutilisée par la famille 12 */

export function CarteFiche({ c }: { c: ComposantDS }) {
  return <FicheComposant c={c} />;
}
