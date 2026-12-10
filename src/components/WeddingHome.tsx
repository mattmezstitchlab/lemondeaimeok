import { useState } from 'react';
import { Clock, CalendarDays, Users, LayoutGrid, Wallet, MapPin, Heart, ArrowUpRight } from 'lucide-react';
import { useApp } from '../lib/store';
import { buildSite } from '../lib/dream';
import { useDream } from './DreamCommon';
import { SiteView } from './MiniSiteViewer';
import Portfolio from './Portfolio';

export default function WeddingHome() {
  const { st, data, W, dream } = useDream();
  const boot = useApp(s => s.boot);
  const creating = useApp(s => s.dreamCreate);
  const [tools, setTools] = useState(false); const [portfolio, setPortfolio] = useState(false);
  const A = useApp.getState;
  const ready = !!W && !!dream && W.isDemo === false;
  const open = (fn: () => void) => { A().setLanding(false); fn(); };
  const prepare = () => open(() => {
    A().setUniverse('wedding');
    A().setFocus(W!.date);
    A().setZoomTarget(3);
  });
  const panel = (p: 'people' | 'seating' | 'budget' | 'sky' | 'memory' | 'map') => open(() => { A().setUniverse('wedding'); A().setPanel(p); });
  return (
    <main inert={creating} className="fixed inset-0 z-[45] overflow-y-auto" style={{ background: '#fbf9f6', color: '#17151f' }} aria-label="Accueil AIME">
      <header className={`${portfolio?'hidden':'sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8'}`} style={{ background: '#fbf9f6', borderBottom: '1px solid #e4dfd9' }}>
        <button className="font-semibold tracking-[.28em] text-lg" onClick={() => { setTools(false); document.getElementById('aime-home-start')?.scrollIntoView(); }} aria-label="AIME · retour à l’accueil">AIME®</button>
        <div className="flex flex-wrap gap-2 items-center">
          {ready && !tools && <button className="rounded-full border border-[#c8c0b8] px-4 py-2 text-sm" onClick={() => open(() => A().openDream('minisite'))}>Modifier le mini-site</button>}
          <button className="rounded-full border border-[#c8c0b8] px-4 py-2 text-sm" onClick={()=>setPortfolio(v=>!v)}>{portfolio?'Univers Mariage':'Portfolio Matt Mez'}</button>
          <button className="rounded-full px-5 py-2.5 text-sm font-semibold" style={{ background: '#17151f', color: '#fff' }} onClick={ready ? () => { setTools(v => !v); document.getElementById('aime-home-start')?.scrollIntoView(); } : () => open(() => undefined)}>{ready ? (tools ? 'Voir notre mini-site' : 'Mon espace privé') : 'Explorer le cadran'}</button>
        </div>
      </header>
      <div id="aime-home-start" />
      {portfolio ? <Portfolio onExit={()=>setPortfolio(false)} /> : boot === 'loading' ? <p className="p-12 text-center" role="status">Chargement de votre espace…</p> : ready && W && dream ? <>
        {tools ? <nav className="max-w-6xl mx-auto px-5 py-6 sm:px-8" aria-label="Outils privés des mariés">
          <div className="flex items-center justify-between gap-3 mb-4"><h2 className="text-xl font-semibold">Votre espace privé</h2><span className="text-sm">Votre mariage, en un regard.</span></div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            <button onClick={prepare} aria-label="Ouvrir le cadran" className="col-span-2 row-span-2 rounded-2xl p-6 text-left flex flex-col justify-between gap-5 min-h-48 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: '#17151f', color: '#fff' }}>
              <span className="flex items-center justify-between"><Clock size={42} strokeWidth={1.4} aria-hidden="true"/><ArrowUpRight size={22} aria-hidden="true"/></span>
              <span><span className="block text-3xl font-semibold">Le cadran</span><span className="block mt-2 text-sm">Votre temps, vos moments.</span></span>
            </button>
            {([['Jour J · Programme', 'sky', CalendarDays], ['Invités & prestataires', 'people', Users], ['Plan de table', 'seating', LayoutGrid], ['Budget', 'budget', Wallet], ['Lieux', 'map', MapPin], ['Souvenirs', 'memory', Heart]] as const).map(([label, p, Icon]) => <button key={p} className="rounded-2xl border border-[#c8c0b8] p-4 min-h-28 text-left flex flex-col justify-between gap-3 hover:border-current focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" onClick={() => panel(p)}><Icon size={28} strokeWidth={1.6} aria-hidden="true"/><span className="text-base font-medium">{label}</span></button>)}
          </div>
        </nav> : <SiteView snap={buildSite(data, W, st, dream)} />}
        <p className="px-5 py-3 text-center text-sm" style={{ background: '#eee8de' }}>Préproduction privée · Cet aperçu ne publie rien.</p>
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
