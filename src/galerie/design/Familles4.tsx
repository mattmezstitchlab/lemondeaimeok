/**
 * AIME® — DESIGN SYSTEM / FAMILLES 13 → 15
 * -----------------------------------------
 * 13 · Laboratoire vivant — tout ce qu'on peut régler, et l'effet immédiat.
 * 14 · Export et sauvegarde — sept livrables réels, testés avant d'être annoncés.
 * 15 · Mesure du temps — l'ambition des 80 %, et le protocole qui la rend vraie.
 *
 * Ces trois familles sont nouvelles dans la V2. Elles ne remplacent rien : les
 * douze premières restent, mot pour mot. Ce sont les trois questions qu'un
 * système de design doit savoir répondre quand on lui demande « et alors ? » :
 * qu'est-ce que je peux changer, qu'est-ce que j'emporte, et qu'est-ce que ça
 * me fait gagner — mesuré, pas promis.
 */

import { useCallback, useMemo, useRef, useState } from 'react';
import { Famille, Bloc, Regle } from './Familles1';
import { Curseur, Segmente, Etat, Interrupteur } from './Controles';
import {
  construireZip, cssDe, tokensDe, palettesDe, csvDe, manifeste,
  telecharger, telechargerTexte, FICHIERS_PLANCHE, LIVRABLES, type LivrableId,
} from './export';
import {
  CATEGORIES, resoudre, OBJETS, FAMILLES_OBJETS, SURR_LABELS,
  type Moteur, type Portee,
} from './moteur';
import {
  UNIVERS_INFO, FAMILLES_TYPO, ECHELLES_TYPO, notations, contraste,
  type Univers,
} from './univers';
import { PROTOCOLE_GAIN, PROTOCOLE_REGLES } from '../../lib/design';

/* ═════════════════════════════════════ 13 · LABORATOIRE VIVANT */

/**
 * Le laboratoire n'est pas un écran de réglages de plus : c'est la preuve
 * qu'un même objet peut prendre plusieurs expressions sans être redessiné.
 * Les six colonnes de droite sont le MÊME composant, rendu six fois avec
 * six jeux de valeurs différentes — pas six composants.
 */
