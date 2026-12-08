/**
 * `?galerie` — ATELIER DE FINALISATION
 * -------------------------------------
 * Une planche de direction artistique, un catalogue et un instrument de
 * validation. Trois espaces :
 *
 *   INVENTAIRE  — tout ce qui existe, par famille, avec vignette réelle.
 *   EXAMEN      — un écran à la fois, en grand, avec sa fiche et son verdict.
 *   DIAGNOSTIC  — les états (vide, dégradé, vierge), les univers, les thèmes,
 *                 et les écarts constatés entre le code et la documentation.
 *
 * Le principe tenu partout : la galerie ne dessine AUCUN écran. Elle met en
 * scène les composants réels, et son seul travail est de choisir lequel
 * montrer. Chaque vignette porte un bouton « Ouvrir » qui appelle la même
 * action que l'application : on arrive sur le vrai écran.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { applyTheme, THEMES } from '../lib/themes';
import { useApp } from '../lib/store';
import { FAMILLES, STATUTS, VERDICTS, ECRANS, inventaire, AIME_ENTREES, SECTIONS_SITE, GESTES, DOCK_WORLD, type Ecran, type FamilleId, type SceneId, type Statut, type Verdict } from '../lib/gallery';
import { examen, echecExamen, lireSurcouche, ecrireSurcouche, type Surcouche } from './examen';
import Vignette, { type Action as VignetteAction } from './Vignette';
import Scene from './Scene';
import { setVignette } from './vignetteDriver';
import Planche from './design/Planche';
import CadranComparatif from './Cadran';

const CLE_VERDICTS = 'aime:galerie:verdicts';
const CLE_NOTE = 'aime:galerie:note:';
type Onglet = 'inventaire' | 'examen' | 'cadran' | 'design' | 'diagnostic';

function lireVerdicts(): Record<string, Verdict> {
  try { return JSON.parse(localStorage.getItem(CLE_VERDICTS) || '{}') as Record<string, Verdict>; } catch { return {}; }
}
function ecrireVerdicts(v: Record<string, Verdict>) {
  try { localStorage.setItem(CLE_VERDICTS, JSON.stringify(v)); } catch { /* quota */ }
}

