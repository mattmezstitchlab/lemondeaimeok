/**
 * AIME — DESIGN SYSTEM / LA PLANCHE
 * ----------------------------------
 * Une seule page, longue, structurée. Navigation par ancres à gauche,
 * recherche en haut, douze familles repliables. Elle vit dans l'onglet
 * « Design System » de la galerie : ce n'est pas une application à part.
 *
 * Ce que la planche n'est pas :
 *  - elle n'applique rien. Aucun réglage n'écrit dans le store ni dans le
 *    stockage : tout vit en mémoire de composant, et disparaît au démontage ;
 *  - elle ne remplace pas l'inventaire : elle le relie. Chaque famille cite
 *    les composants réels et leur source ;
 *  - elle ne déclare aucune conformité. Les contrastes sont calculés.
 *
 * Ce qu'elle est : la démonstration qu'un système peut se comprendre en
 * manipulant. C'est la réponse à « je ne veux pas lire une notice ».
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PLANCHES, synthese, exporterRegistre, COMPOSANTS,
  type FamilleDS,
} from '../../lib/design';
import { Panneau } from './Panneau';
import { useMoteur } from './moteur';
import { FamilleLaboratoire, FamilleExport, FamilleMesure } from './Familles4';
import { FamilleGrammaire, FamilleJournal } from './Familles5';
import {
  FamilleIdentite, FamilleCouleurs, FamilleTypographie, FamilleGeometrie, RegistreTokens,
} from './Familles1';
import { FamilleBoutons, FamilleChamps, FamilleConteneurs, FamilleMedias } from './Familles2';
import { FamilleEtats, FamilleTemps, FamilleAccessibilite, FamilleModeles } from './Familles3';

/* ---------------------------------------------------------------- la page */

