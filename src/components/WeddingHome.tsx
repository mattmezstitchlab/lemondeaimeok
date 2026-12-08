import { useApp } from '../lib/store';
import { buildSite } from '../lib/dream';
import { useDream } from './DreamCommon';
import { SiteView } from './MiniSiteViewer';

export default function WeddingHome() {
  const { st, data, W, dream } = useDream();
  const boot = useApp(s => s.boot);
  const A = useApp.getState;
  const ready = !!W && !!dream && W.isDemo === false;
  const open = (fn: () => void) => { A().setLanding(false); fn(); };
  const prepare = () => open(() => {
    A().setUniverse('wedding');
    A().setFocus(W!.date);
    A().setZoomTarget(3);
  });
  const panel = (p: 'people' | 'budget' | 'sky' | 'memory' | 'map') => open(() => { A().setUniverse('wedding'); A().setPanel(p); });
  return (
    <main className="fixed inset-0 z-[45] overflow-y-auto" style={{ background: '#fbf9f6', color: '#17151f' }} aria-label="Accueil AIME">
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8" style={{ background: '#fbf9f6', borderBottom: '1px solid #e4dfd9' }}>
        <button className="font-semibold tracking-[.28em] text-lg" onClick={() => document.getElementById('aime-home-start')?.scrollIntoView()} aria-label="AIME · retour à l’accueil">AIME®</button>
        <div className="flex flex-wrap gap-2 items-center">
          {ready && <button className="rounded-full border border-[#c8c0b8] px-4 py-2 text-sm" onClick={() => open(() => A().openDream('minisite'))}>Modifier le mini-site</button>}
          <button className="rounded-full px-5 py-2.5 text-sm font-semibold" style={{ background: '#17151f', color: '#fff' }} onClick={ready ? prepare : () => open(() => undefined)}>{ready ? 'Mon espace privé' : 'Explorer le cadran'}</button>
        </div>
      </header>
      <div id="aime-home-start" />
      {boot === 'loading' ? <p className="p-12 text-center" role="status">Chargement de votre espace…</p> : ready && W && dream ? <>
        <nav className="px-5 py-4 sm:px-8 flex flex-wrap items-center gap-2 border-b border-[#e4dfd9]" aria-label="Outils privés des mariés">
          <span className="text-sm font-semibold mr-2">Votre espace privé</span>
          {([['Programme & ciel', 'sky'], ['Invités & prestataires', 'people'], ['Budget', 'budget'], ['Lieux', 'map'], ['Souvenirs', 'memory']] as const).map(([label, p]) => <button key={p} className="rounded-full border border-[#c8c0b8] px-4 py-2 text-sm" onClick={() => panel(p)}>{label}</button>)}
          <button className="rounded-full border border-[#c8c0b8] px-4 py-2 text-sm" onClick={() => open(() => { A().setUniverse('wedding'); A().setHorsLoge(true); })}>Jour J</button>
        </nav>
        <p className="px-5 py-3 text-center text-sm" style={{ background: '#eee8de' }}>Aperçu de votre mini-site · Les invités ne voient pas vos outils privés. Cet aperçu ne publie rien.</p>
        <SiteView snap={buildSite(data, W, st, dream)} />
      </> : <section className="min-h-[75vh] flex flex-col items-center justify-center text-center px-6 py-20 gap-6" style={{ background: 'linear-gradient(155deg,#fbf9f6,#e8ded3)' }}>
        <span className="uppercase tracking-[.32em] text-xs">Votre mariage commence ici</span>
        <h1 className="serif leading-[1.05]" style={{ fontSize: 'clamp(3rem,9vw,7rem)', fontWeight: 400 }}>Deux personnes.<br/>Une histoire.</h1>
        <p className="max-w-lg text-lg">Vos prénoms, vos photos, une date et un lieu. AIME prépare votre mini-site et votre faire-part, puis vous accompagne jusqu’au jour J.</p>
        <button className="rounded-full px-8 py-4 text-base font-semibold" style={{ background: '#17151f', color: '#fff' }} onClick={() => A().setDreamCreate(true)}>Créer notre mariage</button>
        <p className="text-sm max-w-md" style={{ color: '#5e554d' }}>Préproduction : création et aperçu sur cet appareil. Aucun partage public ni inscription réelle n’est activé.</p>
      </section>}
    </main>
  );
}