export default function Galerie() {
  const [pret, setPret] = useState(false);
  const [echec, setEchec] = useState('');
  const [onglet, setOnglet] = useState<Onglet>('inventaire');
  const [focusId, setFocusId] = useState<string | null>(null);
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>(() => lireVerdicts());
  const [filtre, setFiltre] = useState<{ statut: Statut | 'tous'; verdict: Verdict | 'tous'; q: string }>({ statut: 'tous', verdict: 'tous', q: '' });
  const [surcouche, setSurcouche] = useState<Surcouche>(() => lireSurcouche());
  const echappe = useRef(false);

  /* ---- on ne photographie jamais un monde qui n'a pas fini de charger ---- */
  const boot = useApp((s) => s.boot);
  useEffect(() => {
    if (boot === 'loading') return;
    examen.marquerPret();
    const ok = examen.entrer();
    if (!ok) { setEchec(echecExamen() || 'raison inconnue'); return; }
    setPret(true);
    const sortir = () => {
      if (echappe.current) return;
      echappe.current = true;
      examen.sortir();
    };
    window.addEventListener('pagehide', sortir);
    window.addEventListener('beforeunload', sortir);
    return () => {
      window.removeEventListener('pagehide', sortir);
      window.removeEventListener('beforeunload', sortir);
      /* Démonter la galerie rend le monde réel : c'est la sortie normale. */
      examen.sortir();
    };
  }, [boot]);

  /* ---- apparence : surcouche locale, jamais le store ---- */
  useEffect(() => {
    if (!pret) return;
    const base = useApp.getState().settings.theme;
    applyTheme(surcouche.theme ?? base, undefined);
  }, [pret, surcouche.theme]);

  const noter = useCallback((id: string, v: Verdict) => {
    setVerdicts((x) => {
      const next = { ...x, [id]: x[id] === v ? 'a-examiner' : v };
      if (next[id] === 'a-examiner') delete next[id];
      ecrireVerdicts(next);
      return next;
    });
  }, []);

  const fermerEtRendre = useCallback(() => {
    examen.sortir();
    const url = new URL(location.href);
    url.searchParams.delete('galerie');
    location.assign(url.toString());
  }, []);

  /* ---- actions des vignettes : on ouvre le vrai écran, on ne le copie pas ---- */
  const actions: Record<VignetteAction, (e: Ecran) => void> = useMemo(() => ({
    ouvrir: (e) => {
      if (!e.montable && !e.canon) { /* rien : l'aperçu est déjà la vérité */ }
      setVignette(e.scene);
    },
    examiner: (e) => { setFocusId(e.id); setOnglet('examen'); },
    monter: (e) => setVignette(e.scene),
    replacer: () => setVignette('monde-fin'),
  }), []);

  /* ---- Échap : ferme l'examen, ou chevron, ou rend le monde réel ---- */
  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      ev.preventDefault(); ev.stopPropagation();
      if (focusId) setFocusId(null);
      else if (onglet !== 'inventaire') setOnglet('inventaire');
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [focusId, onglet]);

  const inv = inventaire();
  const canon = ECRANS.filter((e) => e.canon !== false);
  const filtreListe = useMemo(() => canon.filter((e) => {
    if (filtre.statut !== 'tous' && e.statut !== filtre.statut) return false;
    const v = verdicts[e.id] ?? 'a-examiner';
    if (filtre.verdict !== 'tous' && v !== filtre.verdict) return false;
    if (filtre.q) { const q = filtre.q.toLowerCase(); if (!(e.nom + ' ' + e.fonction + ' ' + e.fiche.composant).toLowerCase().includes(q)) return false; }
    return true;
  }), [canon, filtre, verdicts]);

  const examenEcran = focusId ? canon.find((e) => e.id === focusId) ?? null : null;

  return (
    <div className="fixed inset-0 overflow-y-auto overflow-x-hidden" style={{ background: 'var(--bg)', color: 'var(--fg)' }} role="main" aria-label="AIME — galerie privée">
      {/* ---------- barre ---------- */}
      <header className="sticky top-0 z-30 border-b" style={{ borderColor: 'var(--faint)', background: 'color-mix(in srgb, var(--bg) 92%, transparent)', backdropFilter: 'blur(24px)' }}>
        <div className="mx-auto px-4 sm:px-7 py-3 flex items-center gap-3 flex-wrap" style={{ maxWidth: 1500 }}>
          <div className="min-w-0">
            <div className="kicker !tracking-[.3em]">AIME · galerie privée</div>
            <h1 className="serif text-[1.15rem] sm:text-[1.35rem] leading-tight">Atelier de finalisation</h1>
          </div>
          <div className="flex items-center gap-1.5 ml-auto">
            {(['inventaire', 'examen', 'cadran', 'design', 'diagnostic'] as Onglet[]).map((o) => (
              <button key={o} onClick={() => { setOnglet(o); if (o !== 'examen') setFocusId(null); }}
                className="chip !px-3.5 !py-2" aria-pressed={onglet === o}
                style={onglet === o ? { background: 'var(--fg)', color: 'var(--ink)', borderColor: 'transparent' } : undefined}>
                {o === 'inventaire' ? `Inventaire · ${canon.length}` : o === 'examen' ? 'Examen' : o === 'cadran' ? 'Cadran · mission 01' : o === 'design' ? 'Design System' : 'Diagnostic'}
              </button>
            ))}
            <button className="chip !px-3.5 !py-2" onClick={fermerEtRendre} title="Rendre le monde réel et revenir à l’application">Quitter</button>
          </div>
        </div>

        {onglet === 'inventaire' && (
          <div className="mx-auto px-4 sm:px-7 pb-3 flex items-center gap-2 flex-wrap" style={{ maxWidth: 1500 }}>
            <input className="field !w-auto min-w-[10rem] flex-1 sm:max-w-[18rem]" placeholder="Chercher un écran, un composant…" value={filtre.q}
              onChange={(e) => setFiltre((f) => ({ ...f, q: e.target.value }))} aria-label="Chercher un écran" />
            <select className="field !w-auto" value={filtre.statut} onChange={(e) => setFiltre((f) => ({ ...f, statut: e.target.value as Statut | 'tous' }))} aria-label="Filtrer par état">
              <option value="tous">Tous les états</option>
              {(Object.keys(STATUTS) as Statut[]).map((k) => <option key={k} value={k}>{STATUTS[k].court} ({inv.statuts[k]})</option>)}
            </select>
            <select className="field !w-auto" value={filtre.verdict} onChange={(e) => setFiltre((f) => ({ ...f, verdict: e.target.value as Verdict | 'tous' }))} aria-label="Filtrer par verdict">
              <option value="tous">Tous les verdicts</option>
              {(['a-examiner', 'valide', 'a-corriger', 'ignore'] as Verdict[]).map((k) => <option key={k} value={k}>{VERDICTS[k].label}</option>)}
            </select>
            {(filtre.statut !== 'tous' || filtre.verdict !== 'tous' || filtre.q) && (
              <button className="chip !px-3" onClick={() => setFiltre({ statut: 'tous', verdict: 'tous', q: '' })}>Effacer</button>
            )}
            <span className="text-[0.86rem] ml-auto" style={{ color: 'var(--dim)' }}>{filtreListe.length} écran{filtreListe.length > 1 ? 's' : ''}</span>
          </div>
        )}
      </header>

      {!pret && boot === 'loading' && (
        <div className="mx-auto px-6 py-24 text-center anim-fade" style={{ maxWidth: 620 }}>
          <div className="serif text-[1.5rem]">Chargement de votre univers…</div>
          <p className="mt-3" style={{ color: 'var(--dim)' }}>La galerie attend que votre monde réel soit chargé avant de le mettre de côté : elle ne photographie jamais un monde à moitié ouvert.</p>
        </div>
      )}

      {!pret && boot !== 'loading' && (
        <div className="mx-auto px-6 py-24 text-center" style={{ maxWidth: 620 }}>
          <div className="serif text-[1.6rem]">Le monde d’examen n’a pas pu être installé.</div>
          <p className="mt-3" style={{ color: 'var(--dim)' }}>La galerie ne s’ouvre pas plutôt que de regarder vos données réelles. Rechargez l’application, puis rouvrez <code>?galerie</code>.</p>
          {echec && <p className="mt-3 text-[0.86rem]" style={{ color: '#f9a8d4' }}>Cause : {echec}</p>}
        </div>
      )}

      {pret && onglet === 'inventaire' && (
        <Inventaire liste={filtreListe} verdicts={verdicts} noter={noter} actions={actions} />
      )}

      {pret && onglet === 'examen' && (
        <PanneauExamen ecran={examenEcran} liste={canon} verdicts={verdicts} noter={noter} ouvrir={actions.monter}
          choisir={(id) => setFocusId(id)} surcouche={surcouche} setSurcouche={(s) => { setSurcouche(s); ecrireSurcouche(s); }} actions={actions} />
      )}

      {pret && onglet === 'cadran' && <CadranComparatif />}
      {pret && onglet === 'design' && <Planche />}

      {pret && onglet === 'diagnostic' && (
        <Diagnostic inv={inv} verdicts={verdicts} noter={noter} ouvrir={actions.monter} examiner={(id) => { setFocusId(id); setOnglet('examen'); }} surcouche={surcouche} setSurcouche={(s) => { setSurcouche(s); ecrireSurcouche(s); }} />
      )}

      <Vignette />
      <div className="h-16" />
    </div>
  );
}

