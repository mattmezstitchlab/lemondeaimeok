import { renderToStaticMarkup } from 'react-dom/server';
import type { DreamPoster, PosterStyle } from '../lib/types';

/* L'affiche est du SVG pur : l'aperçu à l'écran et les exports PNG (portrait, paysage, carré) partagent exactement le même rendu. */
export interface PosterData extends DreamPoster { names: [string, string]; portraitUrls: string[]; brand?: boolean }
const SERIF = "'Didot','Bodoni 72','Playfair Display','Cormorant Garamond',Georgia,'Times New Roman',serif";
const SANS = "'Avenir Next','Helvetica Neue','Futura',Arial,sans-serif";
interface St { img?: string; bg: [string, string]; fg: string; accent: string; serif: boolean; italic?: boolean; weight: number; caps: boolean; track: number; sub: number }
export const PST: Record<PosterStyle, St> = {
  floral: { img: '/dream/floral.jpg', bg: ['#f6d9de', '#e9b9c4'], fg: '#ffffff', accent: '#fff1f3', serif: true, italic: true, weight: 400, caps: false, track: 0, sub: 0.34 },
  cinema: { bg: ['#06121a', '#17394b'], fg: '#ffffff', accent: '#ffb26b', serif: false, weight: 800, caps: true, track: 0.1, sub: 0.0 },
  editorial: { bg: ['#f7f3ea', '#efe8d8'], fg: '#14130f', accent: '#9a7b3f', serif: true, weight: 400, caps: true, track: 0.06, sub: 0 },
  med: { img: '/dream/mediterranee.jpg', bg: ['#2b7a9b', '#f4d9a8'], fg: '#ffffff', accent: '#fde7b0', serif: true, weight: 300, caps: true, track: 0.08, sub: 0.2 },
  wild: { img: '/dream/nature.jpg', bg: ['#16302a', '#3d5b4d'], fg: '#f3f7ef', accent: '#bfe8a8', serif: false, weight: 300, caps: true, track: 0.12, sub: 0.3 },
  stars: { bg: ['#03041a', '#201b63'], fg: '#ffffff', accent: '#c7d2fe', serif: true, italic: true, weight: 400, caps: false, track: 0, sub: 0 },
  white: { bg: ['#ffffff', '#f4f4f4'], fg: '#111111', accent: '#111111', serif: false, weight: 200, caps: true, track: 0.18, sub: 0 },
  world: { bg: ['#091a38', '#1d3f8f'], fg: '#ffffff', accent: '#7dd3fc', serif: false, weight: 600, caps: true, track: 0.08, sub: 0 },
};
const rnd = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

export function toPosterData(p: DreamPoster, names: [string, string], portraitUrls: string[]): PosterData { return { ...p, names: p.names ?? names, portraitUrls }; }

