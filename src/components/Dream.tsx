import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, Check, ChevronDown, ChevronRight, Download, Film, Globe2, Maximize2, Music2, Pencil, Play, Plus, Share2, Sparkles, Trash2, X } from 'lucide-react';
import { together, togetherText } from '../lib/forever';
import { useApp } from '../lib/store';
import { DARKV, LIGHT, LivingSky, PhotoPicker, photoPool, useBox, useCountdown, useDream, isReal, pad2, siteUrl } from './DreamCommon';
import { EXPORTS, PosterSVG, exportPoster, toPosterData, type ExportKind } from './Poster';
import Companion from './DreamCompanion';
import DreamSite from './DreamSite';
import { Avatar } from './Wedding';
import { Cover, TrackListen } from './SoundCore';
import { POSTER_STYLES, DEFAULT_MILESTONES, chaptersOf, decisionsOf, milestoneDate, milestoneLabel, countdown } from '../lib/dream';
import { conflictWindow, findConflicts, budgetLines, budgetTotals, money } from '../lib/engine';
import { dayTimes } from '../lib/astro';
import { cuesOf, fmtDur } from '../lib/soundtrack';
import { dayLength, dayStart, dayStartPlus, fmtDay, fmtLong, fmtShort, fmtTime } from '../lib/tz';
import { uid, type DreamPoster, type Milestone } from '../lib/types';

const TABS = [['lobby', 'Salon'], ['poster', 'Affiche'], ['countdown', 'Compte à rebours'], ['minisite', 'Mini-site']] as const;
const hero = { backgroundImage: 'url(/dream/floral.jpg)', backgroundSize: 'cover', backgroundPosition: 'center' } as const;

function Section({ light, children, id, className = '' }: { light?: boolean; children: React.ReactNode; id?: string; className?: string }) {
  return <section id={id} className={`${light ? 'lma-white' : ''} ${className}`} style={light ? LIGHT : DARKV}><div className="mx-auto px-5 sm:px-10 py-14 sm:py-24" style={{ maxWidth: 1180 }}>{children}</div></section>;
}
const H2 = ({ children, k }: { children: React.ReactNode; k?: string }) => <div className="mb-8 sm:mb-12"><div className="text-[0.78rem] tracking-[.4em] uppercase opacity-70 mb-3">{k}</div><h2 className="serif leading-[1.04]" style={{ fontSize: 'clamp(2.2rem, 6vw, 4.2rem)', fontWeight: 400, letterSpacing: '-.02em' }}>{children}</h2></div>;

