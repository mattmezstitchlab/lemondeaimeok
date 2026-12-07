import { useEffect, useState } from 'react';
import { Bell, CloudSun, Circle, MoreHorizontal, Search, Settings2, Heart } from 'lucide-react';
import { t } from '../lib/i18n';
import { useApp } from '../lib/store';
import { conflictWindow, findConflicts } from '../lib/engine';
import { signInWithGoogle } from '../lib/googleAuth';

export const GoogleG = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.5-4.1 7-10.2 7-17.6z" /><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z" /></svg>
);

type NavPanel = 'dream' | 'rings' | 'spaces' | 'conflicts' | 'memory' | 'journal' | 'people' | 'map' | 'budget' | 'scenarios' | null;
const LIFE_NAV: { id: string; label: string; panel: NavPanel }[] = [
  { id: 'cadran', label: 'Cadran', panel: null }, { id: 'rings', label: 'Anneaux', panel: 'rings' }, { id: 'spaces', label: 'Espaces', panel: 'spaces' },
  { id: 'conflicts', label: 'Conflits', panel: 'conflicts' }, { id: 'memory', label: 'Mémoire', panel: 'memory' }, { id: 'journal', label: 'Historique', panel: 'journal' },
];
const WED_NAV: { id: string; label: string; panel: NavPanel }[] = [
  { id: 'dream', label: 'Salon', panel: 'dream' }, { id: 'cadran', label: 'Cadran', panel: null }, { id: 'rings', label: 'Anneaux', panel: 'rings' }, { id: 'people', label: 'Personnes', panel: 'people' },
  { id: 'map', label: 'Carte', panel: 'map' }, { id: 'budget', label: 'Budget', panel: 'budget' }, { id: 'scenarios', label: 'Scénarios', panel: 'scenarios' }, { id: 'conflicts', label: 'Conflits', panel: 'conflicts' },
];

export function useDesktop(q = '(min-width: 1024px)') {
  const [d, setD] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const m = window.matchMedia(q); const f = () => setD(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [q]);
  return d;
}

export default function TopBar() {
  const A = useApp.getState;
  const railOpen = useApp((s) => s.railOpen), panel = useApp((s) => s.panel), sync = useApp((s) => s.sync), user = useApp((s) => s.user), selected = useApp((s) => s.selected), draft = useApp((s) => s.draft);
  const hasConf = useApp((s) => { const w = conflictWindow(s.settings, Math.floor(Date.now() / 3600000) * 3600000); return findConflicts(s.data, s.settings, w[0], w[1]).some((c) => c.hard); });
  const wedU = useApp((s) => s.settings.universe === 'wedding');
  const wideL = useDesktop('(min-width: 768px)'), wideW = wideL;
  const wide = wedU ? wideW : wideL; const NAV = wedU ? WED_NAV : LIFE_NAV;
  const home = () => { const s = A(); s.setPanel(null); s.select(null); s.setDraft(null); s.setProposal(null); };
  const active = panel && (NAV.some((n) => n.panel === panel) || panel === 'person') ? (panel === 'person' ? 'people' : panel) : panel === 'settings' || panel === 'account' ? panel : 'cadran';
  const go = (p: NavPanel) => { const s = A(); s.select(null); s.setDraft(null); s.setProposal(null); s.setPanel(p); };
  const login = () => { if (user) { A().select(null); A().setDraft(null); A().setPanel('account'); return; } if (!signInWithGoogle('HORS LOGE')) { A().select(null); A().setDraft(null); A().setPanel('account'); } };
  const initial = (user?.email || '?')[0].toUpperCase();
  return (
    <header className="topbar fixed top-0 inset-x-0 z-50 flex items-center justify-between gap-2 sm:gap-3 px-3 sm:pl-7 md:pl-[4.2rem] sm:pr-7 h-[4.4rem] sm:h-[5.2rem]">
      <button onClick={wide ? home : () => A().setRailOpen(!railOpen)} className="flex items-center gap-2.5 min-w-0 shrink-0" aria-label={wide ? 'LE MONDE AIME · retour au cadran' : 'Menu LE MONDE AIME'} aria-expanded={!wide ? railOpen : undefined}>
        <span className="flex flex-col items-start leading-none"><span className="text-[12px] sm:text-[15px] tracking-[.2em] sm:tracking-[.3em] font-semibold whitespace-nowrap">LE MONDE AIME</span></span>
        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: sync === 'synced' ? '#86efac' : sync === 'saving' ? 'var(--glow)' : sync === 'idle' ? 'var(--dim)' : '#fbbf24' }} title={`Synchronisation : ${sync}`} aria-label={`Synchronisation : ${sync}`} />
      </button>


      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {!wedU && !useApp.getState().settings.wedding && <button className="btn-round" onClick={() => A().setDreamCreate(true)} aria-label="Imaginez votre mariage" title="Imaginez votre mariage"><Heart size={18} /></button>}
        {!wide && <button className="btn-round relative" onClick={() => go('conflicts')} aria-label="Alertes et conflits"><Bell size={19} />{hasConf && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full" style={{ background: '#f472b6' }} />}</button>}
        {user ? (
          <button onClick={login} className="btn-round font-semibold" style={{ background: 'var(--fg)', color: 'var(--ink)', borderColor: 'transparent' }} aria-label={`Compte : ${user.email}`}>{initial}</button>
        ) : (
          <button onClick={login} className="btn-google" aria-label={t('Se connecter avec Google')}><GoogleG /></button>
        )}
      </div>
    </header>
  );
}
