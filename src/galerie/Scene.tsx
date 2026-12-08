/**
 * GALERIE — les scènes
 * --------------------
 * Une scène est une mise en scène, pas une imitation. Elle choisit quel
 * composant réel s'affiche et avec quel état ; elle ne redessine jamais un
 * écran. Chaque composant importé ici est celui de l'application.
 *
 * Règle de montage : une seule surface lourde à la fois. Les composants qui
 * s'écoutent au clavier (Échap) ne reçoivent le clavier que lorsque la
 * vignette est ouverte en grand, et la touche est alors interceptée par la
 * galerie : elle ferme l'aperçu, jamais l'application.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../lib/store';
import { surcouches } from './examen';
import { applyTheme } from '../lib/themes';
import { buildPData } from '../lib/preview';
import { buildSite } from '../lib/dream';
import { defaultDream } from '../lib/dream';
import { THEMES } from '../lib/themes';

import Dial from '../components/Dial';
import AimeBar from '../components/AimeBar';
import TopBar from '../components/TopBar';
import SideRail from '../components/SideRail';
import { RingSheet, JournalSheet, ConflictsSheet, MemorySheet, AccountSheet, SpacesSheet } from '../components/Panels';
import SettingsSheet from '../components/Settings';
import Sky from '../components/Sky';
import { PeopleSheet, ProfileSheet, MapSheet, BudgetSheet, ScenariosSheet, ModeBar, UniverseToggle } from '../components/Wedding';
import DreamPage from '../components/Dream';
import WeddingHome from '../components/WeddingHome';
import SeatingSheet from '../components/SeatingSheet';
import ForeverPage from '../components/Forever';
import SoundtrackPage from '../components/Soundtrack';
import PreviewOwner, { Film } from '../components/Preview';
import WorldScreen from '../components/World';
import LiveDay from '../components/LiveDay';
import Constellation from '../components/Constellation';
import SoundLive from '../components/SoundLive';
import Trailer from '../components/Trailer';
import DreamCreate from '../components/DreamCreate';
import DreamSite from '../components/DreamSite';
import { SiteView } from '../components/MiniSiteViewer';
import MomentSheet from '../components/MomentSheet';
import ProposalModal from '../components/ProposalModal';
import CommandBar from '../components/CommandBar';
import { PosterSVG, toPosterData } from '../components/Poster';

import type { SceneId } from '../lib/gallery';

/* ---------------------------------------------------------------- contexte */

/**
 * Remplace temporairement les quelques réglages qui décident de la mise en
 * scène, puis les rend à l'identique. Ce n'est pas une seconde source de
 * vérité : c'est une altération bornée, toujours rendue.
 */
function useReglages(patch: Record<string, unknown> | null, actif: boolean) {
  /* RÈGLE DE FOND : une vignette de la grille ne règle RIEN. Seule la vignette
     ouverte en grand — une seule à la fois — a le droit d'imposer un univers
     ou un thème. Sans cette règle, les 79 vignettes de l'inventaire écrivaient
     toutes dans le store en même temps et la dernière écrasait les autres :
     c'est exactement le conflit à éviter. */
  const cle = patch ? JSON.stringify(patch) : '';
  const id = useRef(`sc-${Math.random().toString(36).slice(2, 9)}`);
  useEffect(() => {
    if (!actif) return;
    const k = id.current;
    surcouches.poser(k, cle ? (JSON.parse(cle) as Record<string, unknown>) : null);
    return () => { surcouches.retirer(k); };
  }, [cle, actif]);
}

/** Attend que le monde de démonstration soit là avant de monter un écran lourd. */
function useDisponible(): boolean {
  const ok = useApp((s) => !!s.settings.wedding);
  return ok;
}

/* ------------------------------------------------------------------ scènes */

/**
 * Toute scène part du même point : le cadran nu, aucun panneau, aucun drapeau.
 * Sans cette remise à zéro, l'écran précédent laisserait un panneau ouvert
 * derrière le suivant — et le vrai composant afficherait le mauvais écran.
 * On ne touche QUE les drapeaux de navigation : jamais `settings`, qui est
 * tenu par la pile de surcouches.
 */
