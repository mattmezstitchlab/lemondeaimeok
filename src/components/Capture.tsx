import { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, RotateCcw, Square, Trash2 } from 'lucide-react';

/* Briques de capture sans aucune dépendance à l'application : elles servent aussi à la page publique du mini-site. */
const btn = (solid = false): React.CSSProperties => ({ borderRadius: 999, padding: '.65rem 1.15rem', fontSize: '.98rem', fontWeight: 600, cursor: 'pointer', border: solid ? 'none' : '1.5px solid currentColor', background: solid ? 'currentColor' : 'transparent' });

export function VoiceRecorder({ onDone, max = 90 }: { onDone: (f: File) => void; max?: number }) {
  const [state, setState] = useState<'idle' | 'rec' | 'done'>('idle'); const [sec, setSec] = useState(0); const [err, setErr] = useState(''); const [url, setUrl] = useState(''); const rec = useRef<MediaRecorder | null>(null); const chunks = useRef<Blob[]>([]); const tm = useRef<ReturnType<typeof setInterval>>(undefined); const stream = useRef<MediaStream | null>(null); const fileRef = useRef<File | null>(null);
  const stop = () => { clearInterval(tm.current); if (rec.current && rec.current.state !== 'inactive') rec.current.stop(); };
  useEffect(() => () => { clearInterval(tm.current); stream.current?.getTracks().forEach((t) => t.stop()); if (url) URL.revokeObjectURL(url); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const start = async () => {
    setErr(''); if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { setErr('L’enregistrement n’est pas disponible sur ce navigateur : choisissez plutôt un fichier audio.'); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true }); stream.current = s; const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((m) => MediaRecorder.isTypeSupported?.(m));
      const r = new MediaRecorder(s, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 32000 }); chunks.current = []; r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => { s.getTracks().forEach((t) => t.stop()); const type = r.mimeType || 'audio/webm'; const blob = new Blob(chunks.current, { type }); if (!blob.size) { setState('idle'); setErr('Aucun son enregistré.'); return; } if (blob.size > 3 * 1024 * 1024) { setState('idle'); setErr('Enregistrement trop long (3 Mo maximum).'); return; } fileRef.current = new File([blob], `voix.${type.includes('mp4') ? 'm4a' : 'webm'}`, { type }); setUrl(URL.createObjectURL(blob)); setState('done'); };
      rec.current = r; r.start(); setSec(0); setState('rec'); tm.current = setInterval(() => setSec((x) => { if (x + 1 >= max) { stop(); return max; } return x + 1; }), 1000);
    } catch (e) { setErr((e as DOMException).name === 'NotAllowedError' ? 'Micro refusé : autorisez-le dans votre navigateur pour enregistrer un message.' : 'Micro indisponible pour le moment.'); }
  };
  const mm = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {state === 'idle' && <button type="button" style={btn(false)} onClick={() => void start()}><Mic size={16} style={{ display: 'inline', marginRight: 8, marginTop: -3 }} />Enregistrer un message vocal</button>}
      {state === 'rec' && <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ width: 12, height: 12, borderRadius: 99, background: '#ef4444' }} className="pulse-now" aria-hidden /><span style={{ fontVariantNumeric: 'tabular-nums', fontSize: '1.15rem' }} aria-live="off">{mm(sec)} / {mm(max)}</span><button type="button" style={btn(true)} onClick={stop}><span style={{ color: '#fff', mixBlendMode: 'normal' }}><Square size={14} style={{ display: 'inline', marginRight: 6, marginTop: -3 }} />Terminer</span></button></div>}
      {state === 'done' && <div style={{ display: 'grid', gap: 8 }}><audio src={url} controls style={{ width: '100%' }} /><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button type="button" style={btn(false)} onClick={() => { if (url) URL.revokeObjectURL(url); setUrl(''); setState('idle'); fileRef.current = null; }}><RotateCcw size={14} style={{ display: 'inline', marginRight: 6, marginTop: -3 }} />Refaire</button><button type="button" style={btn(true)} onClick={() => fileRef.current && onDone(fileRef.current)}><span style={{ color: '#fff' }}>Utiliser cet enregistrement</span></button></div></div>}
      {err && <div role="alert" style={{ color: '#b45309', fontSize: '.92rem' }}>{err}</div>}
      <div style={{ fontSize: '.82rem', opacity: 0.7 }}>Le micro ne s’active qu’à votre demande. {max} secondes maximum ; rien n’est envoyé avant que vous validiez.</div>
    </div>
  );
}

export function DrawPad({ onDone }: { onDone: (f: File) => void }) {
  const cv = useRef<HTMLCanvasElement>(null); const drawing = useRef(false); const last = useRef<{ x: number; y: number } | null>(null); const [color, setColor] = useState('#17151f'); const [size, setSize] = useState(5); const [dirty, setDirty] = useState(false);
  useEffect(() => { const c = cv.current; if (!c) return; const g = c.getContext('2d'); if (g) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); } }, []);
  const pos = (e: React.PointerEvent) => { const c = cv.current as HTMLCanvasElement; const r = c.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height }; };
  const down = (e: React.PointerEvent) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); drawing.current = true; last.current = pos(e); const g = cv.current?.getContext('2d'); const p = pos(e); if (g) { g.fillStyle = color; g.beginPath(); g.arc(p.x, p.y, size / 2, 0, 7); g.fill(); } setDirty(true); };
  const move = (e: React.PointerEvent) => { if (!drawing.current) return; const g = cv.current?.getContext('2d'); const p = pos(e); if (!g || !last.current) return; g.strokeStyle = color; g.lineWidth = size; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(last.current.x, last.current.y); g.lineTo(p.x, p.y); g.stroke(); last.current = p; };
  const up = () => { drawing.current = false; last.current = null; };
  const clear = () => { const c = cv.current as HTMLCanvasElement; const g = c.getContext('2d'); if (g) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } setDirty(false); };
  const use = () => cv.current?.toBlob((b) => { if (b) onDone(new File([b], 'dessin.png', { type: 'image/png' })); }, 'image/png');
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <canvas ref={cv} width={720} height={480} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Zone de dessin" style={{ width: '100%', aspectRatio: '3 / 2', borderRadius: 16, background: '#fff', touchAction: 'none', cursor: 'crosshair', boxShadow: 'inset 0 0 0 1.5px rgba(23,21,31,.25)' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        {['#17151f', '#e11d48', '#2563eb', '#16a34a', '#f59e0b', '#9333ea'].map((c) => <button type="button" key={c} onClick={() => setColor(c)} aria-label={`Couleur ${c}`} aria-pressed={color === c} style={{ width: 30, height: 30, borderRadius: 99, background: c, boxShadow: color === c ? '0 0 0 3px #fff, 0 0 0 5px #17151f' : 'none', border: 0 }} />)}
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '.9rem' }}>Pinceau<input type="range" min={2} max={22} value={size} onChange={(e) => setSize(+e.target.value)} aria-label="Taille du pinceau" /></label>
        <button type="button" style={btn(false)} onClick={clear}><Trash2 size={14} style={{ display: 'inline', marginRight: 6, marginTop: -3 }} />Effacer</button>
        <button type="button" style={{ ...btn(true), opacity: dirty ? 1 : 0.4 }} disabled={!dirty} onClick={use}><span style={{ color: '#fff' }}>Utiliser ce dessin</span></button>
      </div>
    </div>
  );
}
export { Pause, Play };