/* ================================================================ inventaire */

function Inventaire({ liste, verdicts, noter, actions }: {
  liste: Ecran[]; verdicts: Record<string, Verdict>; noter: (id: string, v: Verdict) => void;
  actions: Record<VignetteAction, (e: Ecran) => void>;
}) {
  const familles = FAMILLES.filter((f) => liste.some((e) => e.famille === f.id)).sort((a, b) => a.ordre - b.ordre);
  const note = (id: string) => { try { return localStorage.getItem(CLE_NOTE + id) || ''; } catch { return ''; } };
  void note;
  return (
    <div className="mx-auto px-4 sm:px-7 py-8 space-y-14" style={{ maxWidth: 1500 }}>
      {familles.map((f) => {
        const items = liste.filter((e) => e.famille === f.id);
        return (
          <section key={f.id} aria-labelledby={`fam-${f.id}`}>
            <div className="flex items-baseline gap-3 flex-wrap mb-4">
              <h2 id={`fam-${f.id}`} className="serif text-[1.4rem] sm:text-[1.7rem] leading-tight">{f.titre}</h2>
              <span className="text-[0.82rem] tabular-nums px-2 py-0.5 rounded-full" style={{ background: 'var(--glass-2)', color: 'var(--dim)' }}>{items.length}</span>
              <span className="text-[0.92rem] w-full sm:w-auto" style={{ color: 'var(--dim)' }}>{f.sous}</span>
            </div>
            <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 360px), 1fr))' }}>
              {items.map((e) => <Carte key={e.id} e={e} verdict={verdicts[e.id] ?? 'a-examiner'} noter={noter} actions={actions} />)}
            </div>
          </section>
        );
      })}
      {!liste.length && <div className="text-center py-24" style={{ color: 'var(--dim)' }}>Aucun écran ne correspond à ce filtre.</div>}
    </div>
  );
}

function Carte({ e, verdict, noter, actions }: { e: Ecran; verdict: Verdict; noter: (id: string, v: Verdict) => void; actions: Record<VignetteAction, (e: Ecran) => void> }) {
  const s = STATUTS[e.statut]; const v = VERDICTS[verdict];
  const montable = isMontable(e.scene);
  const avecApercu = (FAMILLES.find((f) => f.id === e.famille)?.rendu ?? 'apercu') === 'apercu';
  return (
    <article className="rounded-[1.4rem] overflow-hidden flex flex-col" style={{ background: 'var(--glass)', boxShadow: 'inset 0 0 0 1px var(--glass-b)', opacity: verdict === 'ignore' ? 0.55 : 1 }}>
      <div className="flex items-center gap-2 px-3.5 py-2.5 border-b" style={{ borderColor: 'var(--faint)' }}>
        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: s.color }} title={s.label} aria-hidden />
        <span className="text-[0.8rem] font-semibold tracking-wide truncate" style={{ color: s.color }}>{s.court}</span>
        <span className="ml-auto text-[0.74rem] uppercase tracking-[.14em]" style={{ color: 'var(--dim)' }}>{e.fiche.composant.split(' · ')[0]}</span>
      </div>
      <div className="px-3.5 pt-3 pb-2 space-y-1">
        <h3 className="serif text-[1.18rem] leading-tight">{e.nom}</h3>
        <p className="text-[0.9rem] leading-snug" style={{ color: 'var(--dim)' }}>{e.fonction}</p>
      </div>
      <div className="px-1.5 pb-2">
        {avecApercu ? (
          <ApercuVrai scene={e.scene} montable={montable} statut={e.statut} nom={e.nom} />
        ) : (
          <div className="rounded-[1.1rem] px-3.5 py-3.5 space-y-2" style={{ boxShadow: 'inset 0 0 0 1px var(--glass-b)' }}>
            <p className="text-[0.85rem] leading-snug">{e.fiche.dependances.length ? `Dépend de : ${e.fiche.dependances.join(' · ')}` : 'Aucune dépendance.'}</p>
            {e.fiche.reste && <p className="text-[0.8rem] leading-snug" style={{ color: 'var(--dim)' }}>{e.fiche.reste}</p>}
            <p className="text-[0.76rem]" style={{ color: 'var(--dim)' }}>
              {montable
                ? 'Grande surface : « Ouvrir » la monte en vrai, une seule à la fois.'
                : 'Aucun aperçu possible : cet écran n’a pas de rendu. La carte dit la vérité, elle ne fabrique rien.'}
            </p>
          </div>
        )}
      </div>
      <div className="px-3.5 pb-3 space-y-2 mt-auto">
        <dl className="text-[0.84rem] leading-snug space-y-1" style={{ color: 'var(--dim)' }}>
          <div><dt className="inline font-semibold" style={{ color: 'var(--fg)' }}>Où : </dt><dd className="inline">{e.fiche.emplacement}</dd></div>
          <div><dt className="inline font-semibold" style={{ color: 'var(--fg)' }}>Rôles : </dt><dd className="inline">{e.fiche.roles.join(', ')}</dd></div>
          <div><dt className="inline font-semibold" style={{ color: 'var(--fg)' }}>Dépend de : </dt><dd className="inline">{e.fiche.dependances.join(' · ') || '—'}</dd></div>
          {e.fiche.reste && <div><dt className="inline font-semibold" style={{ color: s.color }}>Reste : </dt><dd className="inline">{e.fiche.reste}</dd></div>}
        </dl>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {montable && <button className="chip !px-3 !py-1.5" onClick={() => actions.monter(e)}>Ouvrir</button>}
          <button className="chip !px-3 !py-1.5" onClick={() => actions.examiner(e)}>Fiche</button>
          <span className="mx-1" style={{ color: 'var(--faint)' }} aria-hidden>·</span>
          {(['valide', 'a-corriger', 'ignore'] as Verdict[]).map((k) => (
            <button key={k} className="chip !px-2.5 !py-1.5" aria-pressed={verdict === k} onClick={() => noter(e.id, k)}
              style={verdict === k ? { borderColor: 'transparent', background: `color-mix(in srgb, ${VERDICTS[k].color} 26%, transparent)`, color: VERDICTS[k].color } : { color: 'var(--dim)' }}>
              {VERDICTS[k].court}
            </button>
          ))}
        </div>
        <div className="text-[0.74rem] uppercase tracking-[.16em]" style={{ color: v.color }}>
          Votre verdict : {v.label}
        </div>
      </div>
    </article>
  );
}

