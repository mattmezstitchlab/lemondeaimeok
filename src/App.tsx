import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { BookOpen, Filter, ArrowLeft, Film, Music2, Radio, Globe2, CloudSun, Play, Heart, Map as MapIcon, Wallet, GitBranch, Users, ChevronLeft, ChevronRight, Clock, History, Image as ImageIcon, Maximize2, Plus, Search, Settings2, TriangleAlert, Layers, Sparkles, CalendarHeart, Crosshair, Share2, Repeat } from 'lucide-react';
import { intlLocale } from './lib/i18n';
import { useApp } from './lib/store';
import { THEMES } from './lib/themes';
import { SCALES, getSpan, stepFocus } from './lib/scales';
import { instancesIn } from './lib/recurrence';
import { conflictWindow, findConflicts } from './lib/engine';
import { fmtTime, parts } from './lib/tz';
import { useSize } from './lib/hooks';
import { chime, soft, tick, wake } from './lib/sound';
import Dial from './components/Dial';
import MomentSheet from './components/MomentSheet';
import ProposalModal from './components/ProposalModal';
import CommandBar from './components/CommandBar';
import LiveDay from './components/LiveDay';
import PreviewOwner from './components/Preview';
import { AccountSheet, SpacesSheet, ConflictsSheet, JournalSheet, MemorySheet, RingSheet } from './components/Panels';
import SettingsSheet from './components/Settings';
import Sky from './components/Sky';
import { t } from './lib/i18n';
import { applyTheme } from './lib/themes';
import { dayTimes, skyColors, sunPos, weatherSky, sceneOf } from './lib/astro';
import { defaultLoc, sceneFromCode, weatherDay, ymd } from './lib/weather';
import TopBar, { useDesktop } from './components/TopBar';
import SideRail, { type RailItem } from './components/SideRail';
import { BudgetSheet, MapSheet, ModeBar, PeopleSheet, ProfileSheet, ScenariosSheet } from './components/Wedding';
import WorldScreen from './components/World';
import SoundtrackPage from './components/Soundtrack';
import ForeverPage from './components/Forever';
import SoundLive from './components/SoundLive';
import DreamPage from './components/Dream';
import DreamCreate from './components/DreamCreate';
import Trailer from './components/Trailer';
import { pageStyle } from './components/Page';

function Clouds() {
  return <div className="clouds" aria-hidden><i className="cloud c1" /><i className="cloud c2" /><i className="cloud c3" /><i className="cloud c4" /></div>;
}

function Stars() {
  const shadow = useMemo(() => Array.from({ length: 110 }, () => `${Math.round(Math.random() * 2000) - 200}px ${Math.round(Math.random() * 1400) - 100}px 0 ${Math.random() > 0.8 ? 1 : 0}px rgba(200,210,255,${(0.25 + Math.random() * 0.6).toFixed(2)})`).join(','), []);
  return <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden><div className="stars" style={{ boxShadow: shadow }} /></div>;
}


