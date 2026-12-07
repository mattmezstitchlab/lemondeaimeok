import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, ImagePlus, Trash2 } from 'lucide-react';
import { useApp } from '../lib/store';
import { SkyScene } from './Sky';
import { skyProps } from '../lib/skyprops';
import { countdown, dateLabel, dreamOf, posterNames, type CD } from '../lib/dream';
import { toPosterData, type PosterData } from './Poster';
import { defaultLoc } from '../lib/weather';
import { uploadFile } from '../lib/upload';
import type { Data, DreamCfg, Person, Settings, WeddingCfg } from '../lib/types';
import type { SceneId } from '../lib/astro';

export const LIGHT = { '--fg': '#17151f', '--ink': '#ffffff', '--dim': 'rgba(23,21,31,.66)', '--faint': 'rgba(23,21,31,.12)', '--glass': 'rgba(23,21,31,.05)', '--glass-2': 'rgba(23,21,31,.09)', '--glass-b': 'rgba(23,21,31,.16)', '--glass-hi': 'rgba(255,255,255,.9)', color: '#17151f' } as React.CSSProperties;
export const DARKV = { '--fg': '#f6f5ff', '--ink': '#05051a', '--dim': 'rgba(246,245,255,.74)', '--faint': 'rgba(200,196,255,.16)', '--glass': 'rgba(255,255,255,.09)', '--glass-2': 'rgba(255,255,255,.14)', '--glass-b': 'rgba(255,255,255,.2)', '--glass-hi': 'rgba(255,255,255,.28)', color: '#f6f5ff' } as React.CSSProperties;

export function useDream() {
  const st = useApp((s) => s.settings); const data = useApp((s) => s.data); const W = st.universe === 'wedding' || st.wedding ? st.wedding : undefined;
  const dream = W ? dreamOf(W, st.tz) : null; const loc = useMemo(() => { const v = W?.venues.find((x) => x.cat === 'estate') || W?.venues[0]; return v ? { lat: v.lat, lng: v.lng, name: v.name } : { ...defaultLoc(st.tz), name: '' }; }, [W?.venues, st.tz]);
  const couple = useMemo(() => Object.values(data.people).filter((p) => p.universe === 'wedding' && p.kind === 'couple'), [data.people]);
  const poster: PosterData | null = W && dream ? toPosterData({ ...dream.poster, dateText: dream.poster.dateText ?? dateLabel(W, dream, st.tz) }, posterNames(W, dream), couple.map((p) => p.photo).filter((x): x is string => !!x)) : null;
  return { st, data, W, dream, loc, couple, poster };
}
export const isReal = (W?: WeddingCfg) => !!W && W.isDemo === false;

export function useBox<T extends HTMLElement>() {
  const [s, setS] = useState({ w: 0, h: 0 }); const ro = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: T | null) => { ro.current?.disconnect(); if (!el) return; const f = () => setS({ w: el.clientWidth, h: el.clientHeight }); ro.current = new ResizeObserver(f); ro.current.observe(el); f(); }, []);
  return [ref, s] as const;
}
export function useNowSec(ms = 1000) { const [n, setN] = useState(Date.now()); useEffect(() => { const id = setInterval(() => setN(Date.now()), ms); return () => clearInterval(id); }, [ms]); return n; }

/* paysage vivant : soleil et lune calculés pour l'heure et le lieu (ce n'est pas une prévision météo) */
export const LivingSky = memo(function LivingSky({ t, lat, lng, wx = 'clear', className }: { t: number; lat: number; lng: number; wx?: SceneId; className?: string }) {
  const p = useMemo(() => skyProps(t, lat, lng, wx), [Math.floor(t / 60000), lat, lng, wx]); // eslint-disable-line react-hooks/exhaustive-deps
  const { elev, ...rest } = p; void elev;
  return <div className={className} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} aria-hidden><SkyScene {...rest} /></div>;
});

export function useCountdown(W?: WeddingCfg, tz = 'UTC'): { cd: CD | null; now: number } {
  const real = useNowSec(1000); const sim = useApp((s) => s.foreverSim); const now = sim ?? real; return { cd: W ? countdown(W.date, now, tz) : null, now };
}
export const pad2 = (n: number) => String(n).padStart(2, '0');