/* ================================================================ SALON */
function JourJRing({ cd, days }: { cd: ReturnType<typeof countdown>; days: number | null }) {
  const past = cd.past; const n = past ? cd.totalDays : days ?? 0; const prog = past ? 1 : Math.max(0.02, 1 - Math.min(1, n / 365)); const R = 86; const C = 2 * Math.PI * R;
  return (
    <div className="hidden lg:block shrink-0 relative" style={{ width: 236, height: 236 }} role="img" aria-label={past ? `Ensemble depuis ${n} jours` : `Jour J dans ${n} jours`}>
      <svg viewBox="-118 -118 236 236" className="absolute inset-0 w-full h-full">
        <circle r={112} fill="rgba(8,4,4,.28)" /><circle r={R + 12} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth={0.8} strokeDasharray="1 5" />
        <circle r={R} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth={1} />
        <circle r={R} fill="none" stroke="#6ea0ff" strokeWidth={3} strokeLinecap="round" strokeDasharray={`${C * prog} ${C}`} transform="rotate(-90)" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[0.7rem] tracking-[.34em] uppercase opacity-85">{past ? 'Depuis' : days === 0 ? 'Aujourd’hui' : 'Jour J'}</span>
        <span className="tabular-nums leading-none my-1.5" style={{ fontSize: '3.6rem', fontWeight: 300, letterSpacing: '-.04em' }}>{days === 0 ? '0' : n}</span>
        <span className="text-[0.7rem] tracking-[.34em] uppercase opacity-85">jours</span>
      </div>
    </div>
  );
}
const DEMO_IMG: Record<string, string> = { c1: '/dream/couple-sunset.jpg', c2: '/demo/fiancailles.jpg', c3: '/demo/domaine.jpg', c4: '/dream/floral.jpg', c5: '/demo/anniversaire.jpg', c6: '/demo/randonnee.jpg' };
function Chapters({ chapters, demoImages }: { chapters: ReturnType<typeof chaptersOf>; demoImages: boolean }) {
  const A = useApp.getState; const { st } = useDream(); const row = useRef<HTMLDivElement>(null); const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(chapters.length / 3)); const T = (x: number) => fmtTime(x, st.tz, st.hour12);
  const onScroll = () => { const e = row.current; if (!e) return; setPage(Math.min(pages - 1, Math.round((e.scrollLeft / Math.max(1, e.scrollWidth - e.clientWidth)) * (pages - 1)))); };
  const next = () => { const e = row.current; if (e) e.scrollBy({ left: e.clientWidth * 0.8, behavior: 'smooth' }); };
  return (
    <div id="lma-chapters" className="pt-8 sm:pt-10">
      <div className="text-[0.76rem] tracking-[.34em] uppercase mb-3.5 opacity-90">Les chapitres</div>
      <div className="relative">
        <div ref={row} onScroll={onScroll} className="flex gap-3.5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 pr-12">
          {chapters.map((c, i) => { const img = c.photos[0] || c.venue?.photo || (demoImages ? DEMO_IMG[c.id] : undefined); return (
            <button key={c.id} onClick={() => A().setTrailer(true, i)} aria-label={`Chapitre ${c.num} : ${c.title}`} className="snap-start shrink-0 relative overflow-hidden text-left rounded-2xl" style={{ width: 'min(78vw, 19.5rem)', height: '9.6rem', background: 'linear-gradient(135deg, #3a2218, #1a0f0a)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.22), 0 14px 34px -18px rgba(0,0,0,.8)' }}>
              {img && <img src={img} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />}
              <span className="absolute inset-0" style={{ background: 'linear-gradient(transparent 25%, rgba(8,4,4,.88))' }} />
              <span className="absolute left-4 right-4 bottom-3.5">
                <span className="block text-[0.64rem] tracking-[.24em] uppercase opacity-85">Chapitre {c.num}</span>
                <span className="block text-[1.25rem] font-medium leading-tight mt-0.5">{c.title}</span>
                <span className="flex items-center gap-2 mt-1.5 text-[0.82rem] tabular-nums opacity-90"><span className="w-5 h-5 rounded-full border border-white/80 flex items-center justify-center"><Play size={9} fill="currentColor" /></span>{c.start && c.end ? `${T(c.start)} – ${T(c.end)}` : 'À écrire par vous'}</span>
              </span>
            </button>); })}
        </div>
        {chapters.length > 2 && <button onClick={next} className="hidden sm:flex absolute right-0 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full items-center justify-center" style={{ background: 'rgba(0,0,0,.6)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.4)' }} aria-label="Chapitres suivants"><ChevronRight size={18} /></button>}
      </div>
      {pages > 1 && <div className="flex justify-center gap-2 mt-4" aria-hidden>{Array.from({ length: pages }, (_, i) => <span key={i} className="h-[3px] rounded-full transition-all" style={{ width: i === page ? 30 : 14, background: i === page ? '#fff' : 'rgba(255,255,255,.4)' }} />)}</div>}
    </div>
  );
}
function Lobby({ go }: { go: (t: 'poster' | 'countdown' | 'minisite') => void }) {
  const A = useApp.getState; const { st, data, W, dream, loc, couple, poster } = useDream(); const { cd, now } = useCountdown(W, st.tz);
  const conflicts = useMemo(() => { if (!W) return 0; const [a, b] = conflictWindow(st); return findConflicts(data, st, a, b).filter((c) => c.hard).length; }, [data, st, W]);
  if (!W || !dream || !poster || !cd) return null;
  const real = isReal(W); const decisions = decisionsOf(data, W, dream, conflicts); const people = Object.values(data.people).filter((p) => p.universe === 'wedding'); const prov = people.filter((p) => p.kind === 'provider'); const others = people.filter((p) => p.kind !== 'couple' && p.kind !== 'provider' && p.photo).slice(0, 8);
  const d0 = dayStart(W.date, st.tz); const prog = Object.values(data.moments).filter((m) => m.universe === 'wedding' && m.owner === 'me' && (m.ring || 'moments') === 'moments' && m.start >= d0 - 2 * 36e5 && m.start < d0 + 36 * 36e5).sort((a, b) => a.start - b.start);
  const tracks = W.music?.tracks || []; const cues = cuesOf(data.moments).filter((m) => m.universe === 'wedding'); const lines = budgetLines(data); const bt = budgetTotals(lines, W.budget);
  const sunDay = dayTimes(d0, dayLength(d0, st.tz), loc.lat, loc.lng); const T = (x: number | null) => (x ? fmtTime(x, st.tz, st.hour12) : '—');
  const toDest = (g: string) => { if (g === 'people' || g === 'map' || g === 'budget' || g === 'soundtrack' || g === 'timeline' || g === 'conflicts') A().setPanel(g as 'people'); else if (g === 'assistant') document.getElementById('lma-companion')?.scrollIntoView({ behavior: 'smooth' }); else go(g as 'poster'); };
  const days = cd.past ? null : cd.totalDays; const chapters = chaptersOf(data, W, st, dream);
  return (
    <div>
      <section className="relative w-full overflow-hidden text-white" style={{ minHeight: 'min(100vh, 64rem)', background: '#1a0f0a' }} aria-label="Votre mariage">
        <img src="/dream/couple-sunset.jpg" alt="" className="absolute inset-0 w-full h-full object-cover kenburns" style={{ objectPosition: '68% 40%' }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(8,4,4,.78), rgba(8,4,4,.32) 55%, rgba(8,4,4,.05)), linear-gradient(rgba(8,4,4,.4), transparent 28%, transparent 52%, rgba(8,4,4,.82))' }} />
        <div className="relative mx-auto w-full px-5 sm:px-10 md:pl-[4.5rem] flex flex-col" style={{ maxWidth: 1240, minHeight: 'min(100vh, 64rem)', paddingTop: '6.6rem', paddingBottom: '2.4rem' }}>
          <div className="flex-1 flex items-center justify-between gap-10">
            <div className="max-w-5xl min-w-0 space-y-6">
              <div className="text-[0.76rem] sm:text-[0.82rem] tracking-[.34em] uppercase opacity-90">{real ? 'Votre monde' : 'Démonstration · Camille & Gabriel'}</div>
              <h1 className="leading-[1] sm:leading-[.98]" style={{ fontSize: 'clamp(2.6rem, 6.2vw, 5.6rem)', fontWeight: 300, letterSpacing: '-.03em', textShadow: '0 4px 50px rgba(0,0,0,.45)' }}>{poster.names[0]} <span style={{ fontWeight: 200, opacity: 0.85 }}>&</span> {poster.names[1]}</h1>
              <div className="text-[1.1rem] sm:text-[1.5rem] leading-snug" style={{ textShadow: '0 2px 24px rgba(0,0,0,.5)' }}>{[poster.dateText, poster.placeText].filter(Boolean).join(' · ')}{days != null && <span className="lg:hidden opacity-85"> · J−{days}</span>}</div>
              <div className="flex flex-wrap gap-3 pt-2">
                <button className="rounded-full px-6 py-3.5 text-[1rem] font-semibold inline-flex items-center gap-2.5" style={{ background: '#fff', color: '#17151f' }} onClick={() => A().setTrailer(true)}><Play size={16} fill="currentColor" />Lancer la bande-annonce</button>
                <button className="rounded-full px-6 py-3.5 text-[1rem] font-medium" style={{ background: 'rgba(0,0,0,.45)', boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,.7)' }} onClick={() => document.getElementById('lma-chapters')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>Explorer les chapitres</button>
              </div>
              <div className="flex flex-wrap gap-2 pt-3 max-w-full">
                <button className="btn-solid !px-4 !py-2.5 text-sm shrink-0" onClick={() => { A().setPanel(null); A().setDraft(null); A().setUniverse('wedding'); useApp.setState({ focus: W.date, follow: false, zoomTarget: 3 }); }}>Poser un moment</button>
                <button className="btn-ghost !px-4 !py-2.5 text-sm shrink-0" onClick={() => A().setPanel('people')}>Invités & prestataires</button>
                <button className="btn-ghost !px-4 !py-2.5 text-sm shrink-0" onClick={() => A().setPanel('map')}>Lieux</button>
                <button className="btn-ghost !px-4 !py-2.5 text-sm shrink-0" onClick={() => go('minisite')}>Partager aux invités</button>
                {days != null && days <= 1 && <button className="btn-solid !px-4 !py-2.5 text-sm shrink-0" onClick={() => A().setHorsLoge(true)}>Jour J · Live</button>}
                <button className="btn-ghost !px-4 !py-2.5 text-sm shrink-0" onClick={() => A().openForever('memories')}>Mémoire & capsules</button>
              </div>
            </div>
            <JourJRing cd={cd} days={days} />
          </div>
          <Chapters chapters={chapters} demoImages={!real} />
        </div>
      </section>

      <Section light id="lma-after">
        <H2 k="Le compte à rebours">{!dream.dateKnown ? 'La date reste à choisir.' : cd.past ? <>Ensemble depuis <b style={{ fontWeight: 600 }}>{togetherText(together(W.date, now, st.tz))}</b>.</> : days === 0 ? 'C’est aujourd’hui.' : <>Plus que <b style={{ fontWeight: 600 }}>{days}</b> jour{(days as number) > 1 ? 's' : ''}.</>}</H2>
        {dream.dateKnown && <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 sm:gap-5 max-w-3xl">{([['Années', cd.years], ['Mois', cd.months], ['Jours', cd.days], ['Heures', cd.hours], ['Minutes', cd.minutes], ['Secondes', cd.seconds]] as const).map(([l, v]) => <div key={l}><div className="serif tabular-nums leading-none" style={{ fontSize: 'clamp(2.4rem, 7vw, 3.8rem)' }}>{pad2(v)}</div><div className="text-[0.78rem] tracking-[.2em] uppercase mt-1.5 opacity-60">{l}</div></div>)}</div>}
        <div className="flex flex-wrap gap-3 mt-9"><button className="btn-solid !px-6 !py-3.5 inline-flex items-center gap-2" onClick={() => A().setTrailer(true)}><Film size={17} />Voir la bande-annonce</button><button className="btn-ghost !px-6 !py-3.5 inline-flex items-center gap-2" onClick={() => A().setFilm(true)}><Play size={16} />Découvrir votre journée</button><button className="btn-ghost !px-6 !py-3.5" onClick={() => go('countdown')}>Compte à rebours</button></div>
      </Section>

      <section className="relative overflow-hidden" style={{ ...DARKV, height: 'min(76vh, 40rem)' }} aria-label="Votre paysage vivant">
        <LivingSky t={now} lat={loc.lat} lng={loc.lng} />
        <div className="absolute inset-0 flex flex-col justify-end" style={{ background: 'linear-gradient(transparent 35%, rgba(5,5,26,.62))' }}><div className="mx-auto w-full px-5 sm:px-10 pb-10 sm:pb-16" style={{ maxWidth: 1180 }}>
          <div className="text-[0.78rem] tracking-[.4em] uppercase opacity-80 mb-3">Votre paysage vivant</div>
          <h2 className="serif leading-[1.04]" style={{ fontSize: 'clamp(2.2rem, 6vw, 4.2rem)', fontWeight: 400 }}>Le ciel de {loc.name || 'votre lieu'}, en ce moment.</h2>
          <p className="mt-3 text-[1.05rem] max-w-xl opacity-90">Soleil et lune calculés pour l’heure réelle : une simulation du ciel, pas une prévision météo.{dream.dateKnown ? ` Le jour J : lever ${T(sunDay.sunrise)}, coucher ${T(sunDay.sunset)}.` : ''}</p>
          <div className="mt-6 flex gap-3 flex-wrap"><button className="btn-solid !px-6 !py-3" onClick={() => { useApp.setState({ skyJump: { ts: W.date, lat: loc.lat, lng: loc.lng, name: loc.name || 'Votre lieu' } }); A().setPanel('sky'); }}>Ouvrir Ciel & temps</button></div></div></div>
      </section>

      <Section light>
        <H2 k="Votre casting">{couple.length ? `${couple.map((p) => p.name.split(' ')[0]).join(' & ')}, et ceux qui les entourent.` : 'Ceux qui font ce jour.'}</H2>
        <div className="flex items-end gap-5 sm:gap-8 flex-wrap">{couple.map((p) => <div key={p.id} className="text-center"><Avatar p={p} size={128} ring="#17151f" /><div className="serif text-[1.3rem] mt-3">{p.name.split(' ')[0]}</div></div>)}
          {[...prov, ...others].slice(0, 10).map((p) => <div key={p.id} className="text-center w-[76px]"><Avatar p={p} size={72} /><div className="text-[0.82rem] mt-2 leading-tight truncate">{p.kind === 'provider' ? p.company || p.name : p.name.split(' ')[0]}</div></div>)}</div>
        <p className="mt-7 text-[1.05rem] max-w-xl" style={{ color: 'var(--dim)' }}>{people.length - couple.length > 0 ? `${people.length - couple.length} personnes dans le casting, dont ${prov.length} prestataire${prov.length > 1 ? 's' : ''}.` : 'Personne d’autre pour l’instant : chaque personne ajoutée rejoint automatiquement le casting.'}</p>
        <button className="btn-solid !px-6 !py-3.5 mt-6" onClick={() => A().setPanel('people')}>Ouvrir THE CASTING</button>
      </Section>

      <Section>
        <H2 k="Votre programme">{prog.length ? 'Votre journée, heure par heure.' : 'Votre journée est une page blanche.'}</H2>
        {prog.length ? <div className="space-y-1">{prog.slice(0, 9).map((m) => <div key={m.id} className="flex items-baseline gap-5 sm:gap-9 py-3.5" style={{ borderTop: '1px solid var(--faint)' }}><span className="serif tabular-nums" style={{ fontSize: 'clamp(2rem, 6vw, 3.4rem)', minWidth: '4.6ch' }}>{fmtTime(m.start, st.tz, st.hour12)}</span><span className="text-[1.2rem] sm:text-[1.5rem] leading-snug">{m.title}</span></div>)}{prog.length > 9 && <div className="pt-3 opacity-70">et {prog.length - 9} autres moments…</div>}</div>
          : <p className="text-[1.1rem] max-w-xl opacity-85">Posez vos premiers moments avec l’assistant ci-dessous, ou directement sur le cadran.</p>}
        <div className="flex flex-wrap gap-3 mt-9"><button className="btn-solid !px-6 !py-3.5" onClick={() => A().setPanel(null)}>Ouvrir le cadran</button><button className="btn-ghost !px-6 !py-3.5" onClick={() => A().setPanel('timeline')}>La journée</button><button className="btn-ghost !px-6 !py-3.5 inline-flex items-center gap-2" onClick={() => A().openWorld()}><Globe2 size={16} />THE WORLD</button></div>
      </Section>

      <Section light>
        <H2 k="Votre bande originale">{tracks.length || cues.length ? 'La musique de votre histoire.' : 'Le silence avant la musique.'}</H2>
        {tracks.length > 0 && <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">{tracks.slice(0, 8).map((t) => <div key={t.id} className="shrink-0 w-36"><Cover t={t} size={144} /><div className="text-[0.98rem] font-semibold mt-2 leading-tight truncate">{t.title}</div><div className="text-[0.84rem] opacity-60 truncate">{t.artist}</div></div>)}</div>}
        <p className="mt-6 text-[1.05rem] max-w-xl" style={{ color: 'var(--dim)' }}>{cues.length} intervention{cues.length > 1 ? 's' : ''} musicale{cues.length > 1 ? 's' : ''}, {tracks.length} morceau{tracks.length > 1 ? 'x' : ''}.</p>
        <button className="btn-solid !px-6 !py-3.5 mt-6 inline-flex items-center gap-2" onClick={() => A().setPanel('soundtrack')}><Music2 size={16} />Ouvrir SOUNDTRACK</button>
      </Section>

      <Section>
        <H2 k="Vos prochaines décisions">{decisions.length ? 'Ce qui vous attend, sans pression.' : 'Tout est en ordre pour le moment.'}</H2>
        <div className="space-y-1 max-w-3xl">{decisions.map((d) => <div key={d.id} className="flex items-center gap-4 py-4" style={{ borderTop: '1px solid var(--faint)' }}><span className="flex-1 text-[1.15rem] sm:text-[1.35rem] leading-snug">{d.text}</span><button className="btn-ghost shrink-0 !py-2" onClick={() => toDest(d.go)}>{d.cta}</button></div>)}</div>
      </Section>

      {(W.budget > 0 || lines.length > 0) && <Section light>
        <H2 k="Votre budget">{W.budget > 0 ? `${money(bt.total)} engagés sur ${money(W.budget)}.` : `${money(bt.total)} engagés.`}</H2>
        {W.budget > 0 && <div className="h-3 rounded-full overflow-hidden max-w-2xl flex" style={{ background: 'var(--glass-2)' }}><span style={{ width: `${Math.min(100, (bt.paid / W.budget) * 100)}%`, background: '#17151f' }} /><span style={{ width: `${Math.min(100, (bt.firm / W.budget) * 100)}%`, background: '#6b5fd6' }} /><span style={{ width: `${Math.min(100, (bt.est / W.budget) * 100)}%`, background: 'rgba(107,95,214,.35)' }} /></div>}
        <p className="mt-4 text-[0.95rem]" style={{ color: 'var(--dim)' }}>Visible par vous seul·e : le budget n’apparaît jamais dans le mini-site ni dans les aperçus partagés.</p>
        <button className="btn-solid !px-6 !py-3.5 mt-6" onClick={() => A().setPanel('budget')}>Ouvrir le budget</button>
      </Section>}

      <Section id="lma-companion"><Companion /></Section>

      <Section light>
        <H2 k="Partager">Votre univers, vos proches.</H2>
        <p className="text-[1.1rem] max-w-xl" style={{ color: 'var(--dim)' }}>{dream.mini.code && dream.mini.mode !== 'private' ? `Votre mini-site est en ligne (${dream.mini.mode === 'guest' ? 'sur invitation' : 'public'}).` : 'Créez un mini-site sécurisé : vous choisissez précisément ce qu’il montre.'}</p>
        <div className="flex flex-wrap gap-3 mt-7"><button className="btn-solid !px-6 !py-3.5 inline-flex items-center gap-2" onClick={() => go('minisite')}><Share2 size={16} />Mini-site</button><button className="btn-ghost !px-6 !py-3.5" onClick={() => go('poster')}>Personnaliser l’affiche</button></div>
        <div className="mt-16 pt-8 text-[0.9rem] space-y-3" style={{ borderTop: '1px solid var(--faint)', color: 'var(--dim)' }}>
          <p className="serif italic text-[1.5rem]" style={{ color: 'var(--fg)' }}>Ce n’est pas simplement un mariage que vous préparez. C’est votre histoire qui prend vie.</p>
          {real ? <button className="underline underline-offset-4" onClick={() => { if (confirm('Supprimer définitivement votre monde (moments, personnes, lieux, musiques, affiche) ?')) A().deleteWorld(); }}>Supprimer ce monde</button> : <button className="underline underline-offset-4" onClick={() => A().setDreamCreate(true)}>Créer mon propre mariage (remplace la démonstration)</button>}
        </div>
      </Section>
    </div>
  );
}

/* ================================================================ AFFICHE */
function PosterTab() {
  const A = useApp.getState; const { st, data, W, dream, poster, couple } = useDream(); const [kind, setKind] = useState<ExportKind>('portrait'); const [busy, setBusy] = useState(false); const [pb, ps] = useBox<HTMLDivElement>();
  if (!W || !dream || !poster) return null;
  const p = dream.poster; const set = (patch: Partial<DreamPoster>) => A().updateDream({ poster: { ...dream.poster, ...patch } }); const pool = photoPool(data, W, dream); const E = EXPORTS[kind];
  const urls = couple.map((x) => x.photo).filter((x): x is string => !!x);
  const exp = async (k: ExportKind) => { setBusy(true); try { const r = await exportPoster(poster, k, `affiche-${W.names.join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`); A().toast(r.ok ? `Affiche ${EXPORTS[k].label} téléchargée${r.dropped ? ` (${r.dropped} image(s) non incluse(s))` : ''}.` : 'Export impossible.', { essential: true }); } catch { A().toast('Export impossible sur ce navigateur.', { essential: true }); } finally { setBusy(false); } };
  const maxH = Math.min(typeof window !== 'undefined' ? window.innerHeight * 0.72 : 640, 760); const prevW = Math.min(ps.w || 600, maxH * (E.w / E.h), 760);
  return (
    <Section light className="min-h-screen">
      <H2 k="L’affiche de votre mariage">Une affiche à votre image.</H2>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] gap-10 lg:gap-14 items-start">
        <div className="space-y-5 lg:sticky lg:top-28">
          <div ref={pb} className="w-full flex justify-center"><div className="overflow-hidden rounded-xl" style={{ width: prevW, height: prevW * (E.h / E.w), boxShadow: '0 30px 80px -30px rgba(23,21,31,.55)' }}><PosterSVG d={poster} W={E.w} H={E.h} id="edit" className="w-full h-full" /></div></div>
          <div className="flex flex-wrap gap-2 justify-center">{(Object.keys(EXPORTS) as ExportKind[]).map((k) => <button key={k} className={`chip ${kind === k ? 'chip-on' : ''}`} onClick={() => setKind(k)} aria-pressed={kind === k}>{EXPORTS[k].label}</button>)}</div>
          <div className="flex flex-wrap gap-2 justify-center">{(Object.keys(EXPORTS) as ExportKind[]).map((k) => <button key={k} className="btn-solid inline-flex items-center gap-2" disabled={busy} onClick={() => void exp(k)}><Download size={15} />{EXPORTS[k].label}</button>)}</div>
          <p className="text-[0.84rem] text-center" style={{ color: 'var(--dim)' }}>Export PNG ({EXPORTS[kind].w}×{EXPORTS[kind].h} px). Polices système, images de vos moments et de votre univers uniquement.</p>
        </div>
        <div className="space-y-7">
          <div><div className="lbl">Direction artistique</div><div className="grid grid-cols-4 gap-2.5">{POSTER_STYLES.map((s) => <button key={s.id} onClick={() => set({ style: s.id, accent: undefined })} aria-pressed={p.style === s.id} aria-label={s.label} title={`${s.label} : ${s.desc}`} className="rounded-xl overflow-hidden text-left" style={{ boxShadow: p.style === s.id ? '0 0 0 3px #17151f' : 'inset 0 0 0 1px rgba(23,21,31,.2)' }}><div style={{ aspectRatio: '4 / 5' }}><PosterSVG d={{ ...poster, style: s.id, accent: undefined, brand: false }} W={160} H={200} id={`th${s.id}`} className="w-full h-full" /></div></button>)}</div><p className="text-[0.92rem] mt-2" style={{ color: 'var(--dim)' }}><b>{POSTER_STYLES.find((s) => s.id === p.style)?.label}</b> · {POSTER_STYLES.find((s) => s.id === p.style)?.desc}</p></div>
          <div className="space-y-3"><div className="lbl">Textes</div>
            <div className="grid grid-cols-2 gap-2"><input className="field" placeholder="Prénom" defaultValue={poster.names[0]} key={`n0${poster.names[0]}`} onBlur={(e) => e.target.value.trim() && set({ names: [e.target.value.trim(), poster.names[1]] })} aria-label="Premier prénom" /><input className="field" placeholder="Prénom" defaultValue={poster.names[1]} key={`n1${poster.names[1]}`} onBlur={(e) => e.target.value.trim() && set({ names: [poster.names[0], e.target.value.trim()] })} aria-label="Second prénom" /></div>
            <input className="field" placeholder="Phrase d’introduction" defaultValue={p.title ?? ''} key={`t${p.title}`} onBlur={(e) => set({ title: e.target.value })} aria-label="Phrase d’introduction" maxLength={50} />
            <input className="field" placeholder="Date affichée" defaultValue={poster.dateText} key={`d${poster.dateText}`} onBlur={(e) => set({ dateText: e.target.value })} aria-label="Date affichée" maxLength={60} />
            <input className="field" placeholder="Lieu affiché" defaultValue={p.placeText ?? ''} key={`l${p.placeText}`} onBlur={(e) => set({ placeText: e.target.value || undefined })} aria-label="Lieu affiché" maxLength={80} />
            <input className="field" placeholder="Signature (en haut de l’affiche)" defaultValue={p.tagline ?? ''} key={`g${p.tagline}`} onBlur={(e) => set({ tagline: e.target.value })} aria-label="Signature" maxLength={120} />
            <button className="chip" onClick={() => A().updateDream({ poster: { ...dream.poster, names: undefined, dateText: undefined, title: 'Le mariage de', tagline: 'Ce n’est pas simplement un mariage. C’est une histoire qui prend vie.' } })}>Réinitialiser les textes</button></div>
          <div className="space-y-3"><div className="lbl">Composition</div><div className="flex flex-wrap gap-1.5">{([['center', 'Centrée'], ['left', 'À gauche'], ['bottom', 'En bas']] as const).map(([k, l]) => <button key={k} className={`chip ${p.layout === k ? 'chip-on' : ''}`} onClick={() => set({ layout: k })} aria-pressed={p.layout === k}>{l}</button>)}<button className={`chip ${p.portraits ? 'chip-on' : ''}`} onClick={() => set({ portraits: !p.portraits })} aria-pressed={p.portraits} disabled={!urls.length} title={urls.length ? '' : 'Importez les portraits dans le casting'}>Portraits ronds{urls.length ? '' : ' (aucun)'}</button></div>
            <label className="flex items-center gap-3 text-[0.95rem]"><span className="w-28">Voile</span><input type="range" className="hl-range flex-1" min={0} max={0.7} step={0.02} value={p.shade} onChange={(e) => set({ shade: +e.target.value })} aria-label="Intensité du voile" /></label>
            <label className="flex items-center gap-3 text-[0.95rem]"><span className="w-28">Couleur d’accent</span><input type="color" value={poster.accent || '#ffffff'} onChange={(e) => set({ accent: e.target.value })} aria-label="Couleur d’accent" className="w-12 h-9 rounded-lg" />{p.accent && <button className="chip" onClick={() => set({ accent: undefined })}>Par défaut</button>}</label></div>
          <div className="space-y-3"><PhotoPicker value={p.photo} onChange={(u) => set({ photo: u })} pool={pool} label="Photographie de fond (vos vraies photos)" />
            {p.photo && <div className="space-y-2"><label className="flex items-center gap-3 text-[0.92rem]"><span className="w-28">Zoom</span><input type="range" className="hl-range flex-1" min={1} max={3} step={0.05} value={p.photoZoom ?? 1} onChange={(e) => set({ photoZoom: +e.target.value })} aria-label="Zoom de la photo" /></label><label className="flex items-center gap-3 text-[0.92rem]"><span className="w-28">Cadrage ↔</span><input type="range" className="hl-range flex-1" min={0} max={100} step={1} value={p.photoX ?? 50} onChange={(e) => set({ photoX: +e.target.value })} aria-label="Cadrage horizontal" /></label><label className="flex items-center gap-3 text-[0.92rem]"><span className="w-28">Cadrage ↕</span><input type="range" className="hl-range flex-1" min={0} max={100} step={1} value={p.photoY ?? 50} onChange={(e) => set({ photoY: +e.target.value })} aria-label="Cadrage vertical" /></label></div>}</div>
        </div>
      </div>
    </Section>
  );
}

/* ================================================================ COMPTE À REBOURS */
function MilestoneRow({ m, target, past, next }: { m: Milestone; target: number; past: boolean; next: boolean }) {
  const A = useApp.getState; const { st, data, W, dream } = useDream(); const [edit, setEdit] = useState(false);
  if (!W || !dream) return null; const when = milestoneDate(target, m.days, st.tz); const pool = photoPool(data, W, dream); const tr = W.music?.tracks.find((t) => t.id === m.music?.trackId);
  const upd = (patch: Partial<Milestone>) => A().updateDream({ milestones: dream.milestones.map((x) => (x.id === m.id ? { ...x, ...patch } : x)) });
  return (
    <div className="py-8 sm:py-10 grid grid-cols-1 md:grid-cols-[13rem_minmax(0,1fr)] gap-4 md:gap-10" style={{ borderTop: '1px solid var(--faint)', opacity: m.on ? 1 : 0.5 }}>
      <div><div className="serif leading-none tabular-nums" style={{ fontSize: 'clamp(2.6rem, 8vw, 4.2rem)' }}>{milestoneLabel(m.days)}</div><div className="text-[0.95rem] mt-2" style={{ color: 'var(--dim)' }}>{dream.dateKnown ? fmtShort(when, st.tz) + ' ' + new Date(when).getFullYear() : 'Date à définir'}</div><div className="mt-2 text-[0.78rem] font-semibold tracking-[.14em] uppercase" style={{ color: next ? '#6b5fd6' : 'var(--dim)' }}>{!m.on ? 'masquée' : !dream.dateKnown ? '' : past ? 'passée' : next ? 'prochaine étape' : 'à venir'}</div></div>
      <div className="space-y-4 min-w-0">
        {m.photo && <img src={m.photo} alt="" className="w-full rounded-2xl object-cover" style={{ aspectRatio: '16 / 9', maxHeight: 420 }} loading="lazy" />}
        {m.message ? <p className="serif text-[1.4rem] sm:text-[1.8rem] leading-snug whitespace-pre-wrap">{m.message}</p> : !m.photo && <p className="text-[1rem]" style={{ color: 'var(--dim)' }}>Une étape vide : ajoutez une photographie, une musique ou un message.</p>}
        {tr ? <div className="max-w-md"><div className="flex items-center gap-3 mb-2"><Cover t={tr} size={44} /><div className="font-semibold">{tr.title}</div></div><TrackListen t={tr} compact /></div> : m.music?.title && <div className="inline-flex items-center gap-2 text-[1rem]"><Music2 size={16} />{m.music.title}</div>}
        <div><button className="chip inline-flex items-center gap-1.5" onClick={() => setEdit(!edit)} aria-expanded={edit}><Pencil size={13} />{edit ? 'Fermer' : 'Personnaliser'}</button></div>
        {edit && <div className="space-y-4 rounded-2xl p-4 sm:p-5" style={{ background: 'var(--glass)' }}>
          <label className="flex items-center gap-3"><input type="checkbox" checked={m.on} onChange={(e) => upd({ on: e.target.checked })} />Afficher cette étape</label>
          <PhotoPicker value={m.photo} onChange={(u) => upd({ photo: u })} pool={pool} label="Photographie de l’étape" />
          <label className="block"><span className="lbl">Message (pour vous, ou pour le mini-site)</span><textarea className="field" rows={3} maxLength={400} defaultValue={m.message || ''} key={m.id + (m.message || '')} onBlur={(e) => e.target.value !== (m.message || '') && upd({ message: e.target.value || undefined })} /></label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2"><select className="field" value={m.music?.trackId || ''} onChange={(e) => { const t = W.music?.tracks.find((x) => x.id === e.target.value); upd({ music: t ? { title: t.title, trackId: t.id } : undefined }); }} aria-label="Musique de la bibliothèque"><option value="">Musique : aucune</option>{(W.music?.tracks || []).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select><input className="field" placeholder="ou un titre libre" defaultValue={m.music?.trackId ? '' : m.music?.title || ''} key={m.id + 'mt'} onBlur={(e) => e.target.value.trim() && upd({ music: { title: e.target.value.trim() } })} aria-label="Titre libre" /></div>
          {!DEFAULT_MILESTONES.some((d) => d.id === m.id) && <button className="btn-ghost" onClick={() => A().updateDream({ milestones: dream.milestones.filter((x) => x.id !== m.id) })}><Trash2 size={14} className="inline mr-1.5 -mt-0.5" />Supprimer cette étape</button>}
        </div>}
      </div>
    </div>
  );
}
function CountdownTab() {
  const A = useApp.getState; const { st, W, dream, loc } = useDream(); const { cd, now } = useCountdown(W, st.tz); const [full, setFull] = useState(false); const [dv, setDv] = useState(''); const [nd, setNd] = useState('');
  useEffect(() => { if (!full) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false); window.addEventListener('keydown', k); try { void document.documentElement.requestFullscreen?.().catch(() => undefined); } catch { /* ignore */ } return () => { window.removeEventListener('keydown', k); if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); }; }, [full]);
  if (!W || !dream || !cd) return null;
  const units = [['Années', cd.years], ['Mois', cd.months], ['Jours', cd.days], ['Heures', cd.hours], ['Minutes', cd.minutes], ['Secondes', cd.seconds]] as const;
  const list = [...dream.milestones].sort((a, b) => b.days - a.days); const nextId = list.find((m) => m.on && cd.totalDays <= m.days + 0 && !cd.past && milestoneDate(W.date, m.days, st.tz) > now)?.id;
  const setDate = () => { if (!dv) return; const [y, m, d] = dv.split('-').map(Number); const old = dayStart(W.date, st.tz); const ndate = new Date(0); void ndate; const ts = (() => { const z = new Date(Date.UTC(y, m - 1, d, 12)).getTime(); return z; })(); void ts; A().toast('Utilisez l’assistant du salon pour déplacer la date avec tous vos moments.', { essential: true }); void old; };
  return (
    <div>
      <section className="relative overflow-hidden" style={{ ...DARKV, minHeight: 'min(94vh, 58rem)' }}>
        <LivingSky t={now} lat={loc.lat} lng={loc.lng} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(rgba(5,5,26,.15), rgba(5,5,26,.55))' }} />
        <div className="relative mx-auto px-5 sm:px-10 pt-[8rem] pb-16 flex flex-col justify-end" style={{ maxWidth: 1180, minHeight: 'min(94vh, 58rem)' }}>
          <div className="text-[0.78rem] tracking-[.4em] uppercase opacity-85 mb-3">{dream.dateKnown ? (cd.past ? 'Depuis votre mariage' : 'Avant votre mariage') : 'Compte à rebours'}</div>
          {dream.dateKnown ? <div className="grid grid-cols-3 sm:grid-cols-6 gap-x-4 gap-y-6">{units.map(([l, v]) => <div key={l}><div className="serif tabular-nums leading-none" style={{ fontSize: 'clamp(3rem, 10vw, 6.4rem)', fontWeight: 300, textShadow: '0 4px 40px rgba(0,0,0,.35)' }}>{pad2(v)}</div><div className="text-[0.78rem] tracking-[.22em] uppercase mt-2 opacity-85">{l}</div></div>)}</div>
            : <div className="space-y-4 max-w-md"><h2 className="serif" style={{ fontSize: 'clamp(2.4rem, 7vw, 4rem)', fontWeight: 400 }}>Choisissez une date.</h2><p className="text-[1.05rem] opacity-90">Le compte à rebours, l’affiche et les étapes s’adaptent dès que vous la connaissez.</p><div className="flex gap-2"><input type="date" className="field" style={{ colorScheme: 'dark' }} value={nd} onChange={(e) => setNd(e.target.value)} aria-label="Date du mariage" /><button className="btn-solid" onClick={() => { if (!nd) return; const [y, m, d] = nd.split('-').map(Number); const old = dayStart(W.date, st.tz); const ts = Date.UTC(y, m - 1, d, 12); const delta = ts - Date.UTC(parts0(old, st.tz).y, parts0(old, st.tz).m - 1, parts0(old, st.tz).d, 12); A().commit('Date du mariage', (dd) => ({ ...dd, moments: Object.fromEntries(Object.entries(dd.moments).map(([k, mm]) => [k, mm.universe === 'wedding' && !mm.isDemo ? { ...mm, start: mm.start + delta, end: mm.end + delta } : mm])) })); A().setSettings({ wedding: { ...W, date: W.date + delta, dream: { ...dream, dateKnown: true, poster: { ...dream.poster, dateText: undefined } } } }); setNd(''); }}>Enregistrer</button></div></div>}
          <div className="flex flex-wrap gap-3 mt-10"><button className="btn-solid !px-6 !py-3.5 inline-flex items-center gap-2" onClick={() => setFull(true)}><Maximize2 size={16} />Paysage plein écran</button><button className="btn-ghost !px-6 !py-3.5" onClick={() => A().setTrailer(true)}>Bande-annonce</button></div>
          <p className="text-[0.82rem] opacity-80 mt-6 max-w-lg">Le paysage suit l’heure réelle de {loc.name || 'votre lieu'} (soleil et lune calculés). Aucune notification : ce compte à rebours ne vous dérange jamais.</p>
        </div>
      </section>
      <Section light>
        <H2 k="Les étapes">Six rendez-vous avec vous-mêmes.</H2>
        <div>{list.map((m) => <MilestoneRow key={m.id} m={m} target={W.date} past={!cd.past && milestoneDate(W.date, m.days, st.tz) <= now || cd.past} next={m.id === nextId} />)}</div>
        <div className="mt-8 flex flex-wrap items-center gap-3"><input className="field !w-40" inputMode="numeric" placeholder="Jours avant (ex. 200)" value={dv} onChange={(e) => setDv(e.target.value.replace(/\D/g, ''))} aria-label="Nombre de jours avant le mariage" /><button className="btn-ghost inline-flex items-center gap-2" onClick={() => { const n = parseInt(dv, 10); if (!(n >= 0 && n <= 5000) || dream.milestones.some((x) => x.days === n)) { A().toast(n >= 0 ? 'Cette étape existe déjà.' : 'Entrez un nombre de jours entre 0 et 5000.', { essential: true }); return; } A().updateDream({ milestones: [...dream.milestones, { id: `m_${uid().slice(0, 6)}`, days: n, label: milestoneLabel(n), on: true }] }); setDv(''); }}><Plus size={15} />Ajouter une étape</button></div>
        {void setDate}
      </Section>
      <AnimatePresence>{full && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[64] select-none" style={DARKV} role="dialog" aria-label="Compte à rebours en plein écran" onClick={() => setFull(false)}>
        <LivingSky t={now} lat={loc.lat} lng={loc.lng} />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 gap-6" style={{ background: 'linear-gradient(rgba(5,5,26,.1), rgba(5,5,26,.45))' }}>
          <div className="serif" style={{ fontSize: 'clamp(1.6rem, 4vw, 2.6rem)', fontStyle: 'italic' }}>{W.names[0]} & {W.names[1]}</div>
          {dream.dateKnown ? <div className="flex flex-wrap justify-center gap-x-7 gap-y-5">{units.filter(([l, v]) => (l !== 'Années' && l !== 'Mois') || v > 0).map(([l, v]) => <div key={l}><div className="serif tabular-nums leading-none" style={{ fontSize: 'clamp(3.6rem, 13vw, 10rem)', fontWeight: 200, textShadow: '0 6px 60px rgba(0,0,0,.4)' }}>{pad2(v)}</div><div className="text-[0.82rem] tracking-[.26em] uppercase mt-2 opacity-85">{l}</div></div>)}</div> : <div className="serif text-[2.4rem]">Date à définir</div>}
          <div className="text-[0.85rem] opacity-70">Touchez ou appuyez sur Échap pour revenir</div>
        </div>
        <button className="absolute right-4 top-4 btn-round" aria-label="Quitter le plein écran" onClick={(e) => { e.stopPropagation(); setFull(false); }}><X size={19} /></button>
      </motion.div>}</AnimatePresence>
    </div>
  );
}
import { parts as parts0 } from '../lib/tz';

