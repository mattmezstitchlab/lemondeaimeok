import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight, Cloud, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Compass, MapPin, Moon, Pause, Play, RotateCcw, Search, Settings2, Sun, Sunrise, Sunset, Wind } from 'lucide-react';
import { useApp } from '../lib/store';
import { dayTimes, mix, moon, phaseAt, PHASES, sceneOf, SCENES, skyColors, sunPos, weatherSky, type PhaseId, type Scene, type SceneId } from '../lib/astro';
import { defaultLoc, geocode, lastYear, sceneFromCode, weatherDay, wmo, ymd, type Place, type WxDay } from '../lib/weather';
import { dayLength, dayStart, dayStartPlus, dur, fmtDay, fmtTime, parts, zoned } from '../lib/tz';
import { fmtCal, holidayOf } from '../lib/calendars';
import { instancesIn } from '../lib/recurrence';
import { getLang, t } from '../lib/i18n';
import { useNow } from '../lib/hooks';

/* ---------- particules déterministes ---------- */
const rnd = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const STARS = Array.from({ length: 140 }, (_, i) => ({ x: rnd(i, 1) * 100, y: rnd(i, 2) * 70, s: 1 + rnd(i, 3) * 1.8, o: 0.4 + rnd(i, 4) * 0.6, d: rnd(i, 5) * 6 }));
const DROPS = Array.from({ length: 90 }, (_, i) => ({ x: rnd(i, 6) * 104 - 2, d: rnd(i, 7) * 1.2, s: 0.55 + rnd(i, 8) * 0.5, h: 40 + rnd(i, 9) * 50 }));
const FLAKES = Array.from({ length: 70 }, (_, i) => ({ x: rnd(i, 10) * 100, d: rnd(i, 11) * 8, s: 3 + rnd(i, 12) * 5, t: 7 + rnd(i, 13) * 8 }));