/* photothèque commune : aucune ressaisie, tout vient des moments, lieux et de l'univers */
export function photoPool(data: Data, W: WeddingCfg, d: DreamCfg): string[] {
  const out = new Set<string>(); [d.poster.photo, ...(d.photos || []), ...d.mini.photos, ...d.milestones.map((m) => m.photo)].forEach((u) => u && out.add(u));
  Object.values(data.moments).filter((m) => m.universe === 'wedding').forEach((m) => m.media.forEach((x) => x.kind === 'photo' && x.url && out.add(x.url)));
  W.venues.forEach((v) => v.photo && out.add(v.photo)); if (W.isDemo !== false) ['/demo/fiancailles.jpg', '/demo/domaine.jpg', '/demo/randonnee.jpg', '/demo/anniversaire.jpg'].forEach((u) => out.add(u));
  return [...out];
}
export function PhotoPicker({ value, onChange, pool, label = 'Photographie', allowNone = true }: { value?: string; onChange: (u?: string) => void; pool: string[]; label?: string; allowNone?: boolean }) {
  const A = useApp.getState; const f = useRef<HTMLInputElement>(null); const [busy, setBusy] = useState(false);
  const up = async (file: File) => { if (!file.type.startsWith('image/')) { A().toast('Choisissez une image.', { essential: true }); return; } setBusy(true); try { const r = await uploadFile(file, A().workspace); onChange(r.url); } catch (e) { A().toast((e as Error).message, { essential: true }); } finally { setBusy(false); } };
  return (
    <div className="space-y-2"><div className="lbl">{label}</div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        <button className="shrink-0 w-20 h-20 rounded-2xl flex flex-col items-center justify-center gap-1 text-[0.78rem]" style={{ background: 'var(--glass-2)', boxShadow: 'inset 0 0 0 1px var(--glass-b)' }} onClick={() => f.current?.click()} disabled={busy} aria-label="Importer une photographie"><ImagePlus size={20} />{busy ? '…' : 'Importer'}</button>
        {allowNone && <button className="shrink-0 w-20 h-20 rounded-2xl flex items-center justify-center text-[0.78rem]" style={{ background: 'var(--glass)', boxShadow: !value ? 'inset 0 0 0 2px var(--fg)' : 'inset 0 0 0 1px var(--glass-b)' }} onClick={() => onChange(undefined)} aria-pressed={!value}>Aucune</button>}
        {pool.map((u) => <button key={u} className="shrink-0 w-20 h-20 rounded-2xl overflow-hidden relative" style={{ boxShadow: value === u ? '0 0 0 3px var(--fg)' : 'inset 0 0 0 1px var(--glass-b)' }} onClick={() => onChange(u)} aria-pressed={value === u} aria-label="Choisir cette photographie"><img src={u} alt="" className="w-full h-full object-cover" loading="lazy" />{value === u && <span className="absolute right-1 bottom-1 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: 'var(--fg)', color: 'var(--ink)' }}><Check size={12} /></span>}</button>)}
      </div>
      <input ref={f} type="file" accept="image/*" hidden onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ''; if (x) void up(x); }} />
      <p className="text-[0.8rem]" style={{ color: 'var(--dim)' }}>Image de 3 Mo maximum. Seules vos photographies et celles déjà dans vos moments et lieux sont proposées.</p>
    </div>
  );
}
/* portrait circulaire importable (création du monde) */
export function PortraitInput({ label, url, onFile, onClear, bare }: { label: string; url?: string; onFile: (f: File) => void; onClear: () => void; bare?: boolean }) {
  const f = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <button type="button" onClick={() => f.current?.click()} className={`relative rounded-full overflow-hidden flex items-center justify-center ${bare ? 'w-[5.2rem] h-[5.2rem] sm:w-24 sm:h-24' : 'w-24 h-24 sm:w-28 sm:h-28'}`} style={bare ? { background: '#1b1b1b', boxShadow: '0 0 0 1.5px rgba(255,255,255,.35)' } : { background: 'rgba(255,255,255,.16)', boxShadow: '0 0 0 2px rgba(255,255,255,.7)', backdropFilter: 'blur(10px)' }} aria-label={url ? `Changer le portrait de ${label}` : `Importer le portrait de ${label}`}>
          {url ? <img src={url} alt={label} className="w-full h-full object-cover" /> : <Camera size={bare ? 24 : 26} />}</button>
        {url && <button type="button" onClick={onClear} aria-label="Retirer le portrait" className="absolute -right-1 -top-1 w-7 h-7 rounded-full flex items-center justify-center" style={{ background: '#fff', color: '#111', boxShadow: '0 2px 8px rgba(0,0,0,.4)' }}><Trash2 size={13} /></button>}
      </div>
      {!bare && <div className="flex items-center gap-2 text-[0.82rem]"><span>{url ? 'Changer' : 'Portrait facultatif'}</span>{url && <button type="button" onClick={onClear} aria-label="Retirer le portrait" className="opacity-80 hover:opacity-100"><Trash2 size={13} /></button>}</div>}
      <input ref={f} type="file" accept="image/*" hidden onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ''; if (x) onFile(x); }} />
    </div>
  );
}
export function CouplePortraits({ people, size = 56 }: { people: Person[]; size?: number }) {
  return <div className="flex -space-x-3">{people.map((p) => p.photo ? <img key={p.id} src={p.photo} alt={p.name} className="rounded-full object-cover" style={{ width: size, height: size, boxShadow: '0 0 0 2px rgba(255,255,255,.9)' }} /> : <span key={p.id} className="rounded-full flex items-center justify-center font-semibold" style={{ width: size, height: size, background: p.color, color: '#111', boxShadow: '0 0 0 2px rgba(255,255,255,.9)' }}>{p.name[0]}</span>)}</div>;
}
export const siteUrl = (code: string) => `${location.origin}/?site=${code}`;
export type { Settings };