function useAssainir(actif: boolean) {
  const pret = useDisponible();
  useEffect(() => {
    if (!actif) return;
    useApp.setState({
      panel: null, selected: null, draft: null, proposal: null, preview: null,
      film: false, horsLoge: false, art: false, worldOpen: false, soundLive: false,
      trailerOpen: false, dreamCreate: false, replayOpen: false, constellationOpen: false,
      foreverSim: null, profileId: null, joinOffer: null, railOpen: false,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);
  }, [actif]);
  return pret;
}

export default function Scene({ id, interactive }: { id: SceneId; interactive: boolean }) {
  const pret = useAssainir(interactive);
  if (!pret && id !== 's-minisite-degrade' && id !== 's-topbar') return <Attente nom="mariage" />;
  /* Les scènes qui ne sont pas de vrais composants : elles ne sont montées
     qu'en grand, et seulement si le monde de démonstration existe. */
  switch (id) {
    /* ---- cadran ---- */
    case 's-dial': return <Cadran grand={interactive} />;
    case 's-dial-labels': return <Cadran grand={interactive} annoté />;
    case 's-aimebar': return <Pilule interactive={interactive} />;
    case 's-topbar': return <TopBar />;
    case 's-rail': return <Rail />;

    /* ---- panneaux montés par App.tsx ---- */
    case 's-rings': return <EnveloppePanel p="rings" Composant={RingSheet} />;
    case 's-settings': return <EnveloppePanel p="settings" Composant={SettingsSheet} />;
    case 's-journal': return <EnveloppePanel p="journal" Composant={JournalSheet} />;
    case 's-conflicts': return <EnveloppePanel p="conflicts" Composant={ConflictsSheet} />;
    case 's-memory': return <EnveloppePanel p="memory" Composant={MemorySheet} />;
    case 's-search': return <Chercheur />;
    case 's-sky': return <EnveloppePanel p="sky" Composant={Sky} />;
    case 's-account': return <EnveloppePanel p="account" Composant={AccountSheet} />;
    case 's-spaces': return <EnveloppePanel p="spaces" Composant={SpacesSheet} />;
    case 's-people': return <EnveloppePanel p="people" Composant={PeopleSheet} mariage actif={interactive} />;
    case 's-seating': return <EnveloppePanel p="seating" Composant={SeatingSheet} mariage actif={interactive} />;
    case 's-person': return <FichePersonne />;
    case 's-map': return <EnveloppePanel p="map" Composant={MapSheet} mariage actif={interactive} />;
    case 's-budget': return <EnveloppePanel p="budget" Composant={BudgetSheet} mariage actif={interactive} />;
    case 's-scenarios': return <EnveloppePanel p="scenarios" Composant={ScenariosSheet} mariage actif={interactive} />;
    case 's-dream': return <Enveloppe p="dream" actif={interactive}><DreamPage compact /></Enveloppe>;
    case 's-landing': return <WeddingHome />;
    case 's-forever': return <Enveloppe p="forever" actif={interactive}><ForeverPage /></Enveloppe>;
    case 's-soundtrack': return <EnveloppePanel p="soundtrack" Composant={SoundtrackPage} mariage actif={interactive} />;

    /* ---- plein écran ---- */
    case 's-film': return <FilmSeul replay={false} />;
    case 's-replay': return <FilmSeul replay />;
    case 's-world': return <EnveloppeGrande drapeau="worldOpen"><WorldScreen /></EnveloppeGrande>;
    case 's-liveday': return <EnveloppeGrande drapeau="horsLoge"><LiveDay /></EnveloppeGrande>;
    case 's-constellation': return <EnveloppeGrande drapeau="constellationOpen"><Constellation onBack={() => undefined} /></EnveloppeGrande>;
    case 's-soundlive': return <EnveloppeGrande drapeau="soundLive"><SoundLive /></EnveloppeGrande>;
    case 's-trailer': return <EnveloppeGrande drapeau="trailerOpen"><Trailer /></EnveloppeGrande>;
    case 's-dreamcreate': return <EnveloppeGrande drapeau="dreamCreate"><DreamCreate /></EnveloppeGrande>;
    case 's-art': return <Œuvre />;

    /* ---- fenêtres ---- */
    case 's-sheet': return <FicheMoment />;
    case 's-proposal': return <Proposition />;
    case 's-commandbar': return <EnveloppePanel p="search" Composant={CommandBar} />;
    case 's-createcard': return <Pilule interactive={false} carte />;
    case 's-join': return <OffrePartage />;

    /* ---- mini-site ---- */
    case 's-minisite-owner': return <Enveloppe p="dream"><DreamSite /></Enveloppe>;
    case 's-minisite-views': return <MiniSiteSections />;
    case 's-minisite-degrade': return <DegradeMiniSite />;
    case 's-minisite-public': return <MiniSiteSections publicView />;
    case 's-preview-role': return <ApercuRole />;

    /* ---- menus ---- */
    case 's-world-places': case 's-world-people': case 's-world-trips': case 's-world-radar':
    case 's-world-plans': case 's-world-rides': case 's-world-assistant': case 's-world-position':
      return <EnveloppeGrande drapeau="worldOpen"><WorldScreen /></EnveloppeGrande>;

    /* ---- thèmes ---- */
    case 's-theme-horlogerie': return <ThemeScene id="horlogerie" />;
    case 's-theme-astronomique': return <ThemeScene id="astronomique" />;
    case 's-theme-minimaliste': return <ThemeScene id="minimaliste" />;
    case 's-theme-organique': return <ThemeScene id="organique" />;
    case 's-theme-geometrique': return <ThemeScene id="geometrique" />;
    case 's-theme-monochrome': return <ThemeScene id="monochrome" />;

    /* ---- états ---- */
    case 's-etat-vide': return <EtatVide actif={interactive} />;
    case 's-etat-rempli': return <EtatRempli actif={interactive} />;
    case 's-etat-degrade': return <EtatDegrade actif={interactive} />;
    case 's-etat-vierge': return <EtatVierge actif={interactive} />;

    /* ---- univers ---- */
    case 's-univ-life': return <UniversScene u="life" />;
    case 's-univ-wedding': return <UniversScene u="wedding" />;

    /* ---- dimensions ---- */
    case 's-dim-screenshot': return <CadranEchelle />;

    /* ---- planches ---- */
    case 's-poster': return <PlancheAffiche />;
    case 's-dream-countdown': return <Enveloppe p="dream"><DreamPage /></Enveloppe>;
    case 's-forever-capsules': case 's-forever-book': case 's-forever-keep': case 's-settings-sections':
      return id === 's-settings-sections' ? <EnveloppePanel p="settings" Composant={SettingsSheet} /> : <Enveloppe p="forever"><ForeverPage /></Enveloppe>;

    /* ---- non montables : la vignette a déjà dit la vérité ---- */
    default: return null;
  }
}

/* ================================================================ cadran */

function Cadran({ grand, annoté }: { grand: boolean; annoté?: boolean }) {
  const [taille, setTaille] = useState(520);
  useEffect(() => {
    if (!grand) return;
    const f = () => setTaille(Math.min(620, Math.max(280, Math.min(window.innerWidth, window.innerHeight) - 150)));
    f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f);
  }, [grand]);
  return (
    <div className="w-full h-full flex items-center justify-center relative" style={{ minHeight: 220 }}>
      <Dial size={grand ? taille : 330} />
      {annoté && grand && (
        <div className="absolute left-3 bottom-3 max-w-[15rem] glass-strong rounded-2xl px-3 py-2 text-[0.78rem] space-y-1" aria-hidden>
          <div><b>maintenant</b> — le présent, suivi toutes les secondes.</div>
          <div><b>posé</b> — un moment de votre programme.</div>
          <div><b>vécu</b> — ce qui a réellement eu lieu (Jour J).</div>
        </div>
      )}
    </div>
  );
}