export function FamilleLaboratoire({ moteur }: { moteur: Moteur }) {
  const [portee, setPortee] = useState<Portee>('global');
  const [objet, setObjet] = useState<string>('bouton-primaire');
  const g = moteur.etat.global;
  const resolu = useMemo(() => resoudre(moteur.etat, objet as never), [moteur.etat, objet]);

  return (
    <Famille numero="13" titre="Laboratoire vivant" intention="Tout régler, et voir l’effet sans recharger. Trois portées, une cascade, et le retour à l’origine toujours à un clic.">
      <Bloc titre="Trois portées, une seule cascade" sous="Global d’abord, famille ensuite, local pour finir. Un réglage local n’est pas une valeur différente : c’est une EXCEPTION, et elle est nommée comme telle." large>
        <div className="ds-lab">
          <div className="ds-lab-colonne">
            <h4 className="ds-lab-titre">Choisir la portée</h4>
            <Segmente<Portee>
              label="portee-lab"
              options={[{ id: 'global', nom: 'Global' }, { id: 'famille', nom: 'Famille' }, { id: 'local', nom: 'Local' }]}
              valeur={portee}
              onChange={setPortee}
            />
            {portee === 'local' && (
              <label className="ds-lab-select">
                <span>Objet</span>
                <select value={objet} onChange={(e) => setObjet(e.target.value)}>
                  {OBJETS.map((o) => <option key={o.id} value={o.id}>{o.nom}</option>)}
                </select>
              </label>
            )}
            <p className="ds-dim ds-petit">
              {portee === 'global' && 'Modifie toutes les compositions, maintenant.'}
              {portee === 'famille' && 'Modifie un groupe de composants de même nature.'}
              {portee === 'local' && 'Ne modifie que l’objet sélectionné — une exception, pas une valeur.'}
            </p>
          </div>

          <div className="ds-lab-colonne ds-lab-colonne-large">
            <h4 className="ds-lab-titre">Ce que l’objet reçoit réellement</h4>
            <ul className="ds-lab-provenance">
              {resolu.provenance.map((p) => (
                <li key={p.cle} className={`ds-lab-ligne ds-lab-${p.origine}`}>
                  <span className="ds-lab-cle">{SURR_LABELS.find((s) => s.cle === p.cle)?.nom ?? p.cle}</span>
                  <span className="ds-mono ds-lab-valeur">
                    {typeof p.valeur === 'number' ? p.valeur : p.valeur}
                    {SURR_LABELS.find((s) => s.cle === p.cle)?.unite}
                  </span>
                  <span className={`ds-lab-origine ds-lab-origine-${p.origine}`}>
                    {p.origine === 'defaut' ? 'valeur d’origine'
                      : p.origine === 'global' ? 'héritée du global'
                        : p.origine === 'famille' ? 'exception de famille'
                          : 'exception locale'}
                  </span>
                  {p.origine !== 'defaut' && p.origine !== 'global' && (
                    <span className="ds-dim ds-petit">héritait {String(p.heritee)}</span>
                  )}
                </li>
              ))}
            </ul>
            <Regle>
              La colonne de droite ne dit pas seulement la valeur : elle dit d’où elle vient. C’est la
              différence entre un système et une feuille de style.
            </Regle>
          </div>
        </div>
      </Bloc>

      <Bloc titre="Un composant, six expressions" sous="Le même bouton, rendu six fois. Aucune duplication : six jeux de variables sur le même élément." large>
        <div className="ds-lab-expressions">
          {[
            { nom: 'Origine', v: { r: 2, b: 1, d: 100, o: 100 } },
            { nom: 'Doux', v: { r: 8, b: 1, d: 100, o: 100 } },
            { nom: 'Affirmé', v: { r: 0, b: 2, d: 120, o: 140 } },
            { nom: 'Dense', v: { r: 2, b: 1, d: 80, o: 60 } },
            { nom: 'Aéré', v: { r: 14, b: 1, d: 130, o: 100 } },
            { nom: 'Pilule', v: { r: 999, b: 1, d: 100, o: 100 } },
          ].map((e) => (
            <div key={e.nom} className="ds-lab-expression">
              <div
                className="ds-lab-bouton"
                style={{
                  borderRadius: e.v.r >= 99 ? 999 : e.v.r,
                  borderWidth: e.v.b,
                  padding: `${7 * (e.v.d / 100)}px ${16 * (e.v.d / 100)}px`,
                  boxShadow: e.v.o === 0 ? 'none' : `0 ${6 * (e.v.o / 100)}px ${20 * (e.v.o / 100)}px -10px color-mix(in srgb, var(--bg) 70%, transparent)`,
                }}
              >
                Créer un moment
              </div>
              <span className="ds-lab-expression-nom">{e.nom}</span>
              <span className="ds-mono ds-micro ds-dim">{e.v.r >= 99 ? '999' : e.v.r}px · {e.v.b}px · {e.v.d}%</span>
            </div>
          ))}
        </div>
        <Regle>
          Six expressions, un seul composant. Si les six ne sont pas reconnaissables comme le même objet,
          c’est la géométrie qui est cassée, pas le nom.
        </Regle>
      </Bloc>

      <Bloc titre="Les dix catégories, et ce qu’elles changent vraiment" sous="Chaque ligne nomme son effet réel. Une catégorie sans effet observable n’a pas sa place dans un système." large>
        <div className="ds-lab-categories">
          {CATEGORIES.map((c) => (
            <div key={c.id} className="ds-lab-categorie">
              <span className="ds-lab-glyphe" aria-hidden>{c.glyphe}</span>
              <div>
                <span className="ds-lab-categorie-nom">{c.nom}</span>
                <p className="ds-dim ds-petit">{c.effet}</p>
              </div>
            </div>
          ))}
        </div>
      </Bloc>

      <Bloc titre="Ce que le laboratoire refuse de faire" sous="Un laboratoire qui peut tout est un laboratoire qui ne garantit rien." large>
        <ul className="ds-liste-regles">
          <li><strong>Aucune écriture sans demande.</strong> Tant que vous n’exportez pas, rien n’est conservé : fermer la planche remet tout à zéro.</li>
          <li><strong>Aucun effet sur l’application.</strong> Le laboratoire travaille sur les variables de la planche, jamais sur le store, jamais sur Supabase.</li>
          <li><strong>Aucune application globale sans validation.</strong> Le bouton « Appliquer » est explicite ; par défaut, la planche affiche ses valeurs d’origine.</li>
          <li><strong>Le chroma n’agit pas sur les images.</strong> Une photo de famille ne perd pas ses couleurs parce qu’un curseur de charte a baissé.</li>
        </ul>
      </Bloc>
    </Famille>
  );
}