interface SceneProps { top: string; mid: string; bottom: string; night: number; sunX: number; sunY: number; sunOn: boolean; moonX: number; moonY: number; moonOn: boolean; moonAge: number; cloud: number; rain: number; snow: number; fog: number; storm: boolean; warm: number }
export const SkyScene = memo(function SkyScene(p: SceneProps) {
  const day = 1 - p.night;
    const hill = mix(p.bottom, '#04050c', 0.72);
  const age = p.moonAge; const lit = Math.cos(2 * Math.PI * age); /* 1 nouvelle … -1 pleine */
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden style={{ background: `linear-gradient(180deg, ${p.top} 0%, ${p.mid} 52%, ${p.bottom} 100%)`, transition: 'background 1.2s linear' }}>
      <div className="absolute inset-0" style={{ opacity: Math.max(0, p.night * (1 - p.cloud * 0.25)) }}>{STARS.map((s, i) => <i key={i} className="sky-star" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, opacity: s.o, animationDelay: `${s.d}s` }} />)}</div>
      {p.sunOn && <div className="absolute rounded-full" style={{ left: `${p.sunX}%`, top: `${p.sunY}%`, width: 'min(22vmin, 190px)', height: 'min(22vmin, 190px)', transform: 'translate(-50%,-50%)', opacity: 1 - p.cloud * 0.55, background: 'radial-gradient(circle, #fffbe8 0%, #ffe9a8 30%, rgba(255,214,120,.55) 48%, rgba(255,190,100,0) 72%)', filter: `blur(${p.cloud * 3}px)` }} />}
      {p.sunOn && p.warm > 0 && <div className="absolute left-0 right-0" style={{ top: '48%', height: '28%', opacity: p.warm * (1 - p.cloud * 0.5), background: 'radial-gradient(ellipse 60% 100% at ' + p.sunX + '% 100%, rgba(255,150,90,.75), rgba(255,110,120,.25) 50%, transparent 75%)' }} />}
      {p.moonOn && <div className="absolute" style={{ left: `${p.moonX}%`, top: `${p.moonY}%`, width: 'min(11vmin, 96px)', height: 'min(11vmin, 96px)', transform: 'translate(-50%,-50%)', opacity: (1 - p.cloud * 0.6) * Math.min(1, p.night * 2 + 0.25) }}>
        <svg viewBox="-50 -50 100 100" className="w-full h-full"><defs><radialGradient id="mglow"><stop offset=".6" stopColor="#e8ecff" stopOpacity=".35" /><stop offset="1" stopColor="#e8ecff" stopOpacity="0" /></radialGradient><clipPath id="mclip"><circle r="30" /></clipPath></defs>
          <circle r="48" fill="url(#mglow)" /><circle r="30" fill="#eef0ff" /><g clipPath="url(#mclip)"><ellipse cx={age < 0.5 ? -lit * 30 : lit * 30} rx={Math.abs(lit) * 30 + 0.01} ry="30" fill={Math.abs(lit) > 0.995 ? '#10132b' : lit > 0 ? '#10132b' : '#eef0ff'} opacity={0.96} /><rect x={age < 0.5 ? -30 : 0} y="-30" width="30" height="60" fill="#10132b" opacity={0.96} /></g>
          <circle r="30" fill="none" stroke="#fff" strokeOpacity=".12" /></svg></div>}
      {p.fog > 0.02 && <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 20%, ${mix(p.bottom, day > 0.5 ? '#e5eaf2' : '#5a6078', 0.7)} 85%)`, opacity: p.fog }} />}
      {p.rain > 0.02 && <div className="absolute inset-0">{DROPS.slice(0, Math.round(30 + p.rain * 60)).map((d, i) => <i key={i} className="sky-drop" style={{ left: `${d.x}%`, height: d.h * (0.6 + p.rain * 0.6), animationDuration: `${d.s * (1.3 - p.rain * 0.5)}s`, animationDelay: `${-d.d}s`, opacity: 0.35 + p.rain * 0.35 }} />)}</div>}
      {p.snow > 0.02 && <div className="absolute inset-0">{FLAKES.slice(0, Math.round(25 + p.snow * 45)).map((d, i) => <i key={i} className="sky-flake" style={{ left: `${d.x}%`, width: d.s, height: d.s, animationDuration: `${d.t}s`, animationDelay: `${-d.d}s` }} />)}</div>}
      {p.storm && <div className="absolute inset-0 sky-flash" />}
      <svg className="absolute bottom-0 left-0 w-full" style={{ height: '30%' }} viewBox="0 0 100 24" preserveAspectRatio="none"><path d="M0 24 V14 C10 8 18 10 28 13 S46 6 58 10 S78 4 100 11 V24Z" fill={mix(hill, p.bottom, 0.35)} opacity=".8" /><path d="M0 24 V18 C12 13 22 16 34 17 S56 11 70 15 S90 12 100 16 V24Z" fill={hill} /></svg>
    </div>
  );
});

const SC_ICON: Record<SceneId, typeof Sun> = { clear: Sun, partly: CloudSun, cloudy: Cloud, fog: CloudFog, rain: CloudRain, storm: CloudLightning, snow: CloudSnow };
const WIcon = ({ id, night, size = 22 }: { id: SceneId; night: boolean; size?: number }) => { const I = night && id === 'clear' ? Moon : night && id === 'partly' ? CloudMoon : SC_ICON[id]; return <I size={size} />; };
const SPEEDS = [10, 30, 120, 360];
const GL = { color: '#fff', textShadow: '0 2px 28px rgba(0,0,0,.5)' } as const;

export default function Sky() {
  const A = useApp.getState;
  const st = useApp((s) => s.settings), data = useApp((s) => s.data);
  const tz = st.tz; const lang = getLang();
  const W = st.universe === 'wedding' ? st.wedding : undefined;
  const sj = useRef(useApp.getState().skyJump).current;
  const [locOv, setLocOv] = useState<{ name: string; lat: number; lng: number } | null>(sj ? { name: sj.name, lat: sj.lat, lng: sj.lng } : null);
  useEffect(() => { if (sj) useApp.setState({ skyJump: null }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const weddingVenue = W?.venues.find(v => v.cat === 'estate') || W?.venues[0];
  const loc = locOv ?? (weddingVenue ? { name: weddingVenue.name, lat: weddingVenue.lat, lng: weddingVenue.lng } : st.location ?? defaultLoc(tz));
  const realNow = useNow(1000);
  const todayStart = dayStart(realNow, tz);
  const [dayTs, setDayTs] = useState(() => (sj ? dayStart(sj.ts, tz) : W && W.dream?.dateKnown !== false ? dayStart(W.date, tz) : todayStart));
  const [live, setLive] = useState((!W || W.dream?.dateKnown === false) && !sj);
  const [frac, setFrac] = useState(() => (sj ? (sj.ts - dayStart(sj.ts, tz)) / dayLength(dayStart(sj.ts, tz), tz) : 0.5));
  const [play, setPlay] = useState(0);
  const [wxMode, setWxMode] = useState<'auto' | 'manual'>('auto');
  const [man, setMan] = useState<SceneId>('clear'); const [k, setK] = useState(0.7);
  const len = dayLength(dayTs, tz);
  const isToday = dayTs === todayStart;
  const followLive = live && isToday;
  const ts = followLive ? realNow : dayTs + Math.min(0.9999, Math.max(0, frac)) * len;
  const f = (ts - dayTs) / len;
  const dateStr = useMemo(() => { const p = parts(dayTs, tz); return ymd(p.y, p.m, p.d); }, [dayTs, tz]);
  const todayStr = useMemo(() => { const p = parts(realNow, tz); return ymd(p.y, p.m, p.d); }, [Math.floor(realNow / 36e5), tz]); // eslint-disable-line react-hooks/exhaustive-deps

  /* lecture accélérée */
  useEffect(() => {
    if (!play || followLive) return;
    const id = setInterval(() => setFrac((x) => { const n = x + (play * 60000 * 0.1) / len; return n >= 1 ? 0 : n; }), 100);
    return () => clearInterval(id);
  }, [play, followLive, len]);

  /* météo réelle */
  const wxOn = st.integrations?.weather !== false;
  const [wx, setWx] = useState<WxDay | null>(null); const [wxState, setWxState] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const [ly, setLy] = useState<WxDay | null>(null); const [lyBusy, setLyBusy] = useState(false);
  useEffect(() => {
    setLy(null);
    if (!wxOn) { setWx(null); setWxState('idle'); return; }
    let off = false; setWxState('loading');
    weatherDay(loc.lat, loc.lng, dateStr, tz, todayStr).then((r) => { if (!off) { setWx(r); setWxState('ok'); } }).catch(() => { if (!off) { setWx(null); setWxState('error'); } });
    return () => { off = true; };
  }, [loc.lat, loc.lng, dateStr, tz, todayStr, wxOn]);

  /* astronomie */
  const times = useMemo(() => dayTimes(dayTs, len, loc.lat, loc.lng), [dayTs, len, loc.lat, loc.lng]);
  const sun = sunPos(ts, loc.lat, loc.lng);
  const phase = phaseAt(sun.elev, ts, times.noon);
  const mo = moon(ts);
  const hasData = !!wx && wx.hours.length > 0;
  const hourAt = (t0: number) => { if (!wx) return null; let b = null as (typeof wx.hours)[number] | null; for (const h of wx.hours) if (h.t <= t0 + 1) b = h; return b ?? wx.hours[0] ?? null; };
  const sceneAt = (t0: number): { sc: Scene; real: boolean } => {
    const h = wxMode === 'auto' ? hourAt(t0) : null;
    if (h) { const r = sceneFromCode(h.code, h.cloud); return { sc: sceneOf(r.id, r.k), real: true }; }
    return { sc: sceneOf(man, k), real: false };
  };
  const cur = sceneAt(ts); const scene = cur.sc; const hourNow = wxMode === 'auto' ? hourAt(ts) : null;
  const sky = weatherSky(skyColors(sun.elev), scene);

  /* positions soleil / lune */
  const hor = 52; const posX = (az: number) => 50 + Math.max(0, Math.min(1, (az - 70) / 220)) * 44; const posY = (el: number) => hor - (Math.max(-8, el) / 68) * (hor - 7);
  const mEl = -sun.elev * 0.9 + 6, mAz = (sun.az + 180) % 360;
  const gold = Math.max(0, 1 - Math.abs(sun.elev - 1.5) / 9);

  /* timeline */
  const N = 96;
  const grad = useMemo(() => {
    const stops: string[] = [];
    for (let i = 0; i <= N; i++) { const t0 = dayTs + (i / N) * len; const e = sunPos(t0, loc.lat, loc.lng).elev; const h = wxMode === 'auto' && wx ? ((): ReturnType<typeof hourAt> => { let b = null as (typeof wx.hours)[number] | null; for (const x of wx.hours) if (x.t <= t0 + 1) b = x; return b ?? wx.hours[0] ?? null; })() : null; const sc = h ? ((r) => sceneOf(r.id, r.k))(sceneFromCode(h.code, h.cloud)) : sceneOf(man, k); const c = weatherSky(skyColors(e), sc); stops.push(`${mix(c.top, c.bottom, 0.45)} ${((i / N) * 100).toFixed(2)}%`); }
    return `linear-gradient(90deg, ${stops.join(',')})`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayTs, len, loc.lat, loc.lng, wxMode, wx, man, k]);
  const segs = useMemo(() => {
    const out: { id: PhaseId; a: number; b: number }[] = []; const step = 5 * 60000; let cur0: PhaseId | null = null; let a = 0;
    for (let t0 = dayTs; t0 < dayTs + len; t0 += step) { const id = phaseAt(sunPos(t0, loc.lat, loc.lng).elev, t0, times.noon); if (id !== cur0) { if (cur0) out.push({ id: cur0, a, b: t0 }); cur0 = id; a = t0; } }
    if (cur0) out.push({ id: cur0, a, b: dayTs + len }); return out;
  }, [dayTs, len, loc.lat, loc.lng, times.noon]);
  const barRef = useRef<HTMLDivElement>(null);
  const setFromX = (x: number) => { const r = barRef.current?.getBoundingClientRect(); if (!r) return; setLive(false); setPlay(0); setFrac(Math.max(0, Math.min(0.9999, (x - r.left) / r.width))); };
  const drag = useRef(false);
  const mine = useMemo(() => Object.values(data.moments).filter((m) => m.owner === 'me' && (m.universe || 'life') === (st.universe || 'life') && m.ring !== 'finance' && m.ring !== 'memories' && (!W || m.ring === 'moments' || m.ring === 'travel')), [data.moments, st.universe, W]);
  const evs = useMemo(() => { const l = instancesIn(mine, dayTs, dayTs + len, tz).sort((a, b) => a.start - b.start); const ends: number[] = []; return l.map((i) => { let ln = ends.findIndex((e) => e <= i.start); if (ln < 0) { ln = ends.length; ends.push(0); } ends[ln] = i.end; return { i, ln }; }); }, [mine, dayTs, len, tz]);
  const evLanes = Math.max(1, ...evs.map((e) => e.ln + 1));

  const phaseName = (id: PhaseId) => t(PHASES.find((x) => x.id === id)?.fr || '');
  const hol = holidayOf(dayTs + 12 * 36e5, tz, st.holidays || undefined);
  const sec = st.calSecondary ? fmtCal(dayTs + 12 * 36e5, tz, st.calSecondary) : '';
  const temps = hasData ? wx!.hours.map((h) => h.temp) : []; const tMin = temps.length ? Math.round(Math.min(...temps)) : null, tMax = temps.length ? Math.round(Math.max(...temps)) : null;
  const night = sun.elev < -4;
  const goDate = (n: number) => { setDayTs(dayStartPlus(dayTs, n, tz)); setLive(false); };
  const pickDate = (v: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); if (!m) return; setDayTs(dayStart(zoned(+m[1], +m[2], +m[3], 12, 0, 0, tz), tz)); setLive(false); };
  const jump = (t0: number) => { setLive(false); setPlay(0); setFrac((t0 - dayTs) / len); };
  const fmtT = (t0: number | null) => (t0 == null ? '—' : fmtTime(t0, tz, st.hour12));
  const dayLen = times.sunrise && times.sunset ? times.sunset - times.sunrise : null;

  /* lieu */
  const [q, setQ] = useState(''); const [res, setRes] = useState<Place[] | null>(null); const [busy, setBusy] = useState(false);
  const search = async () => { if (q.trim().length < 2) return; setBusy(true); try { setRes(await geocode(q.trim(), lang)); } catch { A().toast(t('Recherche indisponible pour le moment.'), { essential: true }); } finally { setBusy(false); } };
  const pick = (p: Place) => { setLocOv(null); A().setSettings({ location: { name: p.name, lat: +p.lat.toFixed(3), lng: +p.lng.toFixed(3) } }); setRes(null); setQ(''); if (p.tz !== tz) A().toast(t('Fuseau de ce lieu : {tz}', { tz: p.tz }), { action: { label: t('L’adopter'), run: () => A().setSettings({ tz: p.tz }) } }); };
  const geo = () => { setLocOv(null); if (!navigator.geolocation) { A().toast(t('Géolocalisation non disponible sur cet appareil.'), { essential: true }); return; } navigator.geolocation.getCurrentPosition((p) => A().setSettings({ location: { name: t('Ma position'), lat: +p.coords.latitude.toFixed(2), lng: +p.coords.longitude.toFixed(2) } }), () => A().toast(t('Position refusée ou indisponible.'), { essential: true }), { timeout: 8000 }); };
  const venue = weddingVenue;

  const loadLy = async () => { setLyBusy(true); try { setLy(await lastYear(loc.lat, loc.lng, dateStr, tz, todayStr)); } catch { A().toast(t('Archives indisponibles pour le moment.'), { essential: true }); } finally { setLyBusy(false); } };
  const lyStats = useMemo(() => { if (!ly || !ly.hours.length) return null; const tt = ly.hours.map((h) => h.temp); const noon = ly.hours.find((h) => parts(h.t, tz).h === 14) || ly.hours[Math.floor(ly.hours.length / 2)]; const rain = ly.hours.some((h) => h.pop > 50); return { min: Math.round(Math.min(...tt)), max: Math.round(Math.max(...tt)), code: noon.code, cloud: noon.cloud, rain }; }, [ly, tz]);

  const srcBadge = cur.real ? (wx?.source === 'archive' ? t('Observations passées · réel') : t('Prévision · réel')) : t('Simulé');
  const sceneLabel = hourNow ? t(wmo(hourNow.code)) : t(SCENES.find((s) => s.id === scene.id)?.fr || '');

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} className="page sky-clean fixed inset-0 z-40 overflow-y-auto" role="dialog" aria-label={t('Ciel & temps')}>
      <div className="fixed inset-0 -z-0"><SkyScene top={sky.top} mid={sky.mid} bottom={sky.bottom} night={sky.night} sunX={posX(sun.az)} sunY={posY(sun.elev)} sunOn={sun.elev > -7} moonX={posX(mAz)} moonY={posY(mEl)} moonOn={mEl > -6} moonAge={mo.age} cloud={scene.cloud} rain={scene.rain} snow={scene.snow} fog={scene.fog} storm={scene.storm} warm={gold} /></div>
      <div className="relative mx-auto px-4 sm:px-8 pt-[5.4rem] sm:pt-[6.4rem] pb-28" style={{ maxWidth: 1180 }}>
        <button onClick={() => A().setPanel(null)} className="inline-flex items-center gap-2 text-[0.95rem] mb-5 opacity-80 hover:opacity-100" style={GL}><ArrowLeft size={18} />{t('Retour au cadran')}</button>

        {/* en-tête */}
        <div className="mb-6" style={{ ...GL, minHeight: '30vh' }}>
          <div className="kicker" style={{ color: '#fff', opacity: 0.85 }}>{W ? 'Programme & ciel' : t('Ciel & temps')} · {loc.name}</div>
          <h1 className="serif leading-[1.02] mt-1" style={{ fontSize: 'clamp(2.6rem, 8.5vw, 6.2rem)', fontWeight: 700, letterSpacing: '-.04em' }}>{W ? 'Votre journée' : phaseName(phase)}</h1>
          <div className="flex items-baseline gap-4 flex-wrap mt-1">
            <span className="tabular-nums" style={{ fontSize: 'clamp(1.8rem, 5vw, 3.2rem)', fontWeight: 500, letterSpacing: '-.03em', fontFamily: 'var(--font-serif)' }}>{fmtT(ts)}</span>
            <span className="inline-flex items-center gap-2 text-[1.1rem]"><WIcon id={scene.id} night={night} />{sceneLabel}{hourNow && <span className="tabular-nums">· {Math.round(hourNow.temp)}°C</span>}</span>
            <span className="badge" style={{ color: '#fff', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.4)' }}>{srcBadge}</span>
          </div>
          <div className="text-[1rem] first-letter:uppercase mt-2 opacity-90">{fmtDay(dayTs + 12 * 36e5, tz)}{sec && <span> · {sec}</span>}{hol && <span className="font-semibold"> · {hol}</span>}</div>
        </div>

        {W && <div className="glass-strong rounded-3xl p-4 sm:p-6 mb-4 space-y-3" style={GL}>
          <div className="flex flex-wrap gap-2 items-center"><h2 className="serif text-2xl flex-1">Programme de la journée</h2><button className="btn-solid" onClick={() => { A().setPanel(null); A().openDraft(ts, ts + 30 * 60000); }}>Ajouter un moment</button><button className="btn-ghost" onClick={() => { A().setPanel(null); A().setHorsLoge(true); }}>Coordination Jour J</button></div>
          {W.dream?.dateKnown === false && <p className="text-sm">La date du mariage reste à définir. Vous consultez une journée de travail.</p>}
          {evs.length === 0 ? <p>Aucun moment enregistré pour cette journée.</p> : evs.map(({i}) => <button key={i.key} className="w-full text-left flex gap-4 items-baseline border-t border-white/20 py-3" onClick={() => A().reveal(i.id, i.recurring ? i.start : undefined)}><span className="tabular-nums text-lg shrink-0">{fmtT(i.start)} – {fmtT(i.end)}</span><span className="font-medium text-lg">{i.m.title}</span></button>)}
        </div>}
        {/* repères */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
          {([[Sunrise, t('Lever'), fmtT(times.sunrise)], [Sunset, t('Coucher'), fmtT(times.sunset)], [Sun, t('Durée du jour'), dayLen ? dur(dayLen) : times.polar === 'day' ? t('Soleil de minuit') : t('Nuit polaire')], [Compass, t('Soleil'), `${Math.round(sun.elev)}° · ${Math.round(sun.az)}°`], [Moon, t(mo.name), `${Math.round(mo.illum * 100)} %`]] as const).map(([I, l, v], i) => (
            <div key={i} className={`glass rounded-3xl px-4 py-3.5 ${i === 4 ? 'col-span-2 md:col-span-1' : ''}`}><div className="flex items-center gap-2 text-[0.82rem] font-medium opacity-80"><I size={16} />{l}</div><div className="serif text-[1.45rem] leading-tight mt-1 tabular-nums">{v}</div></div>))}
        </div>

        {/* timeline */}
        <div className="glass-strong rounded-[2rem] p-4 sm:p-6 mb-4">
          <div className="flex items-center gap-3 flex-wrap mb-3">
            <h2 className="serif text-[1.3rem] flex-1">{t('Timeline du jour')}</h2>
            {hasData && wxMode === 'auto' && tMin != null && <span className="text-[0.95rem] tabular-nums" style={{ color: 'var(--dim)' }}>{tMin}° → {tMax}°</span>}
            {wxState === 'loading' && <span className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>{t('Chargement de la météo…')}</span>}
          </div>
          {hasData && wxMode === 'auto' && <div className="relative h-14 mb-1">{[0, 3, 6, 9, 12, 15, 18, 21].map((h) => { const t0 = dayTs + (h / 24) * len; const hr = hourAt(t0); if (!hr) return null; const r = sceneFromCode(hr.code, hr.cloud); const n = sunPos(t0, loc.lat, loc.lng).elev < -4;
            return <div key={h} className="absolute flex flex-col items-center -translate-x-1/2 text-center" style={{ left: `${(h / 24) * 100}%` }}><WIcon id={r.id} night={n} size={20} /><span className="text-[0.82rem] tabular-nums font-medium">{Math.round(hr.temp)}°</span>{hr.pop >= 30 && <span className="text-[0.7rem]" style={{ color: '#93c5fd' }}>{hr.pop}%</span>}</div>; })}</div>}
          <div ref={barRef} className="relative h-[84px] rounded-2xl overflow-hidden touch-none select-none cursor-ew-resize outline-none focus-visible:ring-2" style={{ background: grad, boxShadow: 'inset 0 0 0 1px var(--glass-b)' }} role="slider" tabIndex={0} aria-label={t('Heure de la journée')} aria-valuemin={0} aria-valuemax={1439} aria-valuenow={Math.round(f * len / 60000)} aria-valuetext={fmtT(ts)}
            onPointerDown={(e) => { drag.current = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); setFromX(e.clientX); }} onPointerMove={(e) => drag.current && setFromX(e.clientX)} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}
            onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 10 : e.key === 'ArrowLeft' ? -10 : e.key === 'PageUp' ? 60 : e.key === 'PageDown' ? -60 : 0; if (d) { e.preventDefault(); setLive(false); setPlay(0); setFrac(Math.max(0, Math.min(0.9999, f + (d * 60000) / len))); } else if (e.key === 'Home') setFrac(0); else if (e.key === 'End') setFrac(0.9999); }}>
            {([['sunrise', times.sunrise, Sunrise], ['sunset', times.sunset, Sunset]] as const).map(([id, t0, I]) => t0 ? <div key={id} className="absolute top-0 bottom-0 flex flex-col items-center justify-between py-1.5 pointer-events-none" style={{ left: `${((t0 - dayTs) / len) * 100}%`, transform: 'translateX(-50%)' }}><span className="w-px flex-1" style={{ background: 'rgba(255,255,255,.55)' }} /><I size={16} style={{ color: '#fff' }} /></div> : null)}
            {times.noon && <div className="absolute top-0 h-2.5 w-px pointer-events-none" style={{ left: `${((times.noon - dayTs) / len) * 100}%`, background: 'rgba(255,255,255,.8)' }} />}
            {isToday && <div className="absolute top-0 bottom-0 w-px pointer-events-none" style={{ left: `${((realNow - dayTs) / len) * 100}%`, background: 'rgba(255,255,255,.45)', borderLeft: '1px dashed rgba(255,255,255,.6)' }} title={t('Maintenant')} />}
            <div className="absolute top-0 bottom-0 pointer-events-none" style={{ left: `${f * 100}%` }}><span className="absolute top-0 bottom-0 w-[3px] -translate-x-1/2 rounded-full" style={{ background: '#fff', boxShadow: '0 0 14px rgba(255,255,255,.9)' }} /><span className="absolute top-1/2 w-7 h-7 -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center" style={{ background: '#fff', color: '#111', boxShadow: '0 4px 14px rgba(0,0,0,.4)' }}>{night ? <Moon size={15} /> : <Sun size={15} />}</span></div>
          </div>
          <div className="relative h-6 mt-1.5">{[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => <span key={h} className="absolute -translate-x-1/2 text-[0.82rem] tabular-nums" style={{ left: `${(h / 24) * 100}%`, color: 'var(--dim)' }}>{String(h % 24).padStart(2, '0')}</span>)}</div>
          {evs.length > 0 && <div className="relative mt-1" style={{ height: evLanes * 28 + 4 }} aria-label={t('Moments de la journée')}>{evs.map(({ i, ln }) => { const l = ((i.start - dayTs) / len) * 100, w = Math.max(0.8, ((i.end - i.start) / len) * 100);
            return <button key={i.key} onClick={() => A().reveal(i.id, i.recurring ? i.start : undefined)} className="absolute h-6 rounded-full text-[0.74rem] font-medium px-2 truncate text-left" title={`${i.m.title} · ${fmtTime(i.start, tz)}–${fmtTime(i.end, tz)}`} style={{ left: `${Math.min(l, 99)}%`, width: `${Math.min(w, 100 - l)}%`, top: ln * 28, background: i.m.color || '#a5b4fc', color: '#111', opacity: i.end < ts ? 0.55 : 1 }}>{w > 6 ? i.m.title : ''}</button>; })}</div>}
          <div className="flex flex-wrap gap-2 mt-4">{segs.map((s, i) => { const on = ts >= s.a && ts < s.b; const c = PHASES.find((x) => x.id === s.id)?.color || '#888';
            return <button key={i} onClick={() => jump(s.a + 60000)} aria-pressed={on} className="chip inline-flex items-center gap-2" style={on ? { boxShadow: 'inset 0 0 0 2px var(--fg)' } : undefined}><span className="w-3 h-3 rounded-full" style={{ background: c }} />{phaseName(s.id)}<span className="tabular-nums opacity-70">{fmtTime(s.a, tz)}</span></button>; })}</div>
        </div>

        {/* contrôles avancés, repliés par défaut */}
        <details className="glass-strong rounded-[2rem] p-4 sm:p-5">
          <summary className="cursor-pointer font-semibold text-base">Réglages avancés du ciel et du temps</summary>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
          <div className="glass-strong rounded-[2rem] p-5 space-y-4">
            <div className="flex rounded-full p-1" style={{ background: 'var(--glass-2)' }} role="tablist" aria-label={t('Mode du temps')}>
              {([[true, t('Temps réel')], [false, t('Je contrôle le temps')]] as const).map(([v, l]) => <button key={String(v)} role="tab" aria-selected={live === v} onClick={() => { setLive(v); if (v) { setDayTs(todayStart); setPlay(0); } else if (isToday) setFrac((realNow - dayTs) / len); }} className="flex-1 py-2 rounded-full text-[0.95rem] font-medium" style={{ background: live === v ? 'var(--fg)' : 'transparent', color: live === v ? 'var(--ink)' : 'var(--dim)' }}>{l}</button>)}
            </div>
            <div className="flex items-center gap-2">
              <button className="btn-round" onClick={() => goDate(-1)} aria-label={t('Jour précédent')}><ChevronLeft size={19} /></button>
              <input type="date" className="field text-center" style={{ colorScheme: 'dark' }} value={dateStr} onChange={(e) => pickDate(e.target.value)} aria-label={t('Date')} />
              <button className="btn-round" onClick={() => goDate(1)} aria-label={t('Jour suivant')}><ChevronRight size={19} /></button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="chip" onClick={() => { setDayTs(todayStart); setLive(true); setPlay(0); }}>{t('Aujourd’hui')}</button><button className="chip" onClick={() => { setDayTs(dayStartPlus(todayStart, 1, tz)); setLive(false); }}>{t('Demain')}</button>
              {W && W.dream?.dateKnown !== false && <button className="chip" onClick={() => { setDayTs(dayStart(W.date, tz)); setLive(false); setFrac(0.6); if (venue) setLocOv({ name: venue.name, lat: venue.lat, lng: venue.lng }); }}>{t('Jour J · mariage')}</button>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button className="btn-round" style={{ background: 'var(--fg)', color: 'var(--ink)' }} disabled={followLive} onClick={() => setPlay(play ? 0 : 30)} aria-label={play ? t('Pause') : t('Lecture')}>{play ? <Pause size={19} /> : <Play size={19} />}</button>
              <div className="flex gap-1">{SPEEDS.map((v) => <button key={v} disabled={followLive} className={`chip !px-3 ${play === v ? 'chip-on' : ''}`} onClick={() => setPlay(v)} aria-pressed={play === v} title={t('{n} min de temps par seconde', { n: v })}>×{v}</button>)}</div>
              <input type="time" className="field !w-auto ml-auto" style={{ colorScheme: 'dark' }} value={`${String(parts(ts, tz).h).padStart(2, '0')}:${String(parts(ts, tz).mi).padStart(2, '0')}`} disabled={followLive} onChange={(e) => { const m = /^(\d{2}):(\d{2})$/.exec(e.target.value); if (m) { setLive(false); setPlay(0); setFrac((+m[1] * 60 + +m[2]) * 60000 / len); } }} aria-label={t('Heure')} />
              <button className="btn-ghost" onClick={() => { setDayTs(todayStart); setLive(true); setPlay(0); }}><RotateCcw size={15} className="inline mr-1.5 -mt-0.5" />{t('Maintenant')}</button>
            </div>
            {followLive && <p className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>{t('Le ciel suit l’heure réelle. Passez en « Je contrôle le temps » pour le faire défiler.')}</p>}
          </div>

          <div className="glass-strong rounded-[2rem] p-5 space-y-4">
            <div className="flex rounded-full p-1" style={{ background: 'var(--glass-2)' }} role="tablist" aria-label={t('Source du climat')}>
              {([['auto', t('Automatique')], ['manual', t('Je choisis')]] as const).map(([v, l]) => <button key={v} role="tab" aria-selected={wxMode === v} onClick={() => setWxMode(v)} className="flex-1 py-2 rounded-full text-[0.95rem] font-medium" style={{ background: wxMode === v ? 'var(--fg)' : 'transparent', color: wxMode === v ? 'var(--ink)' : 'var(--dim)' }}>{l}</button>)}
            </div>
            {wxMode === 'auto' && (
              <div className="text-[0.95rem] space-y-1" style={{ color: 'var(--dim)' }}>
                {!wxOn ? <p>{t('La météo réelle est désactivée dans les réglages.')} <button className="underline underline-offset-4" onClick={() => A().openSettings('integrations')}>{t('Réglages')}</button></p>
                  : wxState === 'error' ? <p style={{ color: '#fcd34d' }}>{t('Météo indisponible (réseau). Le ciel est simulé.')}</p>
                    : hasData ? <p>{t(wx!.note)} · {loc.name}</p>
                      : wxState === 'loading' ? <p>{t('Chargement de la météo…')}</p>
                        : <p>{t(wx?.note || 'Aucune donnée.')} {t('Le ciel est simulé : choisissez-le ou consultez le même jour l’an dernier.')}</p>}
                {wxOn && wx && !hasData && wxState === 'ok' && (
                  <div className="pt-1 space-y-2"><button className="btn-ghost" onClick={() => void loadLy()} disabled={lyBusy}>{lyBusy ? t('Chargement…') : t('Voir le même jour l’an dernier')}</button>
                    {lyStats && ly && <div className="card !p-3.5 space-y-1" style={{ color: 'var(--fg)' }}><div className="text-[0.82rem] uppercase tracking-[.06em]" style={{ color: 'var(--dim)' }}>{t(ly.note)}</div><div className="flex items-center gap-2"><WIcon id={sceneFromCode(lyStats.code, lyStats.cloud).id} night={false} />{t(wmo(lyStats.code))} · {lyStats.min}° → {lyStats.max}°{lyStats.rain ? ` · ${t('pluie dans la journée')}` : ''}</div>
                      <button className="chip mt-1" onClick={() => { setMan(sceneFromCode(lyStats.code, lyStats.cloud).id); setK(0.7); setWxMode('manual'); }}>{t('Utiliser ce ciel pour simuler')}</button></div>}
                  </div>)}
              </div>
            )}
            <div>
              <div className="lbl">{wxMode === 'manual' || !hasData ? t('Climat simulé') : t('Climat (réel · lecture seule)')}</div>
              <div className="grid grid-cols-4 gap-2">{SCENES.map((s) => { const on = scene.id === s.id; const dis = wxMode === 'auto' && hasData;
                return <button key={s.id} disabled={dis} onClick={() => { setMan(s.id); setWxMode('manual'); }} aria-pressed={on} className="rounded-2xl py-2.5 flex flex-col items-center gap-1 text-[0.8rem] font-medium" style={{ background: on ? 'var(--accent)' : 'var(--glass-2)', color: on ? '#fff' : 'var(--fg)', opacity: dis ? 0.5 : 1 }}><WIcon id={s.id} night={night} size={24} />{t(s.fr)}</button>; })}</div>
              {(wxMode === 'manual' || !hasData) && <label className="block mt-3"><span className="lbl">{t('Intensité')}</span><input type="range" className="hl-range" min={0.15} max={1} step={0.05} value={k} onChange={(e) => { setK(+e.target.value); setWxMode('manual'); }} aria-label={t('Intensité')} /></label>}
            </div>
            {hourNow && wxMode === 'auto' && <div className="grid grid-cols-3 gap-2 text-center"><div className="card !p-3"><div className="serif text-[1.4rem] leading-none tabular-nums">{Math.round(hourNow.temp)}°</div><div className="text-[0.78rem] mt-1" style={{ color: 'var(--dim)' }}>{t('Température')}</div></div><div className="card !p-3"><div className="serif text-[1.4rem] leading-none tabular-nums inline-flex items-center gap-1"><Wind size={15} />{Math.round(hourNow.wind)}</div><div className="text-[0.78rem] mt-1" style={{ color: 'var(--dim)' }}>km/h</div></div><div className="card !p-3"><div className="serif text-[1.4rem] leading-none tabular-nums">{hourNow.pop}%</div><div className="text-[0.78rem] mt-1" style={{ color: 'var(--dim)' }}>{wx?.source === 'archive' ? t('Précipitations') : t('Risque de pluie')}</div></div></div>}
          </div>

          <div className="glass-strong rounded-[2rem] p-5 space-y-3">
            <div className="flex items-center gap-2"><MapPin size={18} style={{ color: 'var(--glow)' }} /><div className="flex-1 min-w-0"><div className="lbl !mb-0">{t('Lieu')}</div><div className="text-[1.1rem] font-semibold truncate">{loc.name}</div></div><span className="text-[0.82rem] tabular-nums" style={{ color: 'var(--dim)' }}>{loc.lat.toFixed(2)}°, {loc.lng.toFixed(2)}°</span></div>
            {!st.location && defaultLoc(tz).approx && <p className="text-[0.9rem]" style={{ color: '#fcd34d' }}>{t('Position approximative d’après votre fuseau : choisissez une ville.')}</p>}
            <div className="flex gap-2"><input className="field" placeholder={t('Rechercher une ville…')} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void search()} aria-label={t('Rechercher une ville…')} /><button className="btn-solid !px-4" onClick={() => void search()} disabled={busy} aria-label={t('Rechercher')}><Search size={17} /></button></div>
            {res && <div className="space-y-1">{res.length === 0 && <p className="text-[0.95rem]" style={{ color: 'var(--dim)' }}>{t('Aucun résultat.')}</p>}{res.map((p, i) => <button key={i} onClick={() => pick(p)} className="w-full text-left rounded-xl px-3 py-2 hover:bg-white/10"><div className="font-medium">{p.name}</div><div className="text-[0.85rem]" style={{ color: 'var(--dim)' }}>{p.sub} · {p.tz}</div></button>)}</div>}
            <div className="flex flex-wrap gap-2"><button className="btn-ghost" onClick={geo}><Compass size={15} className="inline mr-1.5 -mt-0.5" />{t('Utiliser ma position')}</button>{venue && <button className="btn-ghost" onClick={() => { setLocOv(null); A().setSettings({ location: { name: venue.name, lat: venue.lat, lng: venue.lng } }); }}>{t('Lieu du mariage')}</button>}{(st.location || locOv) && <button className="btn-ghost" onClick={() => { setLocOv(null); A().setSettings({ location: undefined }); }}>{t('Selon le fuseau')}</button>}</div>
            <p className="text-[0.85rem]" style={{ color: 'var(--dim)' }}>{t('La position n’est demandée que si vous appuyez sur « Utiliser ma position » ; elle reste sur votre appareil, arrondie.')}</p>
          </div>

          <div className="glass-strong rounded-[2rem] p-5 space-y-3">
            <div className="flex gap-2 flex-wrap"><button className="btn-ghost" onClick={() => A().openSettings('sky')}><Settings2 size={15} className="inline mr-1.5 -mt-0.5" />{t('Réglages du ciel')}</button></div>
            <p className="text-[0.85rem]" style={{ color: 'var(--dim)' }}>{t('Soleil et lune : calculés sur votre appareil, sans service externe. Météo : Open-Meteo, sans clé. La position de la lune est approximative.')}</p>
          </div>
        </div>
        </details>
      </div>
    </motion.div>
  );
}