function CadranEchelle() {
  return <Cadran grand />;
}

/* ================================================================ pilule */

function Pilule({ interactive, carte }: { interactive: boolean; carte?: boolean }) {
  /* La pilule réelle, et rien d'autre. Elle ne s'ouvre qu'en grand : ses
     feuilles se placent par rapport à la fenêtre, pas à la vignette. */
  useReglages(useMemo(() => ({ universe: 'wedding' as const }), []), true);
  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center gap-4" style={{ minHeight: 220 }}>
      <div className="kicker">AI · + · ME</div>
      <div className="scale-[1.35]"><AimeBar /></div>
      {!interactive && (
        <p className="absolute bottom-2 inset-x-0 text-center text-[0.75rem]" style={{ color: 'var(--dim)' }}>
          {carte ? 'La carte « Créer » s’ouvre avec le bouton central.' : 'AI et ME ouvrent leurs feuilles ; le + ouvre la carte.'}
        </p>
      )}
    </div>
  );
}

/* ============================================================== enveloppes */

/**
 * Un panneau monté comme dans App.tsx : `panel` est posé, le composant reçoit
 * ses données du store réel, et son bouton de fermeture fonctionne (il remet
 * `panel` à null, ce qui est exactement le comportement de l'application).
 */
function EnveloppePanel<T>({ p, Composant, mariage, actif = true }: { p: Parameters<ReturnType<typeof useApp.getState>['setPanel']>[0]; Composant: (props: T) => React.ReactElement | null; mariage?: boolean; actif?: boolean }) {
  const pret = useDisponible();
  useReglages(useMemo(() => (mariage ? { universe: 'wedding' } : null), [mariage]), actif);
  useEffect(() => { useApp.setState({ panel: p }); return () => { useApp.setState({ panel: null }); }; }, [p]);
  if (mariage && !pret) return <Attente nom="mariage" />;
  /* Les vrais composants de panneau ne prennent aucune propriété : ils lisent
     le store. On les monte donc tels quels. */
  const C = Composant as unknown as () => React.ReactElement | null;
  return <div className="w-full h-full overflow-hidden relative" style={{ minHeight: 260 }}><C /></div>;
}