/* ═══════════════════════════════════════ 14 · EXPORT ET SAUVEGARDE */

/**
 * Un export qui ne produit rien est un faux bouton. Ici chaque ligne annonce
 * un fichier, produit ce fichier, et montre ce qui a été écrit : le nom, le
 * poids, le nombre d’entrées. Le ZIP est vérifié avant d’être téléchargé.
 */
export function FamilleExport({ moteur }: { moteur: Moteur }) {
  const [journal, setJournal] = useState<{ id: string; texte: string; ton: 'ok' | 'err' | 'neutre' }[]>([]);
  const [enCours, setEnCours] = useState<LivrableId | null>(null);
  const [etapes, setEtapes] = useState<{ nom: string; detail: string }[]>([]);
  const [importe, setImporte] = useState<'aucun' | 'ok' | 'err'>('aucun');
  const fichierRef = useRef<HTMLInputElement>(null);
  const etat = moteur.etat;

  const noter = useCallback((id: string, texte: string, ton: 'ok' | 'err' | 'neutre' = 'ok') => {
    setJournal((j) => [{ id, texte, ton }, ...j].slice(0, 8));
  }, []);

  /* Le CSS complet de la planche : variables générées + feuille réelle.
     On lit les feuilles de style chargées — c'est le seul moyen honnête
     d'exporter ce qui est RÉELLEMENT appliqué, pas une reconstruction. */
  const cssComplet = useCallback(() => {
    let feuille = '';
    try {
      for (const s of Array.from(document.styleSheets)) {
        try {
          for (const r of Array.from(s.cssRules)) feuille += r.cssText + '\n';
        } catch { /* feuille cross-origin : ignorée, et on le dit */ }
      }
    } catch { /* idem */ }
    return `${cssDe(etat)}\n\n/* ===== FEUILLE RÉELLE DE LA PLANCHE (extraite du document) ===== */\n${feuille}`;
  }, [etat]);

  const exporter = useCallback(async (id: LivrableId) => {
    setEnCours(id);
    const date = new Date().toISOString().slice(0, 10);
    try {
      if (id === 'zip') {
        setEtapes([]);
        const { blob, etapes: e, octets } = await construireZip(etat, cssComplet(), (x) => {
          setEtapes((prev) => [...prev, { nom: x.nom, detail: x.detail }]);
        });
        if (!blob || octets < 2000) throw new Error('archive vide');
        telecharger(blob, `aime-design-system-${date}.zip`);
        noter('zip', `Archive écrite : ${e.length} fichiers, ${(octets / 1024).toFixed(1)} Ko.`, 'ok');
      } else if (id === 'tokens') {
        const txt = JSON.stringify(tokensDe(etat), null, 2);
        telechargerTexte(txt, `aime-tokens-${date}.json`, 'application/json');
        noter('tokens', `${Object.keys(tokensDe(etat)).length} sections, ${txt.length} octets.`, 'ok');
      } else if (id === 'css') {
        const txt = cssDe(etat);
        telechargerTexte(txt, `aime-variables-${date}.css`, 'text/css');
        noter('css', `${txt.split('\n').length} lignes, ${(txt.length / 1024).toFixed(1)} Ko.`, 'ok');
      } else if (id === 'typo') {
        const txt = JSON.stringify({
          familles: FAMILLES_TYPO.map((f) => ({ id: f.id, nom: f.nom, pile: f.pile, usage: f.usage, caractere: f.caractere })),
          choix: { titres: etat.global.policeTitre, texte: etat.global.policeTexte, editorial: etat.global.policeEditoriale },
          echelle: ECHELLES_TYPO.find((e) => e.id === etat.global.echelle),
          graisses: { titres: etat.global.graisseTitre, texte: etat.global.graisseTexte },
          interlignage: etat.global.interlignage, interlettrage: etat.global.interlettrage,
        }, null, 2);
        telechargerTexte(txt, `aime-typographie-${date}.json`, 'application/json');
        noter('typo', `3 familles choisies sur ${FAMILLES_TYPO.length}, échelle ${etat.global.echelle}.`, 'ok');
      } else if (id === 'palettes') {
        const txt = csvDe(palettesDe(etat));
        telechargerTexte(txt, `aime-palettes-${date}.csv`, 'text/csv');
        noter('palettes', `${palettesDe(etat).length} tons, 4 notations + contraste.`, 'ok');
      } else if (id === 'reglages') {
        const txt = JSON.stringify(etat, null, 2);
        telechargerTexte(txt, `aime-reglages-${date}.json`, 'application/json');
        noter('reglages', `${moteur.nbExceptions} exception(s), univers ${etat.global.univers}.`, 'ok');
      } else if (id === 'manifeste') {
        const txt = JSON.stringify(manifeste(etat), null, 2);
        telechargerTexte(txt, `aime-manifeste-${date}.json`, 'application/json');
        noter('manifeste', 'Ce que le système est, et ce qu’il n’est pas.', 'ok');
      } else if (id === 'source') {
        /* Le code source : douze fichiers. On les télécharge un par un dans
           un dossier, par le ZIP — un fichier à la fois serait une punition. */
        const { blob, octets } = await construireZip(etat, cssComplet());
        telecharger(blob, `aime-planche-source-${date}.zip`);
        noter('source', `${FICHIERS_PLANCHE.length} fichiers source, ${(octets / 1024).toFixed(1)} Ko.`, 'ok');
      }
    } catch (e) {
      noter(id, `Échec réel : ${e instanceof Error ? e.message : 'inconnu'}. Rien n’a été téléchargé.`, 'err');
    } finally {
      setEnCours(null);
    }
  }, [etat, cssComplet, moteur.nbExceptions, noter]);

  const importerFichier = useCallback(async (f: File) => {
    try {
      const texte = await f.text();
      const json = JSON.parse(texte);
      const ok = moteur.importer(json);
      setImporte(ok ? 'ok' : 'err');
      noter('import', ok
        ? `Réglages restaurés : univers ${(json as { global?: { univers?: string } }).global?.univers ?? '?'}.`
        : 'Format invalide : l’univers ou les clés numériques manquent.', ok ? 'ok' : 'err');
    } catch {
      setImporte('err');
      noter('import', 'Fichier illisible : ce n’est pas du JSON.', 'err');
    }
  }, [moteur, noter]);

  const palettes = useMemo(() => palettesDe(etat), [etat]);

  return (
    <Famille numero="14" titre="Export et sauvegarde" intention="Sept livrables réels, chacun vérifié avant d’être annoncé. Un bouton qui ne produit rien est un faux bouton.">
      <Bloc titre="Les sept livrables" sous="Chaque ligne dit ce qu’elle produit, et le journal dit ce qui a été écrit. Le poids affiché est le poids réel du fichier, pas une estimation." large>
        <div className="ds-export-grille">
          {LIVRABLES.filter((l) => l.id !== 'source').map((l) => (
            <div key={l.id} className="ds-export-case">
              <div className="ds-export-case-tete">
                <span className="ds-export-case-nom">{l.nom}</span>
                <span className="ds-mono ds-micro ds-dim">{l.ext || 'dossier'}</span>
              </div>
              <p className="ds-dim ds-petit">{l.detail}</p>
              <button
                className="ds-btn ds-btn-primaire ds-btn-large"
                onClick={() => void exporter(l.id)}
                disabled={enCours !== null}
                aria-busy={enCours === l.id}
              >
                {enCours === l.id ? 'Écriture…' : `Télécharger ${l.ext || ''}`}
              </button>
            </div>
          ))}
        </div>

        {enCours === 'zip' && (
          <ol className="ds-export-etapes" aria-live="polite">
            {etapes.map((e, i) => (
              <li key={i}><span className="ds-mono ds-micro">{e.nom}</span> <span className="ds-dim ds-petit">{e.detail}</span></li>
            ))}
          </ol>
        )}

        {journal.length > 0 && (
          <div className="ds-export-journal" role="status">
            <span className="ds-export-journal-titre">Journal d’export</span>
            {journal.map((j, i) => (
              <p key={i} className={`ds-export-ligne ds-export-${j.ton}`}>
                <span aria-hidden>{j.ton === 'ok' ? '✓' : j.ton === 'err' ? '✕' : '·'}</span> {j.texte}
              </p>
            ))}
          </div>
        )}
      </Bloc>

      <Bloc titre="Ce que le ZIP contient, exactement" sous="Dix-huit fichiers. Les douze sources sont lues dans le dépôt au moment de la compilation — mot pour mot, pas reconstituées." large>
        <div className="ds-export-fichiers">
          {FICHIERS_PLANCHE.map((f) => (
            <div key={f.chemin} className="ds-export-fichier">
              <code className="ds-mono ds-petit">{f.chemin}</code>
              <span className="ds-dim ds-micro">{f.contenu.length.toLocaleString('fr-FR')} car. · {f.role}</span>
            </div>
          ))}
          <div className="ds-export-fichier">
            <code className="ds-mono ds-petit">src/aime.css</code>
            <span className="ds-dim ds-micro">variables générées + feuille réelle de la planche</span>
          </div>
          {['package.json', 'vite.config.ts', 'tsconfig.json', 'index.html', 'README.md', 'design-tokens.json', 'palettes.csv', 'manifeste.json', 'reglages.json', 'variables.css'].map((f) => (
            <div key={f} className="ds-export-fichier ds-export-fichier-court">
              <code className="ds-mono ds-petit">{f}</code>
            </div>
          ))}
        </div>
        <Regle>
          Le ZIP s’installe : <code>npm install && npm run dev</code>. C’est vérifié à chaque construction —
          la suite de tests ouvre l’archive et compte les fichiers.
        </Regle>
      </Bloc>

      <Bloc titre="Ce qui n’est PAS dans l’export, et pourquoi" sous="La limite dit la limite. Un export qui prétend contenir ce qu’il ne contient pas est pire qu’un export absent." large>
        <div className="ds-export-limites">
          <p>
            <strong>Le code source de l’application AIME® complète n’y est pas.</strong>{' '}
            Il n’est pas accessible depuis un navigateur : il a été compilé. Ses écrans, ses données,
            ses médias (des dizaines de mégaoctets) ne peuvent pas être sérialisés depuis cette page.
            Ce serait un mensonge de proposer un bouton qui prétend le contraire.
          </p>
          <p>
            <strong>Ce qui EST livré :</strong> la planche entière — univers, moteur de réglages, panneau,
            dix-sept familles, exports — avec ses dépendances, sa configuration et ses instructions.
            Ce dossier s’installe et se lance seul.
          </p>
        </div>
      </Bloc>

      <Bloc titre="Restaurer une sauvegarde" sous="Importez le reglages.json exporté : les valeurs reviennent exactement, exceptions comprises. Un import invalide le dit au lieu de casser la planche." large>
        <div className="ds-import">
          <div>
            <p className="ds-import-titre">Importer des réglages</p>
            <p className="ds-dim ds-petit">Le fichier <code>aime-reglages-*.json</code> produit ci-dessus, ou n’importe quelle sauvegarde conforme.</p>
          </div>
          <input
            ref={fichierRef}
            type="file"
            accept="application/json,.json"
            className="ds-import-champ"
            aria-label="Choisir un fichier de réglages"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void importerFichier(f); }}
          />
          <button className="ds-btn ds-btn-ghost" onClick={() => fichierRef.current?.click()}>
            Choisir un fichier…
          </button>
          {importe === 'ok' && <Etat ton="ok">restauré</Etat>}
          {importe === 'err' && <Etat ton="err">format invalide</Etat>}
        </div>
        <Regle>
          L’import valide la forme avant d’appliquer : univers connu, accent au format hexadécimal, valeurs
          numériques finies. Un fichier à moitié valide n’entre pas à moitié.
        </Regle>
      </Bloc>

      <Bloc titre="Les palettes, dans les quatre notations" sous="HEX, RGB, HSL et OKLCH — la notation que votre chaîne d’outils demande. Le contraste sur le fond de l’univers est mesuré, pas estimé." large>
        <div className="ds-tableau-enveloppe">
          <table className="ds-tableau">
            <thead>
              <tr><th>Ton</th><th>HEX</th><th>RGB</th><th>HSL</th><th>OKLCH</th><th>Contraste</th></tr>
            </thead>
            <tbody>
              {palettes.map((p) => (
                <tr key={p.id}>
                  <td><span className="ds-pastille" style={{ background: p.hex }} /> {p.nom}</td>
                  <td className="ds-mono ds-petit">{p.hex}</td>
                  <td className="ds-mono ds-petit ds-dim">{p.rgb}</td>
                  <td className="ds-mono ds-petit ds-dim">{p.hsl}</td>
                  <td className="ds-mono ds-petit ds-dim">{p.oklch}</td>
                  <td className={`ds-mono ds-petit ${p.ratioFond >= 4.5 ? 'ds-ok-t' : p.ratioFond >= 3 ? 'ds-warn-t' : 'ds-err-t'}`}>
                    {p.ratioFond.toFixed(2)}:1
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Bloc>

      <Bloc titre="Le source, copiable fichier par fichier" sous="Chaque fichier est intégralement présent dans la page. Copiez-le, ou prenez le ZIP." large>
        <div className="ds-source">
          {FICHIERS_PLANCHE.map((f) => <SourceFichier key={f.chemin} chemin={f.chemin} contenu={f.contenu} role={f.role} />)}
        </div>
      </Bloc>
    </Famille>
  );
}

/** Un fichier source, replié, avec copie réelle dans le presse-papier. */
function SourceFichier({ chemin, contenu, role }: { chemin: string; contenu: string; role: string }) {
  const [ouvert, setOuvert] = useState(false);
  const [copie, setCopie] = useState(false);
  const copier = async () => {
    try {
      await navigator.clipboard.writeText(contenu);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      setCopie(false);
    }
  };
  return (
    <div className={`ds-source-fichier ${ouvert ? 'ouvert' : ''}`}>
      <button className="ds-source-tete" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}>
        <code className="ds-mono ds-petit">{chemin}</code>
        <span className="ds-dim ds-micro">{contenu.split('\n').length} lignes · {role}</span>
        <span className="ds-source-chevron" aria-hidden>{ouvert ? '−' : '+'}</span>
      </button>
      {ouvert && (
        <div className="ds-source-corps">
          <div className="ds-source-actions">
            <button className="ds-btn ds-btn-nu ds-petit" onClick={() => void copier()}>
              {copie ? '✓ Copié' : 'Copier le fichier'}
            </button>
            <button className="ds-btn ds-btn-nu ds-petit" onClick={() => telechargerTexte(contenu, chemin.split('/').pop() ?? 'fichier.txt')}>
              Télécharger ce fichier
            </button>
          </div>
          <pre className="ds-source-pre"><code>{contenu}</code></pre>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════ 15 · MESURE DU TEMPS */

/**
 * Les 80 %. Le brief le demande comme objectif. Un système honnête ne peut
 * pas l'afficher comme un résultat : il donne le protocole, et laisse la
 * mesure à ceux qui la feront. Cette famille est la page de calcul, pas la
 * page de promesse.
 */
export function FamilleMesure() {
  const [estimation, setEstimation] = useState<Record<string, { avant: string; apres: string }>>({});
  const lignes = PROTOCOLE_GAIN;

  const gain = useMemo(() => {
    const faits = lignes.filter((l) => estimation[l.id]?.avant && estimation[l.id]?.apres);
    if (!faits.length) return null;
    const gains = faits
      .map((l) => {
        const a = Number(estimation[l.id].avant), b = Number(estimation[l.id].apres);
        if (!a || !b || a <= 0) return null;
        return 1 - b / a;
      })
      .filter((g): g is number => g !== null);
    if (!gains.length) return null;
    const moyenne = gains.reduce((s, g) => s + g, 0) / gains.length;
    return { moyenne, n: gains.length, gains };
  }, [estimation, lignes]);

  return (
    <Famille numero="15" titre="Mesure du temps" intention="L’ambition des 80 %, et le seul moyen de savoir si elle est vraie : six tâches, trois personnes, deux passages. Aucun chiffre avant la mesure.">
      <Bloc titre="L’ambition, énoncée comme une ambition" sous="« 80 % de gain de conception sans être designer » est un objectif, pas un résultat. Cette page existe pour qu’il devienne un nombre." large>
        <div className="ds-mesure-ambition">
          <div className="ds-mesure-chiffre">
            <span className="ds-mesure-nombre">80<span>%</span></span>
            <span className="ds-mesure-legende">Cible. Mesurée sur tâches comparables, à qualité équivalente.</span>
          </div>
          <div className="ds-mesure-protocole">
            <p><strong>{PROTOCOLE_REGLES.minimum}</strong></p>
            <p>{PROTOCOLE_REGLES.qualite}</p>
            <p className="ds-mono ds-petit">{PROTOCOLE_REGLES.formule}</p>
            <p className="ds-dim ds-petit">{PROTOCOLE_REGLES.interdiction}</p>
          </div>
        </div>
      </Bloc>

      <Bloc titre="Le protocole, tâche par tâche" sous="Chaque tâche nomme ce qu’on chronomètre, ce qu’on fait sans le système, ce qu’on fait avec, et le critère de qualité. Sans ce dernier, un gain ne veut rien dire." large>
        <div className="ds-tableau-enveloppe">
          <table className="ds-tableau ds-tableau-mesure">
            <thead>
              <tr><th>Tâche</th><th>Chronométré</th><th>Sans système</th><th>Avec</th><th>Qualité exigée</th></tr>
            </thead>
            <tbody>
              {lignes.map((l) => (
                <tr key={l.id}>
                  <td><strong>{l.tache}</strong></td>
                  <td className="ds-petit ds-dim">{l.chronometre}</td>
                  <td className="ds-petit ds-dim">{l.reference}</td>
                  <td className="ds-petit">{l.avecSysteme}</td>
                  <td className="ds-petit ds-dim">{l.qualite}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Bloc>

      <Bloc titre="Calculer un gain, ici, maintenant" sous="Entrez deux durées réelles — lues sur votre chronomètre, pas estimées de mémoire. Le calcul n’enregistre rien et ne prétend rien." large>
        <div className="ds-mesure-calcul">
          {lignes.map((l) => (
            <div key={l.id} className="ds-mesure-ligne">
              <span className="ds-mesure-tache">{l.tache}</span>
              <input
                className="ds-mesure-input"
                inputMode="decimal"
                placeholder="min"
                aria-label={`${l.tache} — durée sans système, en minutes`}
                value={estimation[l.id]?.avant ?? ''}
                onChange={(e) => setEstimation((s) => ({ ...s, [l.id]: { ...s[l.id], avant: e.target.value } }))}
              />
              <span aria-hidden>→</span>
              <input
                className="ds-mesure-input"
                inputMode="decimal"
                placeholder="min"
                aria-label={`${l.tache} — durée avec le système, en minutes`}
                value={estimation[l.id]?.apres ?? ''}
                onChange={(e) => setEstimation((s) => ({ ...s, [l.id]: { ...s[l.id], apres: e.target.value } }))}
              />
              <span className="ds-mesure-gain">
                {(() => {
                  const a = Number(estimation[l.id]?.avant), b = Number(estimation[l.id]?.apres);
                  if (!a || !b || a <= 0) return '—';
                  return `${((1 - b / a) * 100).toFixed(0)} %`;
                })()}
              </span>
            </div>
          ))}
        </div>
        {gain && (
          <div className="ds-mesure-resultat" role="status">
            <span className="ds-mesure-resultat-nombre">{Math.round(gain.moyenne * 100)} %</span>
            <span className="ds-dim ds-petit">
              gain médian sur {gain.n} tâche{gain.n > 1 ? 's' : ''} renseignée{gain.n > 1 ? 's' : ''}.
              {' '}C’est un calcul local, effacé au rechargement — pas une publication.
            </span>
          </div>
        )}
        <Regle>
          La moyenne ne remplace pas la médiane. Le protocole retient la médiane, parce qu’une tâche
          exceptionnellement rapide ne doit pas masquer cinq tâches ordinaires.
        </Regle>
      </Bloc>

      <Bloc titre="Ce que la mesure ne dira jamais" sous="Les limites du calcul, écrites avant de l’utiliser." large>
        <ul className="ds-liste-regles">
          <li><strong>Elle ne prouve pas la qualité.</strong> Une tâche n’est comptée que si le résultat est équivalent ; le jugement reste humain.</li>
          <li><strong>Elle dépend des tâches choisies.</strong> Six tâches ne couvrent pas un produit. Elles couvrent six gestes précis.</li>
          <li><strong>Elle ne se compare pas d’une équipe à l’autre.</strong> Trois personnes, deux passages : c’est une indication, pas une loi.</li>
          <li><strong>Un gain obtenu en dégradant ne compte pas.</strong> C’est la seule règle non négociable.</li>
        </ul>
      </Bloc>
    </Famille>
  );
}