/** Un aperçu n'est montable que si la scène sait rendre un vrai composant. */
function isMontable(scene: SceneId): boolean {
  return !NON_MONTABLES.has(scene);
}

const NON_MONTABLES = new Set<SceneId>(['s-menu', 's-timeline', 's-landing', 's-vite-deploy', 's-api-vercel']);

/** Le cadre d'aperçu : toujours le vrai composant, jamais une copie. */
function ApercuVrai({ scene, montable, statut, nom }: { scene: SceneId; montable: boolean; statut: Statut; nom: string }) {
  const s = STATUTS[statut];
  if (!montable) {
    return (
      <div className="rounded-[1.1rem] flex flex-col items-center justify-center text-center px-4 py-9 gap-1.5"
        style={{ background: 'repeating-linear-gradient(135deg, rgba(249,168,212,.06) 0 8px, transparent 8px 16px)', boxShadow: `inset 0 0 0 1px ${s.color}44` }}>
        <span className="text-[1.4rem]" aria-hidden>⊘</span>
        <span className="text-[0.9rem] font-semibold" style={{ color: s.color }}>Aucun aperçu possible</span>
        <span className="text-[0.8rem]" style={{ color: 'var(--dim)' }}>{nom} n’a pas de rendu. La vignette dit la vérité.</span>
      </div>
    );
  }
  return (
    <div className="rounded-[1.1rem] overflow-hidden relative" style={{ boxShadow: 'inset 0 0 0 1px var(--glass-b)', background: 'var(--bg2)' }}>
      <div className="apex" data-scale="0.22" aria-hidden style={{ height: 168 }}>
        <Scene id={scene} interactive={false} />
      </div>
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(to top, rgba(0,0,0,.14), transparent 42%)' }} />
    </div>
  );
}

/* ==================================================================== examen */