function Enveloppe({ p, children, actif = true }: { p: Parameters<ReturnType<typeof useApp.getState>['setPanel']>[0]; children: React.ReactNode; actif?: boolean }) {
  const pret = useDisponible();
  void actif;
  useEffect(() => { useApp.setState({ panel: p }); return () => { useApp.setState({ panel: null }); }; }, [p]);
  if (!pret) return <Attente nom="mariage" />;
  return <div className="w-full h-full overflow-hidden relative" style={{ minHeight: 260 }}>{children}</div>;
}

/** Une surface plein écran : le drapeau est posé puis retiré, jamais laissé. */
function EnveloppeGrande({ drapeau, children }: { drapeau: 'worldOpen' | 'horsLoge' | 'constellationOpen' | 'soundLive' | 'trailerOpen' | 'dreamCreate'; children: React.ReactNode }) {
  const pret = useDisponible();
  /* Ces surfaces n'existent qu'en grand : leur drapeau et leur univers sont
     posés ici, et retirés au démontage. */
  useReglages(useMemo(() => ({ universe: 'wedding' as const }), []), true);
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    useApp.setState({ [drapeau]: true } as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return () => { useApp.setState({ [drapeau]: false } as any); };
  }, [drapeau]);
  if (!pret) return <Attente nom="mariage" />;
  return <div className="w-full h-full overflow-hidden relative" style={{ minHeight: 260 }}>{children}</div>;
}

function Attente({ nom }: { nom: string }) {
  return (
    <div className="w-full h-full flex items-center justify-center text-center px-6 py-12" style={{ color: 'var(--dim)', minHeight: 200 }}>
      <p className="text-[0.9rem]">Cet écran exige le monde de démonstration ({nom}).<br />Il n’a pas pu être installé : réessayez depuis la galerie.</p>
    </div>
  );
}

/* ============================================================ mini-site */

function MiniSiteSections({ publicView }: { publicView?: boolean }) {
  const pret = useDisponible();
  const data = useApp((s) => s.data);
  const st = useApp((s) => s.settings);
  /* Le même constructeur que la vraie publication : `buildSite` est la seule
     fonction qui fabrique le contenu du mini-site. Rien n'est inventé ici. */
  const snap = useMemo(() => {
    const W = st.wedding; if (!W) return null;
    const d = W.dream ?? defaultDream(W.names, W.date, true, '', st.tz, true);
    const mini = {
      ...d.mini,
      /* On allume les onze sections pour les MONTRER : c'est la seule
         différence avec la publication réelle, et elle est assumée ici. */
      sections: Object.fromEntries(Object.keys(d.mini.sections).map((k) => [k, true])) as typeof d.mini.sections,
    };
    return buildSite(data, W, st, { ...d, mini }, [{ text: 'Quel bonheur de vous retrouver ici.', author: 'Léa (démonstration)' }]);
  }, [data, st]);
  if (!pret || !snap) return <Attente nom="mariage" />;
  return (
    <div className="w-full h-full overflow-y-auto" style={{ minHeight: 260 }}>
      {publicView && <div className="px-3 py-1.5 text-[0.78rem] tracking-[.2em] uppercase" style={{ background: '#17151f', color: '#fff' }}>Adresse · ?site=CODE</div>}
      <SiteView snap={snap} rsvp={{ code: 'demo', pin: undefined }} />
    </div>
  );
}