export default function App() {
  const A = useApp.getState;
  const boot = useApp((s) => s.boot), st = useApp((s) => s.settings), zoomTarget = useApp((s) => s.zoomTarget), zoom = useApp((s) => s.zoom);
  const selected = useApp((s) => s.selected), draft = useApp((s) => s.draft), panel = useApp((s) => s.panel), proposal = useApp((s) => s.proposal);
  const horsLoge = useApp((s) => s.horsLoge), art = useApp((s) => s.art), film = useApp((s) => s.film), worldOpen = useApp((s) => s.worldOpen), worldCenter = useApp((s) => s.world), soundLive = useApp((s) => s.soundLive), dreamCreate = useApp((s) => s.dreamCreate), trailerOpen = useApp((s) => s.trailerOpen);
  const toasts = useApp((s) => s.toasts), joinOffer = useApp((s) => s.joinOffer), follow = useApp((s) => s.follow);
  const history = useApp((s) => s.history), cursor = useApp((s) => s.cursor);
  const nConf = useApp((s) => { if (!s.railOpen) return 0; const w = conflictWindow(s.settings, Math.floor(Date.now() / 3600000) * 3600000); return findConflicts(s.data, s.settings, w[0], w[1]).filter((c) => c.hard).length; });
  const desktop = useDesktop();
  const wideNav = useDesktop(useApp.getState().settings.universe === 'wedding' ? '(min-width: 1420px)' : '(min-width: 1280px)');
  const areaRef = useRef<HTMLDivElement>(null);
  const { w, h } = useSize(areaRef);
  const th = THEMES[st.theme];
  const lang = st.lang || 'fr';
  const locOf = st.location ?? defaultLoc(st.tz);
  useEffect(() => {
    if (!st.sky?.ambient || st.theme === 'monochrome') return; let off = false;
    const apply = async () => {
      const n = Date.now(); const sun = sunPos(n, locOf.lat, locOf.lng); let sky = skyColors(sun.elev);
      if (st.integrations?.weather !== false) { try { const p = parts(n, st.tz); const d = ymd(p.y, p.m, p.d); const w = await weatherDay(locOf.lat, locOf.lng, d, st.tz, d); const h = [...w.hours].reverse().find((x) => x.t <= n); if (h) { const r = sceneFromCode(h.code, h.cloud); sky = weatherSky(sky, sceneOf(r.id, r.k)); } } catch { /* hors ligne */ } }
      if (off) return; const r = document.documentElement.style; r.setProperty('--c1', sky.top); r.setProperty('--c2', sky.mid); r.setProperty('--c3', sky.bottom); r.setProperty('--c4', sky.mid);
    };
    void apply(); const id = setInterval(() => void apply(), 5 * 60000);
    return () => { off = true; clearInterval(id); applyTheme(st.theme, st.accent); };
  }, [st.sky?.ambient, st.theme, st.accent, st.tz, st.integrations?.weather, locOf.lat, locOf.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  void dayTimes;

  /* ---- boot, zoom animator ---- */
  useEffect(() => { void A().init(); }, [A]);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const s = useApp.getState(); const d = s.zoomTarget - s.zoom;
      if (Math.abs(d) > 0.003) useApp.setState({ zoom: s.zoom + d * (s.settings.motion === 'reduced' ? 1 : 0.17) });
      else if (d !== 0) useApp.setState({ zoom: s.zoomTarget });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => { document.documentElement.classList.toggle('reduce', st.motion === 'reduced' || window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, [st.motion]);
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'visible') { void A().refreshShared(); void A().syncSpaces(); void A().pull(); } };
    const onOn = () => void A().pushNow();
    const onOff = () => useApp.setState({ sync: 'offline' });
    document.addEventListener('visibilitychange', onVis); window.addEventListener('online', onOn); window.addEventListener('offline', onOff);
    const iv = setInterval(() => { if (document.visibilityState === 'visible') { void A().refreshShared(); void A().syncSpaces(); } }, 15000);
    return () => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('online', onOn); window.removeEventListener('offline', onOff); clearInterval(iv); };
  }, [A]);

  /* ---- sounds + reminders ---- */
  const last = useRef(Date.now());
  useEffect(() => {
    const iv = setInterval(() => {
      const s = useApp.getState(); const now = Date.now(); const from = last.current; last.current = now;
      const p = parts(now, s.settings.tz);
      if ((s.settings.sound === 'ticks' || s.settings.sound === 'all') && !s.horsLoge) tick();
      if ((s.settings.sound === 'chime' || s.settings.sound === 'all') && p.mi === 0 && p.s === 0 && !s.horsLoge) chime();
      const mine = Object.values(s.data.moments).filter((m) => m.owner === 'me' && (m.reminders.length || s.settings.sound === 'all'));
      for (const i of instancesIn(mine, from, now + 1440 * 60000 + 1, s.settings.tz)) {
        for (const r of i.m.reminders) {
          const at = i.start - r * 60000;
          if (at > from && at <= now && s.settings.notify && typeof Notification !== 'undefined' && Notification.permission === 'granted') { try { new Notification(i.m.title, { body: `${r >= 1440 ? t('demain') : t('dans {n} min', { n: r })} · ${fmtTime(i.start, s.settings.tz, s.settings.hour12)}` }); } catch { /* ignore */ } }
          if (at > from && at <= now) s.toast(`« ${i.m.title} » ${r >= 1440 ? 'demain' : `dans ${r >= 60 ? r / 60 + ' h' : r + ' min'}`} · ${fmtTime(i.start, s.settings.tz, s.settings.hour12)}`, { action: { label: 'Ouvrir', run: () => A().reveal(i.id, i.recurring ? i.start : undefined) } });
        }
        if (s.settings.sound === 'all' && i.start > from && i.start <= now && !s.horsLoge) soft();
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [A]);

  /* ---- keyboard ---- */
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      wake();
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      const s = useApp.getState();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); s.setPanel('search'); return; }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); e.shiftKey ? s.redo() : s.undo(); return; }
      if (e.key === 'Escape' && (e.defaultPrevented || s.trailerOpen || s.dreamCreate)) return;
      if (e.key === 'Escape') { if (s.art) { s.setArt(false); if (document.fullscreenElement) void document.exitFullscreen(); } else if (s.proposal) s.setProposal(null); else if (s.panel) s.setPanel(null); else if (s.draft) s.setDraft(null); else if (s.selected) s.select(null); else if (s.pin) s.setPin(null); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || s.horsLoge || s.film || s.worldOpen || s.soundLive || s.dreamCreate || s.trailerOpen) return;
      if (e.key === '/') { e.preventDefault(); s.setPanel('search'); }
      else if (e.key === 'n') { e.preventDefault(); const n = Math.ceil(Date.now() / 3600000) * 3600000; s.openDraft(n, n + 3600000); }
      else if (e.key === 'h' && s.settings.universe === 'wedding' && s.settings.wedding) s.setHorsLoge(true);
      else if (e.key === 'w') s.setWorld(!s.world);
      else if (e.key === 'W') s.openWorld();
      else if (e.key === 'c') s.setPanel(s.panel === 'sky' ? null : 'sky');
      else if (e.key === 'm' && s.settings.universe === 'wedding') s.setPanel(s.panel === 'soundtrack' ? null : 'soundtrack');
      else if (e.key === 'f') { s.setArt(true); document.documentElement.requestFullscreen?.().catch(() => undefined); }
      else if (e.key === '0' || e.key === 'Home') s.goNow();
      else if (e.key === '+' || e.key === '=') s.setZoomTarget(Math.round(s.zoomTarget) - 1);
      else if (e.key === '-') s.setZoomTarget(Math.round(s.zoomTarget) + 1);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const sc = Math.round(s.zoomTarget); const f = s.follow ? Date.now() : s.focus; s.setFocus(stepFocus(sc, f, e.key === 'ArrowLeft' ? -1 : 1, s.settings.tz)); }
    };
    window.addEventListener('keydown', k); window.addEventListener('pointerdown', wake, { once: true });
    return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => {
    const f = () => { if (!document.fullscreenElement && useApp.getState().art) useApp.getState().setArt(false); };
    document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f);
  }, []);

  /* ---- layout ---- */
  const momentOpen = !!(selected || draft);
  const footRef = useRef<HTMLElement>(null);
  const { h: footerH } = useSize(footRef);
  const size = Math.max(220, Math.min(w, h) - (art ? 0 : 6));
  const scale = Math.round(zoom);
  const focus = useApp((s) => s.focus);
  const UNIT = [1000, 6e4, 36e5, 864e5, 6048e5, 2629800000, 7889400000, 31557600000, 315576000000, 1];
  const dateOff = follow || scale >= 9 ? 0 : Math.max(-30, Math.min(30, Math.round((focus - Date.now()) / UNIT[scale])));
  const setDate = (v: number) => {
    if (v === 0) { useApp.setState({ focus: Date.now(), follow: true }); return; }
    let t = Date.now(); for (let k = 0; k < Math.abs(v); k++) t = stepFocus(scale, t, Math.sign(v), st.tz);
    A().setFocus(t);
  };
  const dateLbl = scale >= 9 ? '—' : (() => { const q = parts(follow ? Date.now() : focus, st.tz); const z = (n: number) => String(n).padStart(2, '0'); return `${z(q.d)}/${z(q.m)}/${z(q.y % 100)}`; })();

  useEffect(() => { if (boot === 'ok' && st.universe === 'wedding') useApp.getState().ensureSound(); }, [boot, st.universe]);

  const real = st.wedding?.isDemo === false; const wed = st.universe === 'wedding'; const go = (f: () => void) => () => { A().setRailOpen(false); f(); };
  const items: RailItem[] = [
    { g: 'Recherche', i: Search, l: t('Rechercher · créer, dire une intention'), k: '/', p: 'search', f: go(() => A().setPanel('search')) },
    { g: 'Recherche', i: Plus, l: t('Nouveau moment'), f: go(() => { const q = 15 * 60000; const s0 = Math.ceil((follow ? Date.now() : A().focus) / q) * q; A().setPanel(null); A().openDraft(s0, s0 + 36e5); }) },
    { g: 'Cadran', i: Layers, l: t('Anneaux'), p: 'rings', f: go(() => A().setPanel('rings')) },
    { g: 'Cadran', i: CloudSun, l: t('Ciel & temps'), k: 'c', p: 'sky', f: go(() => A().setPanel('sky')) },
    { g: 'Cadran', i: TriangleAlert, l: nConf ? `${t('Conflits')} (${nConf})` : t('Conflits'), p: 'conflicts', f: go(() => A().setPanel('conflicts')) },
    ...(st.universe === 'wedding' && st.wedding ? [{ g: 'Cadran', i: CalendarHeart, l: t('Aller au jour J'), f: go(() => { A().setPanel(null); useApp.setState({ focus: st.wedding!.date, follow: false }); A().setZoomTarget(3); }) }, { g: 'Cadran', i: Filter, l: t('Filtres du mariage'), f: go(() => { A().setPanel(null); A().setFiltersOpen(true); }) }] : []),
    { g: 'Cadran', i: Maximize2, l: t('Horloge plein écran'), k: 'f', f: go(() => { A().setPanel(null); A().setArt(true); document.documentElement.requestFullscreen?.().catch(() => undefined); }) },
    ...(wed ? [{ g: 'Lieux', i: MapIcon, l: t('Carte & lieux'), p: 'map', f: go(() => A().setPanel('map')) }] : []),
    { g: 'Lieux', i: Globe2, l: t('THE WORLD · carte plein écran'), k: 'W', f: go(() => { A().setPanel(null); A().openWorld(); }) },
    { g: 'Lieux', i: Crosshair, l: worldCenter ? t('Retirer la carte du centre') : t('Carte au centre du cadran'), k: 'w', f: go(() => { A().setPanel(null); A().setWorld(!worldCenter); }) },
    ...(wed ? [{ g: 'Mariage', i: Users, l: t('Personnes · invités et prestataires'), p: 'people', f: go(() => A().setPanel('people')) }, { g: 'Mariage', i: Wallet, l: t('Budget'), p: 'budget', f: go(() => A().setPanel('budget')) }, { g: 'Mariage', i: GitBranch, l: t('Scénarios'), p: 'scenarios', f: go(() => A().setPanel('scenarios')) }, { g: 'Mariage', i: Music2, l: t('Soundtrack · la partition du mariage'), k: 'm', p: 'soundtrack', f: go(() => A().setPanel('soundtrack')) }, { g: 'Mariage', i: Sparkles, l: t('Salon · LE MONDE AIME'), p: 'dream', f: go(() => A().openDream('lobby')) }] : []),
    ...(st.universe === 'wedding' && st.wedding ? [{ g: 'Vivre', i: Play, l: t('Vivre notre mariage'), f: go(() => { A().setPanel(null); A().setFilm(true); }) }, { g: 'Vivre', i: Film, l: t('Bande-annonce de votre mariage'), f: go(() => { A().setPanel(null); A().setTrailer(true); }) }, { g: 'Vivre', i: Radio, l: t('Mode LIVE · DJ et musiciens'), f: go(() => A().setSoundLive(true, null)) }] : []),
    ...(wed && st.wedding ? [{ g: 'Vivre', i: Clock, l: t('Jour J · Live'), k: 'h', f: go(() => { A().setPanel(null); A().setHorsLoge(true); }) }] : []),
    { g: 'Mémoire', i: ImageIcon, l: t('Mémoire vivante'), p: 'memory', f: go(() => A().setPanel('memory')) },
    { g: 'Mémoire', i: BookOpen, l: t('Forever · capsules & livre'), f: go(() => A().openForever()) },
    { g: 'Mémoire', i: History, l: t('Historique'), p: 'journal', f: go(() => A().setPanel('journal')) },
    { g: 'Mémoire', i: Share2, l: t('Espaces partagés'), p: 'spaces', f: go(() => A().setPanel('spaces')) },
    { g: 'Réglages', i: Settings2, l: t('Réglages'), p: 'settings', f: go(() => A().openSettings()) },
    { g: 'Réglages', i: Repeat, l: wed ? t('Revenir à la vie quotidienne') : t('Mode Mariage'), f: go(() => { A().setPanel(null); A().setUniverse(wed ? 'life' : 'wedding'); }) },
    ...(real ? [] : [{ g: 'Réglages', i: Heart, l: t('Imaginez votre mariage'), f: go(() => { A().setPanel(null); A().setDreamCreate(true); }) }]),
  ];
  return (
    <div key={lang} className={`fixed inset-0 overflow-hidden ${th.mono ? 'is-mono' : ''} ${!th.mono && !panel ? 'on-portrait' : ''}`} style={{ background: 'var(--bg)' }}>
      {th.mono ? <><Clouds />{th.stars && <Stars />}</> : <div className="portrait-bg" aria-hidden />}

      {!art && !film && <TopBar />}
      {!art && !horsLoge && !film && <ModeBar />}
      {!art && !horsLoge && !film && <SideRail items={items} panel={panel} />}

      {/* dial area */}
      <div ref={areaRef} className="absolute" style={{ zIndex: 0, isolation: 'isolate', top: art ? 0 : desktop ? 74 : 118, left: 0, right: art ? 0 : desktop && proposal ? 470 : desktop ? '34%' : 0, bottom: art ? 0 : footerH, transition: 'right .45s cubic-bezier(.2,.8,.2,1)' }} onClick={() => art && A().setArt(false)}>
        <div className="w-full h-full flex items-center justify-center">{w > 0 && <Dial size={size} />}</div>
      </div>


      {art && <p className="absolute bottom-4 inset-x-0 text-center text-[10px] uppercase tracking-[.4em] opacity-30 pointer-events-none">Touchez ou Échap pour revenir</p>}

      {boot === 'loading' && !art && <p className="absolute top-[5.4rem] inset-x-0 text-center text-[11px] uppercase tracking-[.3em] anim-fade pointer-events-none" style={{ color: 'var(--dim)' }}>Synchronisation de l'univers…</p>}
      {boot === 'empty-offline' && !art && <p className="absolute top-[4.2rem] inset-x-0 text-center text-xs px-6" style={{ color: 'var(--coral)' }}>Hors connexion : la démonstration n'a pas pu être chargée. Vos moments restent enregistrés sur cet appareil.</p>}

      {/* footer controls */}
      {!art && (
        <footer ref={footRef} className="absolute bottom-0 left-0 z-20 flex flex-col items-center gap-3 pb-3 sm:pb-4 pt-2" style={{ right: desktop && proposal ? 470 : 0, transition: 'right .45s cubic-bezier(.2,.8,.2,1)' }}>
          <div className="flex items-center justify-center gap-2 w-full max-w-[1040px] px-3">
            <button className="btn-round shrink-0" onClick={() => { const sc = Math.round(zoomTarget); A().setFocus(stepFocus(sc, follow ? Date.now() : A().focus, -1, st.tz)); }} aria-label={t('Période précédente')}><ChevronLeft size={20} /></button>
            <div className="hidden sm:block flex-1 min-w-[120px] px-2"><label className="block flex-1 min-w-0">
              <span className="flex justify-between text-[10px] uppercase tracking-[.2em] -mb-1 gap-2" style={{ color: 'var(--dim)' }}><span className="whitespace-nowrap">{t('Date')}</span><span className="truncate capitalize whitespace-nowrap" style={{ color: 'var(--fg)' }}>{dateLbl}</span></span>
              <input type="range" className="hl-range" min={-30} max={30} step={1} disabled={scale >= 9} value={dateOff} onChange={(e) => setDate(+e.target.value)} aria-label={t('Se déplacer dans le temps')} aria-valuetext={dateLbl} />
            </label></div>
            <button className="btn-round shrink-0" onClick={() => { const sc = Math.round(zoomTarget); A().setFocus(stepFocus(sc, follow ? Date.now() : A().focus, 1, st.tz)); }} aria-label={t('Période suivante')}><ChevronRight size={20} /></button>
          </div>
          <LayoutGroup>
            <div className="glass w-[min(94%,760px)] grid grid-cols-5 sm:grid-cols-10 gap-0.5 rounded-[1.6rem] sm:rounded-full p-1" role="tablist" aria-label={t('Échelle de temps')}>
              {SCALES.map((s) => {
                const on = Math.round(zoomTarget) === s.id;
                return (
                  <button key={s.id} role="tab" aria-selected={on} onClick={() => A().setZoomTarget(s.id)} className="relative px-0.5 py-2 text-[10px] sm:text-[11px] uppercase tracking-[.06em] sm:tracking-[.08em] rounded-full whitespace-nowrap text-center font-medium" style={{ color: on ? 'var(--ink)' : 'var(--dim)' }}>
                    {on && <motion.span layoutId="scale-pill" className="absolute inset-0 rounded-full" style={{ background: 'var(--fg)' }} transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                    <span className="relative">{t(s.label)}</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
          <div className="sm:hidden w-[min(94%,760px)] flex items-center gap-3 px-1">
            <label className="block flex-1 min-w-0">
              <span className="flex justify-between text-[10px] uppercase tracking-[.2em] -mb-1 gap-2" style={{ color: 'var(--dim)' }}><span className="whitespace-nowrap">{t('Date')}</span><span className="truncate capitalize whitespace-nowrap" style={{ color: 'var(--fg)' }}>{dateLbl}</span></span>
              <input type="range" className="hl-range" min={-30} max={30} step={1} disabled={scale >= 9} value={dateOff} onChange={(e) => setDate(+e.target.value)} aria-label={t('Se déplacer dans le temps')} aria-valuetext={dateLbl} />
            </label>
          </div>
        </footer>
      )}


      <AnimatePresence>
        {panel === 'rings' && <RingSheet key="rings" />}
        {panel === 'settings' && <SettingsSheet key="settings" />}
        {panel === 'journal' && <JournalSheet key="journal" />}
        {panel === 'conflicts' && <ConflictsSheet key="conflicts" />}
        {panel === 'memory' && <MemorySheet key="memory" />}
        {panel === 'forever' && <ForeverPage key="forever" />}
        {panel === 'account' && <AccountSheet key="account" />}
        {panel === 'sky' && <Sky key="sky" />}
        {panel === 'soundtrack' && <SoundtrackPage key="soundtrack" />}
        {panel === 'dream' && <DreamPage key="dream" />}
        {panel === 'spaces' && <SpacesSheet key="spaces" />}
        {panel === 'people' && <PeopleSheet key="people" />}
        {panel === 'person' && <ProfileSheet key="person" />}
        {panel === 'map' && <MapSheet key="map" />}
        {panel === 'budget' && <BudgetSheet key="budget" />}
        {panel === 'scenarios' && <ScenariosSheet key="scenarios" />}
        {momentOpen && !art && <MomentSheet key="moment" />}
        {proposal && !horsLoge && !film && <ProposalModal key="proposal" />}
        {panel === 'search' && <CommandBar key="search" />}
      </AnimatePresence>

      {joinOffer && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-4" style={{ background: 'color-mix(in srgb, var(--bg) 70%, transparent)', backdropFilter: 'blur(10px)' }}>
          <div className="glass-strong rounded-3xl p-6 max-w-sm w-full text-center space-y-3" role="dialog" aria-label="Moment partagé">
            <div className="text-[10px] uppercase tracking-[.3em]" style={{ color: 'var(--dim)' }}>Temps partagé</div>
            <h3 className="serif text-2xl">{joinOffer.moment.title}</h3>
            <p className="text-sm" style={{ color: 'var(--dim)' }}>{joinOffer.moment.start ? `${new Date(joinOffer.moment.start).toLocaleString(intlLocale(), { timeZone: st.tz, dateStyle: 'full', timeStyle: 'short' })}` : ''}<br />Accès : {joinOffer.perm === 'read' ? 'lecture seule' : joinOffer.perm === 'collab' ? 'collaboration' : 'administration'}. Une seule référence, partagée avec l'organisateur.</p>
            <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={() => A().dismissJoin()}>Plus tard</button><button className="btn-solid flex-1" onClick={() => A().acceptJoin()}>Rejoindre ce moment</button></div>
          </div>
        </div>
      )}

      <div className="fixed z-[70] inset-x-0 flex flex-col items-center gap-2 pointer-events-none px-4" style={film || soundLive ? { top: soundLive ? 14 : 74 } : { bottom: draft ? 100 : panel || momentOpen ? 24 : footerH + 12 }} aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div key={t.id} layout initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} className="pointer-events-auto glass-strong rounded-full pl-4 pr-2 py-2 flex items-center gap-3 text-sm shadow-xl max-w-[92vw]">
              <span className="truncate">{t.msg}</span>
              {t.action && <button className="btn-solid !py-1" onClick={() => { t.action!.run(); A().dismissToast(t.id); }}>{t.action.label}</button>}
              <button className="opacity-50 hover:opacity-100 px-1" onClick={() => A().dismissToast(t.id)} aria-label="Fermer">×</button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>{film && <PreviewOwner key="film" />}</AnimatePresence>
      <AnimatePresence>{worldOpen && <WorldScreen key="world" />}</AnimatePresence>
      <AnimatePresence>{soundLive && <SoundLive key="soundlive" />}</AnimatePresence>
      <AnimatePresence>{trailerOpen && <Trailer key="trailer" />}</AnimatePresence>
      <AnimatePresence>{dreamCreate && <DreamCreate key="dreamcreate" />}</AnimatePresence>
      <AnimatePresence>{horsLoge && st.universe === 'wedding' && st.wedding && <LiveDay key="live" />}</AnimatePresence>
      {scale < 0 && null}
    </div>
  );
}