export function PosterSVG({ d, W, H, id = 'p', className, label }: { d: PosterData; W: number; H: number; id?: string; className?: string; label?: string }) {
  const st = PST[d.style]; const u = Math.min(W, H); const land = W / H > 1.3; const ax = d.layout === 'left' ? W * 0.08 : W / 2; const anchor = d.layout === 'left' ? 'start' : 'middle'; const fg = st.fg; const accent = d.accent || st.accent;
  const T = (s: string) => (st.caps ? s.toUpperCase() : s); const font = st.serif ? SERIF : SANS; const [n1, n2] = d.names.map((x) => x || '…');
  const stacked = !(land && n1.length + n2.length + 3 <= 28); const lines = stacked ? [n1, '&', n2] : [`${n1} & ${n2}`]; const longest = Math.max(...lines.map((l) => l.length));
  const cw = (st.caps ? 0.72 : 0.5) + st.track; const maxW = (d.layout === 'left' ? 0.64 : 0.86) * W;
  const fs = Math.min(u * (stacked ? 0.155 : 0.2) * (st.caps && st.weight >= 700 ? 0.86 : 1), maxW / (longest * cw)); const lh = fs * (stacked ? 1.0 : 1.1);
  const titleFs = Math.max(u * 0.024, 10); const dateFs = Math.max(u * 0.04, 12); const placeFs = Math.max(u * 0.03, 10); const gap = u * 0.03;
  const total = (d.title ? titleFs + gap : 0) + lines.length * lh + gap + dateFs + (d.placeText ? placeFs + gap * 0.6 : 0);
  const r = d.layout === 'left' ? u * 0.17 : u * 0.07; const havePort = d.portraits && d.portraitUrls.length > 0 && d.layout !== 'left'; const portH = havePort ? r * 2 + gap * 1.2 : 0;
  const top = d.layout === 'bottom' ? H - total - H * 0.09 : Math.max(H * 0.16 + portH * 0.4, (H - total) / 2 + portH * 0.5);
  let y = top; const ty = y + titleFs; if (d.title) y += titleFs + gap; const ny = y + lh * 0.82; y += lines.length * lh + gap * 0.4; const dy = y + dateFs * 0.9; y += dateFs + gap * 0.8; const py = y + placeFs * 0.6;
  const photo = d.photo || st.img; const z = Math.max(1, d.photoZoom ?? 1); const px = d.photoX ?? 50, pyy = d.photoY ?? 50; const iw = W * z, ih = H * z;
  const star = rnd(7); const stars = d.style === 'stars' ? Array.from({ length: 150 }, () => ({ x: star() * W, y: star() * H, r: 0.4 + star() * u * 0.0032, o: 0.35 + star() * 0.65 })) : [];
  const sh = st.img || d.photo ? `url(#${id}sh)` : undefined; const dark = ['cinema', 'stars', 'world', 'wild', 'floral', 'med'].includes(d.style) || !!d.photo;
  const col = (c: string) => c;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={label || `Affiche : ${d.names[0]} et ${d.names[1]}`} preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stopColor={st.bg[0]} /><stop offset="1" stopColor={st.bg[1]} /></linearGradient>
        <linearGradient id={`${id}vg`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={d.shade * 0.55} /><stop offset="0.5" stopColor="#000" stopOpacity={d.shade * 0.35} /><stop offset="1" stopColor="#000" stopOpacity={d.shade * 1.15} /></linearGradient>
        <radialGradient id={`${id}glow`} cx="0.5" cy="0.62" r="0.7"><stop offset="0" stopColor="#ff9a4d" stopOpacity="0.42" /><stop offset="1" stopColor="#ff9a4d" stopOpacity="0" /></radialGradient>
        <filter id={`${id}sh`} x="-10%" y="-20%" width="120%" height="150%"><feDropShadow dx="0" dy={u * 0.004} stdDeviation={u * 0.01} floodColor="#000" floodOpacity="0.45" /></filter>
        {d.portraitUrls.slice(0, 2).map((_, i) => <clipPath key={i} id={`${id}c${i}`}><circle r={r} /></clipPath>)}
        <clipPath id={`${id}full`}><rect width={W} height={H} /></clipPath>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}bg)`} />
      {photo && <g clipPath={`url(#${id}full)`}><image href={photo} x={-(iw - W) * (px / 100)} y={-(ih - H) * (pyy / 100)} width={iw} height={ih} preserveAspectRatio="xMidYMid slice" /></g>}
      {(photo && dark) && <rect width={W} height={H} fill={`url(#${id}vg)`} />}
      {d.style === 'cinema' && <><rect width={W} height={H} fill={`url(#${id}glow)`} /><rect width={W} height={H * 0.085} fill="#000" /><rect y={H * 0.915} width={W} height={H * 0.085} fill="#000" /><rect x={W * 0.08} y={H * 0.915 - 3} width={W * 0.12} height="3" fill={accent} /></>}
      {d.style === 'editorial' && <g stroke={accent} strokeWidth={Math.max(1, u * 0.002)} fill="none"><rect x={u * 0.04} y={u * 0.04} width={W - u * 0.08} height={H - u * 0.08} /><line x1={u * 0.06} y1={u * 0.07 + titleFs * 0.6} x2={W - u * 0.06} y2={u * 0.07 + titleFs * 0.6} opacity="0" /></g>}
      {d.style === 'stars' && <g>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />)}<circle cx={W * 0.82} cy={H * 0.14 + (d.layout === 'bottom' ? 0 : 0)} r={u * 0.055} fill="#fff8e1" opacity="0.95" /><circle cx={W * 0.82 + u * 0.028} cy={H * 0.14 - u * 0.012} r={u * 0.05} fill={st.bg[0]} /></g>}
      {d.style === 'world' && <g fill="none" stroke={accent} strokeOpacity="0.5" strokeWidth={Math.max(1, u * 0.0022)}>
        <circle cx={W / 2} cy={H / 2} r={u * 0.46} />{[0.18, 0.34, 0.46].map((k) => <ellipse key={k} cx={W / 2} cy={H / 2} rx={u * k} ry={u * 0.46} strokeOpacity="0.35" />)}{[-0.28, -0.14, 0, 0.14, 0.28].map((k) => <ellipse key={k} cx={W / 2} cy={H / 2 + u * k * 1.4} rx={u * Math.sqrt(Math.max(0.0001, 0.46 * 0.46 - (k * 1.4) ** 2))} ry={u * 0.04} strokeOpacity="0.3" />)}
        <path d={`M ${W * 0.18} ${H * 0.7} Q ${W * 0.5} ${H * 0.18} ${W * 0.84} ${H * 0.62}`} strokeDasharray={`${u * 0.012} ${u * 0.016}`} strokeOpacity="0.85" strokeWidth={Math.max(2, u * 0.004)} /><circle cx={W * 0.18} cy={H * 0.7} r={u * 0.012} fill={accent} stroke="none" /><circle cx={W * 0.84} cy={H * 0.62} r={u * 0.012} fill={accent} stroke="none" /></g>}
      {(d.style === 'floral' || d.style === 'med' || d.style === 'wild') && <rect x={u * 0.035} y={u * 0.035} width={W - u * 0.07} height={H - u * 0.07} fill="none" stroke={fg} strokeOpacity="0.55" strokeWidth={Math.max(1, u * 0.002)} />}
      {d.tagline && <text x={ax} y={d.style === 'cinema' ? H * 0.085 + u * 0.05 : u * 0.085} textAnchor={anchor} fontFamily={SANS} fontSize={Math.max(u * 0.018, 9)} letterSpacing={u * 0.004} fill={fg} opacity="0.88" filter={sh}>{T(d.tagline.length > 70 ? `${d.tagline.slice(0, 69)}…` : d.tagline)}</text>}
      {havePort && <g>{d.portraitUrls.slice(0, 2).map((url, i, a) => { const cx = W / 2 + (i - (a.length - 1) / 2) * (r * 2 + u * 0.016); const cy = top - gap * 0.4 - r; return <g key={i} transform={`translate(${cx} ${Math.max(r + u * 0.1, cy)})`}><circle r={r + u * 0.006} fill="none" stroke={fg} strokeWidth={u * 0.004} opacity="0.95" /><image href={url} x={-r} y={-r} width={r * 2} height={r * 2} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}c${i})`} /></g>; })}</g>}
      {d.portraits && d.layout === 'left' && d.portraitUrls.slice(0, 2).map((url, i) => <g key={i} transform={`translate(${W * 0.78 + (i - 0.5) * r * 1.15} ${H * 0.5 + (i - 0.5) * r * 0.5})`}><circle r={r + u * 0.008} fill="none" stroke={fg} strokeWidth={u * 0.005} /><image href={url} x={-r} y={-r} width={r * 2} height={r * 2} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}c${i})`} /></g>)}
      {d.title && <text x={ax} y={ty} textAnchor={anchor} fontFamily={font} fontStyle={st.italic ? 'italic' : 'normal'} fontSize={titleFs} letterSpacing={u * 0.012} fill={accent} filter={sh}>{T(d.title)}</text>}
      {lines.map((l, i) => <text key={i} x={ax} y={ny + i * lh} textAnchor={anchor} fontFamily={font} fontStyle={st.italic ? 'italic' : 'normal'} fontWeight={l === '&' ? 300 : st.weight} fontSize={l === '&' ? fs * 0.6 : fs} letterSpacing={st.track * fs} fill={l === '&' ? accent : fg} filter={sh}>{T(l)}</text>)}
      <text x={ax} y={dy} textAnchor={anchor} fontFamily={SANS} fontWeight="500" fontSize={dateFs} letterSpacing={u * 0.006} fill={fg} filter={sh}>{T(d.dateText || '')}</text>
      {d.placeText && <text x={ax} y={py} textAnchor={anchor} fontFamily={SANS} fontSize={placeFs} letterSpacing={u * 0.005} fill={accent} filter={sh}>{T(d.placeText)}</text>}
      {d.brand !== false && <text x={ax} y={H - u * 0.045} textAnchor={anchor} fontFamily={SANS} fontSize={Math.max(u * 0.016, 8)} letterSpacing={u * 0.012} fill={fg} opacity="0.7">LE MONDE AIME</text>}
      {void col}
    </svg>
  );
}