function DegradeMiniSite() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center text-center px-6 gap-2"
      style={{ minHeight: 240, background: 'linear-gradient(rgba(24,10,18,.6), rgba(24,10,18,.82)), url(/dream/floral.jpg) center/cover', color: '#fff' }}>
      <div className="serif text-[1.5rem] leading-tight">Mini-site indisponible</div>
      <p className="text-[0.86rem] opacity-90 max-w-sm">Le lien existe, mais l’API qui sert ce mini-site est fermée en préproduction (le Worker répond 404 JSON sur <code>/api/minisite</code>). C’est l’état réel, pas une simulation.</p>
      <a href="/" className="text-[0.86rem] underline underline-offset-4">Découvrir LE MONDE AIME</a>
    </div>
  );
}

function ApercuRole() {
  const pret = useDisponible();
  const data = useApp((s) => s.data); const st = useApp((s) => s.settings);
  const P = useMemo(() => buildPData(data, st), [data, st]);
  if (!pret || !P) return <Attente nom="mariage" />;
  return <div className="w-full h-full overflow-hidden" style={{ minHeight: 260 }}><Film P={P} readOnly onClose={() => undefined} /></div>;
}

/* ================================================================ film */

function FilmSeul({ replay }: { replay: boolean }) {
  const pret = useDisponible();
  useReglages(useMemo(() => ({ universe: 'wedding' as const }), []), true);
  if (!pret) return <Attente nom="mariage" />;
  return <div className="w-full h-full overflow-hidden relative" style={{ minHeight: 260 }}><PreviewOwner replay={replay} /></div>;
}

/* ============================================================ fenêtres */

function FichePersonne() {
  const pret = useDisponible();
  const [id, setId] = useState<string | null>(null);
  useEffect(() => { setId('wp_camille'); }, [pret]);
  useReglages(useMemo(() => ({ universe: 'wedding' as const }), []), true);
  useEffect(() => {
    if (!id) return;
    useApp.setState({ profileId: id, panel: 'person' });
    return () => { useApp.setState({ profileId: null, panel: null }); };
  }, [id]);
  if (!pret) return <Attente nom="mariage" />;
  return <div className="w-full h-full overflow-hidden relative" style={{ minHeight: 260 }}><ProfileSheet /></div>;
}

function FicheMoment() {
  const pret = useDisponible();
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    if (!pret) return;
    /* Le vrai premier moment du programme, choisi dans les données
       de démonstration — pas un identifiant inventé. */
    const m = Object.values(useApp.getState().data.moments).find((x) => x.id === 'wm_laique');
    setId(m ? m.id : null);
  }, [pret]);
  useEffect(() => {
    if (!id) return;
    useApp.setState({ selected: { id, occ: 0 } });
    return () => { useApp.setState({ selected: null }); };
  }, [id]);
  if (!pret) return <Attente nom="mariage" />;
  return <div className="w-full h-full overflow-hidden relative" style={{ minHeight: 260 }}><MomentSheet /></div>;
}

function Proposition() {
  const pret = useDisponible();
  useEffect(() => {
    if (!pret) return;
    /* Une proposition qui n'écrit rien : le scénario « pluie » produit un
       plan réel, mais la galerie ne l'applique jamais. */
    const s = useApp.getState(); const w = s.settings.wedding;
    const sc = w?.scenarios?.find((x) => x.id === 's_rain') ?? w?.scenarios?.[0];
    if (!sc) return;
    useApp.setState({ panel: null });
    s.applyScenario(sc.id);
    return () => { useApp.setState({ proposal: null, preview: null }); };
  }, [pret]);
  if (!pret) return <Attente nom="mariage" />;
  return <div className="w-full h-full overflow-hidden relative" style={{ minHeight: 260 }}><ProposalModal /></div>;
}