export default function Planche() {
  const [ouverts, setOuverts] = useState<Set<string>>(new Set(['identite', 'couleurs']));
  const [q, setQ] = useState('');
  const [exporte, setExporte] = useState<'aucun' | 'copie' | 'json' | 'echec'>('aucun');
  const [tout, setTout] = useState(false);
  const colRef = useRef<HTMLDivElement>(null);
  const syn = useMemo(() => synthese(), []);

  /* ── le laboratoire ────────────────────────────────────────────────────
     `actif` vaut FALSE au départ : la planche s'ouvre exactement comme dans
     la V1, avec ses valeurs réelles. Le premier geste dans le panneau
     l'active — personne ne se retrouve devant une page transformée sans
     l'avoir demandé. */
  const moteur = useMoteur();
  const [reglagesActifs, setReglagesActifs] = useState(false);
  const [panneauOuvert, setPanneauOuvert] = useState(false);

  const activer = useCallback((v: boolean) => {
    setReglagesActifs(v);
    if (v) setPanneauOuvert(true);
  }, []);

  /* Toute modification d'un réglage active l'application : on ne peut pas
     tourner un curseur sans que quelque chose bouge, ce serait un faux
     contrôle. Le bouton reste là pour revenir aux valeurs d'origine. */
  useEffect(() => {
    /* `modifie` passe à true au premier réglage, quelle que soit la portée.
       C'est le seul signal fiable : comparer l'objet à ETAT_DEFAUT ne
       fonctionnerait pas au départ, puisque c'est exactement la référence. */
    if (moteur.etat.modifie) setReglagesActifs(true);
  }, [moteur.etat.modifie]);

  const basculer = useCallback((id: string) => {
    setOuverts((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const toutBasculer = useCallback(() => {
    setTout((t) => {
      setOuverts(t ? new Set() : new Set(PLANCHES.map((p) => p.id)));
      return !t;
    });
  }, []);

  const exporter = useCallback(async (format: 'json' | 'copie') => {
    const data = JSON.stringify(exporterRegistre(), null, 2);
    if (format === 'copie') {
      try {
        await navigator.clipboard.writeText(data);
        setExporte('copie');
      } catch {
        setExporte('echec');
      }
      return;
    }
    /* Un fichier, téléchargé localement. Aucun envoi, aucun stockage. */
    try {
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aime-design-system-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setExporte('json');
    } catch {
      setExporte('echec');
    }
  }, []);

  const filtrees = useMemo(() => {
    if (!q.trim()) return PLANCHES;
    const p = q.trim().toLowerCase();
    const famillesQuiContiennent = new Set<FamilleDS>(
      COMPOSANTS.filter((c) => `${c.nom} ${c.id} ${c.source} ${c.usage}`.toLowerCase().includes(p)).map((c) => c.famille),
    );
    return PLANCHES.filter((f) => `${f.titre} ${f.sous} ${f.objectif} ${f.numero}`.toLowerCase().includes(p) || famillesQuiContiennent.has(f.id));
  }, [q]);

  const sauter = (id: string) => {
    setOuverts((prev) => new Set(prev).add(id));
    /* L'élément n'existe qu'après le rendu de la famille repliée. */
    requestAnimationFrame(() => {
      const el = document.getElementById(`ds-${PLANCHES.find((p) => p.id === id)?.numero}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <div
      className={`ds-page ${reglagesActifs ? 'ds-regle' : ''} ds-univers-${moteur.etat.global.univers === 'jour' ? 'jour' : moteur.etat.global.univers === 'monochrome' ? 'mono' : 'nuit'}`}
      data-moteur={reglagesActifs ? 'actif' : 'origine'}
      data-univers={moteur.etat.global.univers}
      style={reglagesActifs ? (moteur.variables as React.CSSProperties) : undefined}
    >
      {/* ---------------------------------------------------------- entête */}
      <header className="ds-entete">
        <div className="ds-entete-gauche">
          <div className="ds-kicker">AIME® · Living Design System</div>
          <h1 className="ds-titre">La planche maître</h1>
          <p className="ds-sous-titre">
            Une source. Plusieurs expressions. Des relations maîtrisées.
            <br />
            <span className="ds-dim">Conçu en France. Pensé pour tous — du chaos à l’harmonie.</span>
          </p>
        </div>
        <div className="ds-entete-chiffres">
          <div><span className="ds-num-grand">{syn.composants}</span><span className="ds-dim">composants décrits</span></div>
          <div><span className="ds-num-grand">{syn.tokens}</span><span className="ds-dim">tokens</span></div>
          <div><span className="ds-num-grand">{syn.ecarts}</span><span className="ds-dim">écarts mesurés</span></div>
          <div><span className="ds-num-grand">{syn.styles}</span><span className="ds-dim">styles de texte</span></div>
        </div>
      </header>

      {/* ------------------------------------------------------- la boussole */}
      <div className="ds-commande">
        <div className="ds-recherche">
          <span className="ds-recherche-ic" aria-hidden>⌕</span>
          <input
            className="ds-recherche-champ"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Chercher un composant, un token, une famille…"
            aria-label="Chercher dans le Design System"
          />
          {q && <button className="ds-recherche-effacer" onClick={() => setQ('')} aria-label="Effacer la recherche">✕</button>}
        </div>
        <button className="ds-btn ds-btn-ghost" onClick={toutBasculer}>
          {tout ? 'Tout replier' : 'Tout déplier'}
        </button>
        <div className="ds-export">
          <button className="ds-btn ds-btn-ghost" onClick={() => void exporter('json')}>Exporter le registre</button>
          <button className="ds-btn ds-btn-nu ds-petit" onClick={() => void exporter('copie')}>Copier</button>
          {exporte === 'copie' && <span className="ds-export-ok" role="status">Copié dans le presse-papier.</span>}
          {exporte === 'json' && <span className="ds-export-ok" role="status">Registre téléchargé.</span>}
          {exporte === 'echec' && <span className="ds-export-ko" role="alert">Export impossible dans ce contexte.</span>}
        </div>
        <span className="ds-dim ds-petit ds-commande-note">
          {exporterRegistre().architecture.join(' → ')}
        </span>
      </div>

      <div className="ds-corps">
        {/* ------------------------------------------------ sommaire ancré */}
        <nav className="ds-sommaire" aria-label="Les douze familles du Design System" ref={colRef}>
          <div className="ds-sommaire-titre">
            <span>Sommaire</span>
            <span className="ds-dim ds-petit">{filtrees.length}/12</span>
          </div>
          {filtrees.map((f) => {
            const ouvert = ouverts.has(f.id);
            const n = syn.parFamille[f.id] ?? 0;
            return (
              <button
                key={f.id}
                className={`ds-sommaire-item ${ouvert ? 'on' : ''}`}
                onClick={() => sauter(f.id)}
                aria-current={ouvert ? 'true' : undefined}
              >
                <span className="ds-sommaire-num ds-mono">{f.numero}</span>
                <span className="ds-sommaire-nom">{f.titre}</span>
                {n > 0 && <span className="ds-sommaire-compte ds-num">{n}</span>}
              </button>
            );
          })}
          <div className="ds-sommaire-pied">
            <span className="ds-dim ds-petit">{syn.existants} existants · {syn.proposes} proposés</span>
            <span className="ds-dim ds-petit">{syn.a11yEchecs} échec(s) a11y</span>
          </div>
        </nav>

        {/* ------------------------------------------------ les douze familles */}
        <main className="ds-familles">
          {filtrees.map((f) => {
            const ouvert = ouverts.has(f.id);
            return (
              <div key={f.id} className={`ds-famille-enveloppe ${ouvert ? 'ouverte' : ''}`}>
                <button className="ds-famille-barre" onClick={() => basculer(f.id)} aria-expanded={ouvert}>
                  <span className="ds-famille-barre-num ds-mono">{f.numero}</span>
                  <span className="ds-famille-barre-titre">{f.titre}</span>
                  <span className="ds-famille-barre-sous ds-dim">{f.sous}</span>
                  <span className="ds-famille-barre-objectif ds-petit">{f.objectif}</span>
                  <span className="ds-famille-barre-chevron" aria-hidden>{ouvert ? '−' : '+'}</span>
                </button>
                {ouvert && <div className="ds-famille-contenu">{contenu(f.id, moteur)}</div>}
              </div>
            );
          })}

          {filtrees.length === 0 && (
            <div className="ds-vide">
              <p>Aucune famille ne correspond à « {q} ».</p>
              <button className="ds-btn ds-btn-ghost" onClick={() => setQ('')}>Tout revoir</button>
            </div>
          )}

          {/* ------------------------------------------------ le registre */}
          <RegistreTokens />

          {/* ---------------------------------------------------- signature */}
          <footer className="ds-pied">
            <div className="ds-pied-marque">AIME®</div>
            <p className="ds-pied-signe">
              Une source. Plusieurs expressions. Des relations maîtrisées.
              <br />
              <span className="ds-dim">La complexité n’est plus votre problème.</span>
            </p>
            <p className="ds-petit ds-dim">
              Planche de démonstration, privée. Aucun réglage n’est appliqué, aucune donnée n’est modifiée.
              Les contrastes sont calculés selon WCAG 2.2 ; aucune conformité globale n’est déclarée.
            </p>
          </footer>
        </main>
      </div>

      {/* ─────────────────────────────────────────── la barre flottante ──
          Elle est le centre de contrôle : dix catégories repliables, trois
          portées, l'interrupteur d'univers. Elle vit en `position: fixed`,
          donc elle ne participe pas au flux de la planche. */}
      <Panneau
        moteur={moteur}
        ouvert={panneauOuvert}
        onOuvrir={setPanneauOuvert}
        actif={reglagesActifs}
        onActif={activer}
      />
    </div>
  );
}

/** Le corps d'une famille. Une seule table de correspondance, lisible.
 *  Le moteur est passé explicitement aux deux familles qui en ont besoin :
 *  pas de contexte global, pas de variable de module — une dépendance visible. */
function contenu(id: FamilleDS, moteur: ReturnType<typeof useMoteur>) {
  switch (id) {
    case 'identite': return <FamilleIdentite />;
    case 'couleurs': return <FamilleCouleurs />;
    case 'typographie': return <FamilleTypographie />;
    case 'geometrie': return <FamilleGeometrie />;
    case 'boutons': return <FamilleBoutons />;
    case 'champs': return <FamilleChamps />;
    case 'conteneurs': return <FamilleConteneurs />;
    case 'medias': return <FamilleMedias />;
    case 'etats': return <FamilleEtats />;
    case 'temps': return <FamilleTemps />;
    case 'accessibilite': return <FamilleAccessibilite />;
    case 'modeles': return <FamilleModeles />;
    /* La V2 : le laboratoire a besoin du moteur, l'export aussi. Les deux
       sont montés dans `Planche` parce qu'ils partagent son état. */
    case 'laboratoire': return <FamilleLaboratoire moteur={moteur} />;
    case 'export': return <FamilleExport moteur={moteur} />;
    case 'mesure': return <FamilleMesure />;
    case 'grammaire': return <FamilleGrammaire />;
    case 'journal': return <FamilleJournal />;
  }
}