/* ================================================================ PAGE */
export default function DreamPage() {
  const A = useApp.getState; const tab = useApp((s) => s.dreamTab); const { W } = useDream(); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollTo({ top: 0 }); }, [tab]);
  const setTab = (t: 'lobby' | 'poster' | 'countdown' | 'minisite') => A().setDreamTab(t);
  return (
    <motion.div ref={ref} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="page fixed inset-0 z-40 overflow-y-auto" style={{ ...DARKV, background: '#000000' }} role="dialog" aria-label="Votre salon LE MONDE AIME">
      {!W ? (
        <div className="relative min-h-full flex flex-col items-center justify-center text-center px-5 gap-6" style={hero}>
          <div className="absolute inset-0" style={{ background: 'linear-gradient(rgba(24,10,18,.55), rgba(24,10,18,.75))' }} />
          <div className="relative space-y-6"><div className="text-[0.78rem] tracking-[.5em] uppercase opacity-85">Le Monde Aime</div><h1 className="serif leading-[1.04]" style={{ fontSize: 'clamp(2.6rem, 9vw, 5rem)', fontWeight: 400 }}>Votre salon vous attend.</h1><p className="text-[1.1rem] max-w-md mx-auto opacity-90">Imaginez votre mariage en quatre informations : votre salon, votre affiche et votre bande-annonce se créent aussitôt.</p>
            <div className="flex flex-wrap gap-3 justify-center"><button className="rounded-full px-8 py-3.5 text-[1.05rem] font-semibold" style={{ background: '#fff', color: '#2a1520' }} onClick={() => A().setDreamCreate(true)}>Imaginez votre mariage</button><button className="btn-ghost !px-7 !py-3.5" onClick={() => { A().setUniverse('wedding'); A().openDream('lobby'); }}>Voir la démonstration</button></div></div>
        </div>
      ) : <>
        <div className="sticky top-[4.5rem] sm:top-[5.4rem] z-30 flex justify-center px-3 pointer-events-none"><div className="glass rounded-full p-1 flex gap-0.5 overflow-x-auto no-scrollbar pointer-events-auto max-w-full" role="tablist" aria-label="Votre univers" style={{ background: 'rgba(14,10,28,.55)' }}>
          {TABS.map(([id, l]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className="relative shrink-0 px-4 py-2 rounded-full text-[0.9rem] font-medium whitespace-nowrap" style={{ color: tab === id ? '#0d0a1a' : '#fff' }}>{tab === id && <motion.span layoutId="dream-tab" className="absolute inset-0 rounded-full" style={{ background: '#fff' }} transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}<span className="relative">{l}</span></button>)}
          <button onClick={() => A().setTrailer(true)} className="shrink-0 px-4 py-2 rounded-full text-[0.9rem] font-medium inline-flex items-center gap-1.5 whitespace-nowrap" style={{ color: '#fff' }}><Film size={14} />Bande-annonce</button></div></div>
        <div style={{ marginTop: '-3.1rem' }}>{tab === 'lobby' && <Lobby go={setTab} />}{tab === 'poster' && <div className="pt-12"><PosterTab /></div>}{tab === 'countdown' && <CountdownTab />}{tab === 'minisite' && <div className="pt-12"><DreamSite /></div>}</div>
      </>}
    </motion.div>
  );
}
export { Check, ChevronDown, Sparkles, fmtDay, fmtLong, dayStartPlus, fmtDur, chaptersOf, countdown, siteUrl, isReal, toPosterData };