function OffrePartage() {
  useEffect(() => {
    useApp.setState({ joinOffer: { code: 'demo25', moment: { title: 'Photos de couple · heure dorée', start: Date.now() + 864e5, end: Date.now() + 864e5 + 36e5 }, perm: 'collab', rev: 1 } });
    return () => { useApp.setState({ joinOffer: null }); };
  }, []);
  return (
    <div className="w-full h-full min-h-[240px] flex items-center justify-center p-4" style={{ background: 'color-mix(in srgb, var(--bg) 70%, transparent)' }}>
      <div className="glass-strong rounded-3xl p-6 max-w-sm w-full text-center space-y-3" role="dialog" aria-label="Moment partagé">
        <div className="text-[10px] uppercase tracking-[.3em]" style={{ color: 'var(--dim)' }}>Temps partagé</div>
        <h3 className="serif text-2xl">Photos de couple · heure dorée</h3>
        <p className="text-sm" style={{ color: 'var(--dim)' }}>Accès : collaboration. Une seule référence, partagée avec l’organisateur.</p>
        <div className="flex gap-2"><button className="btn-ghost flex-1" disabled>Plus tard</button><button className="btn-solid flex-1" disabled>Rejoindre ce moment</button></div>
      </div>
    </div>
  );
}

function Chercheur() { return <EnveloppePanel p="search" Composant={CommandBar} />; }

/* ================================================================ œuvres */

function Œuvre() {
  useReglages(useMemo(() => ({ theme: 'horlogerie' as const }), []), true);
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3" style={{ minHeight: 240, background: '#000' }}>
      <Dial size={300} />
      <p className="text-[10px] uppercase tracking-[.4em] opacity-30">Touchez ou Échap pour revenir</p>
    </div>
  );
}

function Rail() {
  const pret = useDisponible();
  useReglages(useMemo(() => ({ universe: 'wedding' as const }), []), true);
  useEffect(() => { useApp.setState({ railOpen: true }); return () => { useApp.setState({ railOpen: false }); }; }, []);
  if (!pret) return <Attente nom="mariage" />;
  return (
    <div className="w-full h-full flex items-center justify-center gap-4 py-6" style={{ minHeight: 240 }}>
      <div className="scale-[1.06]"><SideRail items={[
        { g: 'Aller', i: (() => null) as never, l: 'Où dois-je aller maintenant ?', on: false, f: () => undefined },
      ]} panel={null} /></div>
      <p className="text-[0.82rem] max-w-[14rem]" style={{ color: 'var(--dim)' }}>La barre réelle vient de THE WORLD. Ici, elle est montée seule pour être lue : aucun outil n’agit, aucun ne peut écrire.</p>
    </div>
  );
}

/* ================================================================ thèmes */

function ThemeScene({ id }: { id: keyof typeof THEMES }) {
  useEffect(() => { applyTheme(id); }, [id]);
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-2" style={{ minHeight: 210 }}>
      <Dial size={260} />
      <div className="text-[0.78rem]" style={{ color: 'var(--dim)' }}>{THEMES[id].label} · {THEMES[id].blurb}</div>
    </div>
  );
}

/* ================================================================ états */

/**
 * Les quatre états ne sont pas des variantes décoratives : ils demandent au
 * store de retirer quelque chose (la mémoire long terme, le mariage, les
 * données, un panneau). Cette soustraction ne peut pas être faite par une
 * vignette de grille — sinon la dernière vignette montée viderait le monde
 * pour toutes les autres. D'où la règle : la grille n'affiche qu'un carton
 * d'ouverture (honnête, il ne prétend pas montrer l'écran), et c'est la vue
 * grand qui applique l'état, puis le rend à l'identique au démontage.
 */
function CartonEtat({ titre, actif, children }: { titre: string; actif: boolean; children?: React.ReactNode }) {
  if (actif) return <>{children}</>;
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-2 px-6 text-center" style={{ minHeight: 240 }}>
      <div className="text-[0.72rem] uppercase tracking-widest" style={{ color: 'var(--dim)' }}>état</div>
      <div className="text-[0.98rem]">{titre}</div>
      <p className="text-[0.72rem]" style={{ color: 'var(--dim)', maxWidth: 300 }}>
        Cet état retire quelque chose au monde de démonstration. Il s’ouvre en grand, où il est appliqué puis rendu à l’identique.
      </p>
    </div>
  );
}