export const EXPORTS = { portrait: { w: 1080, h: 1350, label: 'Portrait 4:5' }, paysage: { w: 1920, h: 1080, label: 'Paysage 16:9' }, carre: { w: 1080, h: 1080, label: 'Carré 1:1' } } as const;
export type ExportKind = keyof typeof EXPORTS;
const toDataUrl = async (url: string): Promise<string | null> => {
  try { const r = await fetch(url, { mode: 'cors', cache: 'reload' }); if (!r.ok) return null; const b = await r.blob(); return await new Promise((res) => { const f = new FileReader(); f.onload = () => res(String(f.result)); f.onerror = () => res(null); f.readAsDataURL(b); }); } catch { return null; }
};
export async function exportPoster(d: PosterData, kind: ExportKind, filename = 'affiche-le-monde-aime'): Promise<{ ok: boolean; dropped: number }> {
  const { w, h } = EXPORTS[kind]; let svg = renderToStaticMarkup(<PosterSVG d={d} W={w} H={h} id="x" />);
  const urls = [...new Set([...svg.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&')))].filter((u) => !u.startsWith('data:')); let dropped = 0;
  for (const u of urls) { const abs = new URL(u, location.href).href; const data = await toDataUrl(abs); const esc = u.replace(/&/g, '&amp;'); if (data) svg = svg.split(`href="${esc}"`).join(`href="${data}"`); else { dropped++; svg = svg.split(`href="${esc}"`).join('href=""'); } }
  const img = new Image(); img.decoding = 'async'; await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('Rendu impossible')); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
  const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d'); if (!ctx) return { ok: false, dropped }; ctx.drawImage(img, 0, 0, w, h);
  const blob: Blob | null = await new Promise((res) => c.toBlob(res, 'image/png')); if (!blob) return { ok: false, dropped };
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${filename}-${kind}.png`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return { ok: true, dropped };
}