function PanneauExamen({ ecran, liste, verdicts, noter, ouvrir, choisir, surcouche, setSurcouche, actions }: {
  ecran: Ecran | null; liste: Ecran[]; verdicts: Record<string, Verdict>; noter: (id: string, v: Verdict) => void;
  ouvrir: (e: Ecran) => void; choisir: (id: string) => void;
  surcouche: Surcouche; setSurcouche: (s: Surcouche) => void; actions: Record<VignetteAction, (e: Ecran) => void>;
}) {
  const [note, setNote] = useState('');
  useEffect(() => { if (ecran) { try { setNote(localStorage.getItem(CLE_NOTE + ecran.id) || ''); } catch { /* ignore */ } } }, [ecran?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const enregistrerNote = (txt: string) => { setNote(txt); if (ecran) { try { if (txt) localStorage.setItem(CLE_NOTE + ecran.id, txt); else localStorage.removeItem(CLE_NOTE + ecran.id); } catch { /* ignore */ } } };

  if (!ecran) {
    return (
      <div className="mx-auto px-4 sm:px-7 py-8 space-y-6" style={{ maxWidth: 1200 }}>
        <div>
          <h2 className="serif text-[1.6rem]">Choisir un écran</h2>
          <p style={{ color: 'var(--dim)' }}>L’examen montre un écran en grand, avec sa fiche, et le vrai bouton qui l’ouvre.</p>
        </div>
        <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))' }}>
          {liste.map((e) => (
            <button key={e.id} onClick={() => choisir(e.id)} className="text-left rounded-2xl px-3.5 py-3 transition"
              style={{ background: 'var(--glass)', boxShadow: 'inset 0 0 0 1px var(--glass-b)' }}>
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: STATUTS[e.statut].color }} aria-hidden />
                <span className="text-[0.78rem]" style={{ color: STATUTS[e.statut].color }}>{STATUTS[e.statut].court}</span>
                <span className="ml-auto text-[0.74rem]" style={{ color: VERDICTS[verdicts[e.id] ?? 'a-examiner'].color }}>{VERDICTS[verdicts[e.id] ?? 'a-examiner'].court}</span>
              </div>
              <div className="serif text-[1.05rem] leading-tight mt-1">{e.nom}</div>
              <div className="text-[0.82rem] truncate" style={{ color: 'var(--dim)' }}>{e.fiche.composant}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const s = STATUTS[ecran.statut]; const verdict = verdicts[ecran.id] ?? 'a-examiner'; const montable = isMontable(ecran.scene);
  const idx = liste.findIndex((e) => e.id === ecran.id);
  return (
    <div className="mx-auto px-4 sm:px-7 py-6 space-y-5" style={{ maxWidth: 1400 }}>
      <div className="flex items-center gap-2 flex-wrap">
        <select className="field !w-auto" value={ecran.id} onChange={(e) => choisir(e.target.value)} aria-label="Écran examiné">
          {liste.map((e) => <option key={e.id} value={e.id}>{e.nom}</option>)}
        </select>
        <button className="chip" disabled={idx <= 0} onClick={() => choisir(liste[idx - 1].id)}>← Précédent</button>
        <button className="chip" disabled={idx < 0 || idx >= liste.length - 1} onClick={() => choisir(liste[idx + 1].id)}>Suivant →</button>
        <span className="text-[0.84rem] ml-auto tabular-nums" style={{ color: 'var(--dim)' }}>{idx + 1} / {liste.length}</span>
      </div>

      <div className="grid gap-5" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <div className="rounded-[1.5rem] overflow-hidden" style={{ boxShadow: 'inset 0 0 0 1px var(--glass-b)', background: 'var(--bg2)' }}>
          <div className="flex items-center gap-2 px-4 py-2.5 border-b" style={{ borderColor: 'var(--faint)', background: 'var(--glass)' }}>
            <span className="w-2 h-2 rounded-full" style={{ background: s.color }} aria-hidden />
            <span className="text-[0.84rem] font-semibold" style={{ color: s.color }}>{s.label}</span>
            <span className="text-[0.8rem] ml-auto" style={{ color: 'var(--dim)' }}>{ecran.fiche.composant}</span>
          </div>
          <div className="apex" data-scale="0.46" style={{ minHeight: 380 }}>
            {montable ? <Scene id={ecran.scene} interactive={false} /> : (
              <div className="flex flex-col items-center justify-center text-center px-6 py-24 gap-2">
                <span className="text-[2rem]" aria-hidden>⊘</span>
                <div className="serif text-[1.4rem]">{ecran.nom}</div>
                <p style={{ color: 'var(--dim)', maxWidth: 520 }}>{ecran.fiche.reste || 'Cet écran n’a pas de rendu : il est déclaré mais jamais monté.'}</p>
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))' }}>
          <section className="rounded-2xl p-4 space-y-2" style={{ background: 'var(--glass)', boxShadow: 'inset 0 0 0 1px var(--glass-b)' }}>
            <h3 className="serif text-[1.3rem] leading-tight">{ecran.nom}</h3>
            <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>{ecran.fonction}</p>
            <dl className="text-[0.9rem] space-y-1.5 pt-1">
              <Ligne k="Emplacement" v={ecran.fiche.emplacement} />
              <Ligne k="Dépendances" v={ecran.fiche.dependances.join(' · ') || 'aucune'} />
              <Ligne k="Rôles" v={ecran.fiche.roles.join(', ')} />
              <Ligne k="État" v={s.label} color={s.color} />
              <Ligne k="Accessibilité" v={montable ? 'Atteignable depuis l’application.' : 'Non monté : déclaré sans rendu.'} />
              {ecran.fiche.reste && <Ligne k="Reste à terminer" v={ecran.fiche.reste} />}
            </dl>
          </section>

          <section className="rounded-2xl p-4 space-y-3" style={{ background: 'var(--glass)', boxShadow: 'inset 0 0 0 1px var(--glass-b)' }}>
            <h4 className="text-[0.78rem] uppercase tracking-[.2em]" style={{ color: 'var(--dim)' }}>Votre décision</h4>
            <div className="flex flex-wrap gap-1.5">
              {(['valide', 'a-corriger', 'ignore', 'a-examiner'] as Verdict[]).map((k) => (
                <button key={k} className="chip !px-3 !py-1.5" aria-pressed={verdict === k} onClick={() => noter(ecran.id, k)}
                  style={verdict === k ? { borderColor: 'transparent', background: `color-mix(in srgb, ${VERDICTS[k].color} 26%, transparent)`, color: VERDICTS[k].color } : { color: 'var(--dim)' }}>
                  {VERDICTS[k].label}
                </button>
              ))}
            </div>
            <label className="block">
              <span className="lbl">Note de travail</span>
              <textarea className="field" rows={3} value={note} onChange={(e) => enregistrerNote(e.target.value)} placeholder="Ce qui manque, ce qui gêne, ce qui est juste…" />
            </label>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {montable && <button className="btn-solid" onClick={() => ouvrir(ecran)}>Ouvrir le véritable écran</button>}
              {montable && <button className="btn-ghost" onClick={() => actions.monter(ecran)}>Aperçu en grand</button>}
              <button className="btn-ghost" onClick={() => actions.replacer(ecran)}>Revenir au cadran</button>
            </div>
          </section>
        </div>
      </div>

      <Apparence surcouche={surcouche} setSurcouche={setSurcouche} />
    </div>
  );
}

function Ligne({ k, v, color }: { k: string; v: string; color?: string }) {
  return (
    <div className="grid gap-0.5" style={{ gridTemplateColumns: 'minmax(7.5rem, auto) 1fr' }}>
      <dt className="text-[0.76rem] uppercase tracking-[.14em] pt-1" style={{ color: 'var(--dim)' }}>{k}</dt>
      <dd style={color ? { color } : undefined}>{v}</dd>
    </div>
  );
}

/* ================================================================ diagnostic */

function Diagnostic({ inv, verdicts, noter, ouvrir, examiner, surcouche, setSurcouche }: {
  inv: ReturnType<typeof inventaire>; verdicts: Record<string, Verdict>; noter: (id: string, v: Verdict) => void;
  ouvrir: (e: Ecran) => void; examiner: (id: string) => void; surcouche: Surcouche; setSurcouche: (s: Surcouche) => void;
}) {
  const par = (id: string) => ECRANS.find((e) => e.id === id);
  const nb = (v: Verdict) => Object.values(verdicts).filter((x) => x === v).length;
  return (
    <div className="mx-auto px-4 sm:px-7 py-8 space-y-12" style={{ maxWidth: 1400 }}>
      {/* ---- compte ---- */}
      <section>
        <h2 className="serif text-[1.5rem] mb-3">Ce que la galerie recense</h2>
        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))' }}>
          {[
            { k: 'Écrans décrits', v: inv.total },
            { k: 'Familles', v: inv.familles },
            { k: 'Entrées AI · + · ME', v: inv.aime },
            { k: 'Sections de mini-site', v: inv.sections },
            { k: 'Gestes du +', v: inv.gestes },
            { k: 'Outils de THE WORLD', v: inv.dock },
          ].map((c) => (
            <div key={c.k} className="rounded-2xl px-4 py-3" style={{ background: 'var(--glass)', boxShadow: 'inset 0 0 0 1px var(--glass-b)' }}>
              <div className="serif text-[2rem] leading-none tabular-nums">{c.v}</div>
              <div className="text-[0.82rem] mt-1" style={{ color: 'var(--dim)' }}>{c.k}</div>
            </div>
          ))}
        </div>
        <div className="grid gap-2 mt-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))' }}>
          {(Object.keys(STATUTS) as Statut[]).map((k) => (
            <div key={k} className="rounded-2xl px-4 py-2.5 flex items-center gap-2.5" style={{ background: 'var(--glass)', boxShadow: `inset 0 0 0 1px ${STATUTS[k].color}33` }}>
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: STATUTS[k].color }} aria-hidden />
              <span className="text-[0.95rem] font-semibold tabular-nums" style={{ color: STATUTS[k].color }}>{inv.statuts[k]}</span>
              <span className="text-[0.86rem]" style={{ color: 'var(--dim)' }}>{STATUTS[k].court}</span>
            </div>
          ))}
        </div>
        <div className="text-[0.88rem] mt-3" style={{ color: 'var(--dim)' }}>
          Votre avancement : {nb('valide')} validé·s · {nb('a-corriger')} à corriger · {nb('ignore')} écarté·s.
        </div>
      </section>

      {/* ---- les états réels, montrés ---- */}
      <section>
        <h2 className="serif text-[1.5rem] mb-1">Les trois états qui décident de la mise en ligne</h2>
        <p className="mb-4" style={{ color: 'var(--dim)' }}>Ce sont ceux qu’aucune vérification ne regarde aujourd’hui. Ils sont montrés avec le vrai rendu.</p>
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 330px), 1fr))' }}>
          {[
            { id: 'etat-degrade', titre: 'État dégradé', sous: 'Un écran de mariage ouvert en univers Vie : il propose, il ne casse pas.' },
            { id: 'etat-vide', titre: 'État vide', sous: 'Aucune donnée : une phrase, jamais un cadre blanc.' },
            { id: 'etat-vierge', titre: 'Univers vierge', sous: 'Une application neuve, sans démonstration : le premier jour d’un utilisateur.' },
          ].map((c) => {
            const e = par(c.id);
            if (!e) return null;
            return (
              <div key={c.id} className="rounded-[1.4rem] overflow-hidden" style={{ boxShadow: 'inset 0 0 0 1px var(--glass-b)' }}>
                <div className="px-3.5 py-2.5 border-b flex items-center gap-2" style={{ borderColor: 'var(--faint)' }}>
                  <span className="w-2 h-2 rounded-full" style={{ background: STATUTS[e.statut].color }} aria-hidden />
                  <span className="text-[0.9rem] font-semibold">{c.titre}</span>
                  <button className="chip !px-2.5 !py-1 ml-auto" onClick={() => examiner(e.id)}>Fiche</button>
                </div>
                <div className="apex" data-scale="0.3" style={{ minHeight: 210 }}><Scene id={e.scene} interactive={false} /></div>
                <div className="px-3.5 py-2.5 flex items-center gap-2">
                  <p className="text-[0.85rem] flex-1" style={{ color: 'var(--dim)' }}>{c.sous}</p>
                  <button className="chip !px-2.5 !py-1" onClick={() => ouvrir(e)}>Ouvrir</button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---- univers ---- */}
      <section>
        <h2 className="serif text-[1.5rem] mb-1">Les deux univers</h2>
        <p className="mb-4" style={{ color: 'var(--dim)' }}>Le même moteur, deux façons d’habiter le temps. Le passage change les anneaux, pas les mécanismes.</p>
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))' }}>
          {['s-univ-life', 's-univ-wedding'].map((sc) => {
            const e = ECRANS.find((x) => x.scene === sc);
            return (
              <div key={sc} className="rounded-[1.4rem] overflow-hidden" style={{ boxShadow: 'inset 0 0 0 1px var(--glass-b)' }}>
                <div className="apex" data-scale="0.38" style={{ minHeight: 260 }}><Scene id={sc as SceneId} interactive={false} /></div>
                <div className="px-3.5 py-2.5 flex items-center gap-2">
                  <div className="flex-1 min-w-0"><div className="text-[0.95rem] font-semibold">{e?.nom}</div><div className="text-[0.82rem] truncate" style={{ color: 'var(--dim)' }}>{e?.fonction}</div></div>
                  {e && <button className="chip !px-2.5 !py-1" onClick={() => examiner(e.id)}>Fiche</button>}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---- thèmes ---- */}
      <section>
        <h2 className="serif text-[1.5rem] mb-1">Les six apparences</h2>
        <p className="mb-4" style={{ color: 'var(--dim)' }}>Choisir un thème ici change l’aperçu de toute la galerie, sans toucher à vos réglages : c’est une surcouche d’examen.</p>
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 330px), 1fr))' }}>
          {(['horlogerie', 'astronomique', 'minimaliste', 'organique', 'geometrique', 'monochrome'] as const).map((id) => (
            <div key={id} className="rounded-[1.4rem] overflow-hidden" style={{ boxShadow: 'inset 0 0 0 1px var(--glass-b)' }}>
              <div className="apex" data-scale="0.4" style={{ minHeight: 230 }}><Scene id={`s-theme-${id}` as SceneId} interactive={false} /></div>
              <div className="px-3.5 py-2.5 flex items-center gap-2 flex-wrap">
                <div className="flex-1 min-w-0"><div className="text-[0.95rem] font-semibold">{THEMES[id].label}</div><div className="text-[0.8rem]" style={{ color: 'var(--dim)' }}>{THEMES[id].blurb}</div></div>
                <button className="chip !px-2.5 !py-1" aria-pressed={(surcouche.theme ?? '') === id} onClick={() => setSurcouche({ ...surcouche, theme: (surcouche.theme === id ? undefined : id) })}>
                  {surcouche.theme === id ? 'Appliqué' : 'Essayer'}
                </button>
                <button className="chip !px-2.5 !py-1" onClick={() => examiner(`theme-${id}`)}>Fiche</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---- l'inventaire exhaustif, en tableaux ---- */}
      <section>
        <h2 className="serif text-[1.5rem] mb-1">Inventaire exhaustif</h2>
        <p className="mb-4" style={{ color: 'var(--dim)' }}>Les listes que la documentation annonçait, confrontées au code — et les écarts, dits franchement.</p>

        <Tableau titre={`Les ${AIME_ENTREES.length} entrées de la pilule`} colonnes={['Entrée', 'Côté', 'Univers', 'Ce qu’elle ouvre']}>
          {AIME_ENTREES.map((a) => (
            <tr key={a.id}>
              <td className="py-1.5 pr-3">{a.label}</td>
              <td className="py-1.5 pr-3"><span className="chip !px-2 !py-0.5">{a.cote.toUpperCase()}</span></td>
              <td className="py-1.5 pr-3" style={{ color: a.univers === 'tous' ? 'var(--dim)' : '#fcd34d' }}>{a.univers === 'tous' ? 'tous' : 'mariage'}</td>
              <td className="py-1.5 pr-3" style={{ color: 'var(--dim)' }}>{a.hint}</td>
            </tr>
          ))}
        </Tableau>

        <Tableau titre={`Les ${SECTIONS_SITE.length} sections du mini-site`} colonnes={['Section', 'Par défaut', 'Ce qu’elle montre']}>
          {SECTIONS_SITE.map((s) => (
            <tr key={s.id}>
              <td className="py-1.5 pr-3">{s.label}</td>
              <td className="py-1.5 pr-3" style={{ color: s.defaut ? '#86efac' : '#fcd34d' }}>{s.defaut ? 'active' : 'désactivée'}</td>
              <td className="py-1.5 pr-3" style={{ color: 'var(--dim)' }}>{s.note}</td>
            </tr>
          ))}
        </Tableau>

        <Tableau titre={`Les ${GESTES.length} gestes du +`} colonnes={['Geste', 'Ce qu’il fait']}>
          {GESTES.map((g) => <tr key={g.id}><td className="py-1.5 pr-3">{g.label}</td><td className="py-1.5 pr-3" style={{ color: 'var(--dim)' }}>{g.hint}</td></tr>)}
        </Tableau>

        <Tableau titre={`Les ${DOCK_WORLD.length} outils de THE WORLD`} colonnes={['Outil', 'Ce qu’il montre']}>
          {DOCK_WORLD.map((d) => <tr key={d.id}><td className="py-1.5 pr-3">{d.label}</td><td className="py-1.5 pr-3" style={{ color: 'var(--dim)' }}>{d.kicker}</td></tr>)}
        </Tableau>

        <Tableau titre="Les dix dimensions temporelles (échelles)" colonnes={['Échelle', 'Ce qu’elle cadre']}>
          {[['Seconde', 'la seconde en cours'], ['Minute', 'l’heure en cours'], ['Heure', 'la journée par minutes'], ['Jour', 'la journée, avec sa durée réelle'], ['Semaine', 'sept jours, semaines ISO'], ['Mois', 'le mois entier'], ['Saison', 'une saison, semaine par semaine'], ['Année', 'l’année et ses repères'], ['Décennie', 'dix ans'], ['Vie', 'l’échelle d’une vie, depuis l’année de naissance']].map(([a, b]) => (
            <tr key={a}><td className="py-1.5 pr-3">{a}</td><td className="py-1.5 pr-3" style={{ color: 'var(--dim)' }}>{b}</td></tr>
          ))}
        </Tableau>

        <div className="rounded-2xl p-4 mt-3 space-y-2" style={{ background: 'color-mix(in srgb, #fcd34d 9%, transparent)', boxShadow: 'inset 0 0 0 1px #fcd34d44' }}>
          <div className="font-semibold">Ce que le recensement corrige (et qu’il ne faut pas laisser dans un coin)</div>
          <ul className="text-[0.92rem] space-y-1.5 list-disc pl-5" style={{ color: 'var(--dim)' }}>
            <li><b style={{ color: 'var(--fg)' }}>Dix dimensions ≠ dix anneaux.</b> Le cadran a dix <em>échelles</em> ; les <em>anneaux</em> sont des couches de données, au nombre de dix en univers Vie et de quatorze en univers Mariage. Les deux ont été confondus dans les notes de travail.</li>
            <li><b style={{ color: 'var(--fg)' }}>19 panneaux déclarés, pas 21.</b> 17 sont montés ; <code>menu</code> et <code>timeline</code> ne le sont pas.</li>
            <li><b style={{ color: 'var(--fg)' }}>23 entrées AIME, pas 26.</b> Les 23 de la pilule + les 4 gestes = 27 commandes réelles, mais on ne les additionne pas : ce sont deux mécanismes distincts.</li>
            <li><b style={{ color: 'var(--fg)' }}>« Neuf onglets FOREVER » est faux.</b> `ForeverTab` déclare huit valeurs ; l’écran en rend <b>quatre</b> : Mémoires, Capsules, Livre de vie, Conserver.</li>
            <li><b style={{ color: 'var(--fg)' }}>Le 9<sup>e</sup> panneau « testé » ne teste pas THE WORLD.</b> `preparer.cjs` ouvre <code>worldOpen</code>, ce qui rend le mini-site DREAM (le salon), pas la carte plein écran.</li>
            <li><b style={{ color: 'var(--fg)' }}>« <code>Portal</code> est utilisé par ForeverCommon » est faux.</b> Il y est défini mais jamais monté : aucun écran ne s’en sert.</li>
            <li><b style={{ color: 'var(--fg)' }}>Neuf fichiers <code>api/*.js</code> sont inactifs</b>, et ils contiennent pourtant la logique d’autorisation à porter : ils sont la référence, pas le rebut.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}

function Tableau({ titre, colonnes, children }: { titre: string; colonnes: string[]; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="text-[0.95rem] font-semibold mb-2">{titre}</h3>
      <div className="overflow-x-auto rounded-2xl" style={{ background: 'var(--glass)', boxShadow: 'inset 0 0 0 1px var(--glass-b)' }}>
        <table className="w-full text-[0.88rem] min-w-[520px]">
          <thead><tr style={{ color: 'var(--dim)' }}>{colonnes.map((c) => <th key={c} className="text-left font-medium px-3 py-2 text-[0.74rem] uppercase tracking-[.14em]">{c}</th>)}</tr></thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  );
}

/* ================================================================ apparence */

function Apparence({ surcouche, setSurcouche }: { surcouche: Surcouche; setSurcouche: (s: Surcouche) => void }) {
  return (
    <section className="rounded-2xl p-4" style={{ background: 'var(--glass)', boxShadow: 'inset 0 0 0 1px var(--glass-b)' }}>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[0.78rem] uppercase tracking-[0.2em]" style={{ color: 'var(--dim)' }}>Apparence d’examen</span>
        {(['horlogerie', 'astronomique', 'minimaliste', 'organique', 'geometrique', 'monochrome'] as const).map((id) => (
          <button key={id} className="chip" aria-pressed={surcouche.theme === id}
            onClick={() => setSurcouche({ ...surcouche, theme: surcouche.theme === id ? undefined : id })}>
            {THEMES[id].label}
          </button>
        ))}
        <button className="chip ml-auto" onClick={() => setSurcouche({})}>Réinitialiser</button>
      </div>
      <p className="text-[0.84rem] mt-2" style={{ color: 'var(--dim)' }}>Cette surcouche n’entre ni dans l’historique ni dans vos réglages. Elle disparaît quand vous quittez la galerie.</p>
    </section>
  );
}