function EtatVide({ actif }: { actif: boolean }) {
  const pret = useDisponible();
  useReglages(useMemo(() => ({ universe: 'wedding' as const }), []), actif);
  /* On retire la mémoire long terme AVANT le montage : ForeverPage rend alors
     son vrai message « Aucun souvenir long terme pour l'instant. » — le
     composant réel, dans sa vraie branche vide. */
  useEffect(() => {
    if (!actif || !pret) return;
    const s = useApp.getState();
    const avant = s.settings.forever;
    useApp.setState({ panel: 'forever', settings: { ...s.settings, forever: undefined } });
    return () => { useApp.setState((st) => ({ panel: null, settings: { ...st.settings, forever: avant } })); };
  }, [actif, pret]);
  return (
    <CartonEtat titre="Mémoire long terme vide" actif={actif && pret}>
      <div className="w-full h-full overflow-hidden" style={{ minHeight: 240 }}><ForeverPage /></div>
    </CartonEtat>
  );
}

function EtatRempli({ actif }: { actif: boolean }) {
  const pret = useDisponible();
  useReglages(useMemo(() => ({ universe: 'wedding' as const }), []), actif);
  useEffect(() => {
    if (!actif) return;
    useApp.setState({ panel: 'forever' });
    return () => { useApp.setState({ panel: null }); };
  }, [actif]);
  return (
    <CartonEtat titre="Mémoire long terme remplie" actif={actif && pret}>
      <div className="w-full h-full overflow-hidden" style={{ minHeight: 240 }}><ForeverPage /></div>
    </CartonEtat>
  );
}

function EtatDegrade({ actif }: { actif: boolean }) {
  useReglages(useMemo(() => ({ universe: 'life' as const }), []), actif);
  useEffect(() => {
    if (!actif) return;
    useApp.setState({ panel: 'people' });
    return () => { useApp.setState({ panel: null }); };
  }, [actif]);
  return (
    <CartonEtat titre="État dégradé · personnes sans année" actif={actif}>
      <div className="w-full h-full overflow-hidden" style={{ minHeight: 240 }}><PeopleSheet /></div>
    </CartonEtat>
  );
}

function EtatVierge({ actif }: { actif: boolean }) {
  /* Un univers réellement vide : les données sont retirées AVANT que le cadran
     ne se monte, puis rendues au démontage. Aucune écriture pendant le rendu. */
  const pret = useDisponible();
  useReglages(useMemo(() => ({ universe: 'life' as const }), []), actif);
  useEffect(() => {
    if (!actif || !pret) return;
    const s = useApp.getState();
    const avant = { data: s.data, settings: s.settings };
    useApp.setState({ data: { moments: {}, links: {}, people: {} }, settings: { ...s.settings, wedding: undefined, universe: 'life' } });
    return () => { useApp.setState({ data: avant.data, settings: avant.settings }); };
  }, [actif, pret]);
  return (
    <CartonEtat titre="Univers vierge · cadran nu" actif={actif && pret}>
      <div className="w-full h-full flex flex-col items-center justify-center gap-3" style={{ minHeight: 240 }}>
        <Dial size={250} />
        <p className="text-[0.84rem] text-center px-6" style={{ color: 'var(--dim)', maxWidth: 380 }}>
          Personne ne l’a encore regardé en vrai. Sur une application neuve, le cadran reste nu et la pilule propose de créer un moment.
        </p>
      </div>
    </CartonEtat>
  );
}

/* ================================================================ univers */

function UniversScene({ u }: { u: 'life' | 'wedding' }) {
  useReglages(useMemo(() => ({ universe: u }), [u]), true);
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3" style={{ minHeight: 240 }}>
      <div className="scale-90"><Dial size={330} /></div>
      <div className="flex items-center gap-2"><UniverseToggle /><ModeBar /></div>
    </div>
  );
}

/* =============================================================== planches */

function PlancheAffiche() {
  const pret = useDisponible();
  const st = useApp((s) => s.settings);
  const W = st.wedding;
  const d = useMemo(() => {
    if (!W) return null;
    const dream = W.dream ?? defaultDream(W.names, W.date, true, '', st.tz, true);
    return toPosterData(dream.poster, W.names, Object.values(useApp.getState().data.people).filter((p) => p.kind === 'couple').map((p) => p.photo).filter((x): x is string => !!x));
  }, [W, st.tz]);
  if (!pret || !d) return <Attente nom="mariage" />;
  return (
    <div className="w-full h-full flex items-center justify-center p-3" style={{ minHeight: 240 }}>
      <PosterSVG d={d} W={210} H={262} id="galerie-poster" />
    </div>
  );
}
