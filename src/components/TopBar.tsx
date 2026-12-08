import { useEffect, useState } from 'react';
import { CloudSun, Circle, Heart, Search, Settings2 } from 'lucide-react';
import { t } from '../lib/i18n';
import { useApp } from '../lib/store';
import { conflictWindow, findConflicts } from '../lib/engine';
import { signInWithGoogle } from '../lib/googleAuth';

export const GoogleG = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.5-4.1 7-10.2 7-17.6z" /><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z" /></svg>
);

export function useDesktop(q = '(min-width: 1024px)') {
  const [d, setD] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const m = window.matchMedia(q); const f = () => setD(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [q]);
  return d;
}

/**
 * La barre du haut ne porte plus d'index : l'index, c'est la pilule AIME.
 * Il ne reste ici que ce qui n'a pas sa place dans AI · + · ME :
 *   le nom de l'œuvre, la recherche, le compte, et le point de synchronisation.
 */
export default function TopBar() {
  const A = useApp.getState;
  const sync = useApp((s) => s.sync), user = useApp((s) => s.user);
  const wedU = useApp((s) => s.settings.universe === 'wedding');
  const hasConf = useApp((s) => {
    const w = conflictWindow(s.settings, Math.floor(Date.now() / 3600000) * 3600000);
    return findConflicts(s.data, s.settings, w[0], w[1]).some((c) => c.hard);
  });
  const home = () => { const s = A(); s.setPanel(null); s.select(null); s.setDraft(null); s.setProposal(null); s.setSheetPlus(false); s.goNow(); };
  const login = () => { if (user) { A().setPanel('account'); return; } if (!signInWithGoogle('AIME')) A().setPanel('account'); };
  const initial = (user?.email || '?')[0].toUpperCase();
  const dot = sync === 'synced' ? '#86efac' : sync === 'saving' ? 'var(--glow)' : sync === 'idle' ? 'var(--dim)' : '#fbbf24';

  return (
    <header className="topbar fixed top-0 inset-x-0 z-50 flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 h-[4.4rem] sm:h-[4.8rem]">
      <button onClick={home} className="flex items-center gap-2.5 min-w-0 shrink-0" aria-label={t('AIME · retour au cadran')}>
        <span className="text-[12px] sm:text-[14px] tracking-[.2em] sm:tracking-[.28em] font-semibold whitespace-nowrap">AIME</span>
        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: dot }} title={`${t('Synchronisation')} : ${sync}`} aria-label={`${t('Synchronisation')} : ${sync}`} />
      </button>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {!wedU && !useApp.getState().settings.wedding && (
          <button className="btn-round" onClick={() => A().setDreamCreate(true)} aria-label={t('Imaginez votre mariage')} title={t('Imaginez votre mariage')}><Heart size={17} /></button>
        )}
        <button className="btn-round relative" onClick={() => A().setPanel('search')} aria-label={t('Rechercher · créer, dire une intention')} title="/">
          <Search size={18} />{hasConf && <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full" style={{ background: '#f472b6' }} />}
        </button>
        <button className="btn-round hidden sm:flex" onClick={() => A().setPanel('sky')} aria-label={t('Ciel & temps')} title="C"><CloudSun size={18} /></button>
        <button className="btn-round hidden sm:flex" onClick={() => A().openSettings()} aria-label={t('Réglages')} title="Réglages"><Settings2 size={17} /></button>
        {user ? (
          <button onClick={login} className="btn-round font-semibold" style={{ background: 'var(--fg)', color: 'var(--ink)', borderColor: 'transparent' }} aria-label={`${t('Compte')} : ${user.email}`}>{initial}</button>
        ) : (
          <button onClick={login} className="btn-google" aria-label={t('Se connecter avec Google')}><GoogleG /></button>
        )}
      </div>
    </header>
  );
}

export { Circle };
