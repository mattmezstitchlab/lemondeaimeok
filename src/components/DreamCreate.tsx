import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useApp } from '../lib/store';
import { PortraitInput, useDream, isReal } from './DreamCommon';
// Les portraits de cette préproduction sont préparés localement, sans API de téléversement.
async function localPortrait(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url;
    await new Promise<void>((ok, fail) => { if (img.complete && img.naturalWidth) ok(); else { img.onload = () => ok(); img.onerror = () => fail(new Error('Image non lisible')); } });
    const ratio = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * ratio)); c.height = Math.max(1, Math.round(img.naturalHeight * ratio));
    const ctx = c.getContext('2d'); if (!ctx) throw new Error('Conversion d’image indisponible');
    ctx.fillStyle = '#fbf9f6'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
    const data = c.toDataURL('image/jpeg', 0.72); if (data.length > 350000 || !data.startsWith('data:image/jpeg')) throw new Error('Image trop complexe, choisissez une autre photo');
    return data;
  } finally { URL.revokeObjectURL(url); }
}
import { fmtLong, zoned } from '../lib/tz';

export default function DreamCreate() {
  const A = useApp.getState; const { st, W } = useDream(); const [a, setA] = useState(''); const [b, setB] = useState(''); const [date, setDate] = useState(''); const [unknown, setUnknown] = useState(false); const [place, setPlace] = useState('');
  const [files, setFiles] = useState<[File?, File?]>([]); const [prev, setPrev] = useState<[string?, string?]>([]); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [reveal, setReveal] = useState<null | { names: [string, string]; date: string; place: string }>(null);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined); const real = isReal(W);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !reveal) { e.preventDefault(); A().setDreamCreate(false); } }; window.addEventListener('keydown', k); return () => { window.removeEventListener('keydown', k); clearTimeout(t.current); }; }, [reveal]); // eslint-disable-line react-hooks/exhaustive-deps
  const setFile = (i: 0 | 1, f?: File) => { setFiles((x) => { const n: [File?, File?] = [x[0], x[1]]; n[i] = f; return n; }); setPrev((x) => { const n: [string?, string?] = [x[0], x[1]]; if (n[i]) URL.revokeObjectURL(n[i] as string); n[i] = f ? URL.createObjectURL(f) : undefined; return n; }); };
  const pick = (i: 0 | 1, f: File) => { setErr(''); if (!f.type.startsWith('image/')) { setErr('Choisissez une image pour le portrait.'); return; } if (f.size > 3 * 1024 * 1024) { setErr('Portrait trop volumineux (3 Mo maximum).'); return; } setFile(i, f); };
  const go = (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); const n1 = a.trim(), n2 = b.trim(); if (!n1 || !n2) { setErr('Entrez les deux prénoms.'); return; }
    let ts: number | null = null; if (!unknown && date) { const [y, m, d] = date.split('-').map(Number); ts = zoned(y, m, d, 14, 0, 0, st.tz); }
    void (async () => {
      setBusy(true); const urls: [string | undefined, string | undefined] = [undefined, undefined];
      try { for (const i of [0, 1] as const) { const f = files[i]; if (f) urls[i] = await localPortrait(f); } } catch (er) { setErr((er as Error).message); setBusy(false); return; }
      A().createWorld({ names: [n1, n2], date: ts, place: place.trim(), portraits: urls });
      setReveal({ names: [n1, n2], date: ts ? fmtLong(ts, st.tz) : 'Date à définir', place: place.trim() }); setBusy(false);
      t.current = setTimeout(() => { A().setDreamCreate(false); A().setLanding(true); }, 100);
    })();
  };
  const skip = () => { clearTimeout(t.current); A().setDreamCreate(false); A().setLanding(true); };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="fixed inset-0 z-[66] overflow-y-auto" style={{ background: '#e9e1da', color: '#fff' }} role="dialog" aria-label="Imaginez votre mariage">
      <motion.div className="absolute inset-0" initial={{ scale: 1.08 }} animate={{ scale: reveal ? 1 : 1.03 }} transition={{ duration: 6, ease: 'easeOut' }} style={{ backgroundImage: 'url(/dream/visage.jpg)', backgroundSize: 'cover', backgroundPosition: '72% center' }} />
      <div className="absolute inset-0" style={{ background: reveal ? 'radial-gradient(ellipse at 50% 55%, rgba(20,8,16,.45), rgba(20,8,16,.8))' : 'linear-gradient(90deg, rgba(255,255,255,.18), transparent 50%)', transition: 'background 1.4s' }} />
      {!reveal && <button className="absolute right-4 top-4 z-10 btn-round" style={{ background: '#000', color: '#fff', border: '1px solid rgba(255,255,255,.2)' }} onClick={() => A().setDreamCreate(false)} aria-label="Fermer"><X size={19} /></button>}
      <AnimatePresence mode="wait">
        {!reveal ? (
          <motion.form key="form" onSubmit={go} exit={{ opacity: 0, y: -20 }} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="relative min-h-full flex items-center justify-center px-4 py-16 mx-auto">
            <div className="lma-card w-full text-center" style={{ maxWidth: 520, background: '#0d0d0d', borderRadius: 40, padding: 'clamp(14px, 3.2vw, 26px)', boxShadow: '0 40px 90px -30px rgba(0,0,0,.65)' }}>
              {real ? (
                <div className="space-y-5 py-6 px-3"><div className="serif" style={{ fontSize: '2rem', lineHeight: 1.1 }}>{W?.names[0]} & {W?.names[1]}</div><div className="flex flex-col gap-2.5"><button type="button" className="rounded-full px-8 py-3.5 text-[1.05rem] font-semibold" style={{ background: '#fff', color: '#111' }} onClick={skip}>Retrouver mon monde</button><button type="button" className="rounded-full px-8 py-3 text-[0.98rem]" style={{ boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,.4)' }} onClick={() => { if (confirm('Supprimer définitivement votre monde (moments, personnes, lieux, musiques) pour en créer un nouveau ?')) A().deleteWorld(); }}>Repartir de zéro</button></div></div>
              ) : <>
                <div className="rounded-[28px] px-4 sm:px-5 py-5 space-y-4" style={{ background: '#161616', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.1)' }}>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                    <input className="lma-in" placeholder="Prénom" value={a} onChange={(e) => setA(e.target.value)} aria-label="Prénom de la première personne" autoFocus maxLength={30} /><span className="serif text-[1.6rem] opacity-70">&</span><input className="lma-in" placeholder="Prénom" value={b} onChange={(e) => setB(e.target.value)} aria-label="Prénom de la seconde personne" maxLength={30} />
                  </div>
                  <div className="flex justify-center gap-7"><PortraitInput bare label={a || 'la première personne'} url={prev[0]} onFile={(f) => pick(0, f)} onClear={() => setFile(0)} /><PortraitInput bare label={b || 'la seconde personne'} url={prev[1]} onFile={(f) => pick(1, f)} onClear={() => setFile(1)} /></div>
                  <div className="space-y-2.5">
                    <input type="date" className="lma-in" value={date} onChange={(e) => { setDate(e.target.value); setUnknown(false); }} disabled={unknown} aria-label="Date du mariage" style={{ colorScheme: 'dark' }} />
                    <input className="lma-in" placeholder="Lieu (ville, domaine…)" value={place} onChange={(e) => setPlace(e.target.value)} aria-label="Lieu du mariage" maxLength={80} />
                    <label className="flex items-center justify-center gap-2.5 text-[0.92rem] cursor-pointer opacity-90 pt-0.5"><input type="checkbox" checked={unknown} onChange={(e) => { setUnknown(e.target.checked); if (e.target.checked) setDate(''); }} />Pas encore de date</label>
                  </div>
                  {err && <p className="text-[0.95rem]" style={{ color: '#fde68a' }} role="alert">{err}</p>}
                </div>
                <div className="pt-5 pb-1"><button className="rounded-full px-9 py-3.5 text-[1.05rem] font-semibold w-full sm:w-auto sm:min-w-[15rem]" style={{ background: '#fff', color: '#111' }} disabled={busy}>{busy ? 'Un instant…' : 'Créer notre mini-site'}</button></div>
              </>}
            </div>
          </motion.form>
        ) : (
          <motion.div key="rev" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative min-h-full flex flex-col items-center justify-center px-5 text-center gap-4" aria-live="polite">
            <motion.div initial={{ opacity: 0, letterSpacing: '1em' }} animate={{ opacity: 0.9, letterSpacing: '0.5em' }} transition={{ duration: 1.6 }} className="text-[0.78rem] uppercase">Votre monde prend forme</motion.div>
            {reveal.names.map((n, i) => <motion.div key={i} initial={{ opacity: 0, y: 30, filter: 'blur(14px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.7 + i * 0.9, duration: 1.4 }} className="serif leading-none" style={{ fontSize: 'clamp(3.4rem, 15vw, 9rem)', fontStyle: i ? 'normal' : 'italic', fontWeight: 400 }}>{n}</motion.div>)}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.8, duration: 1.2 }} className="text-[1.15rem] tracking-[.1em]">{reveal.date}{reveal.place ? ` · ${reveal.place}` : ''}</motion.div>
            <motion.button initial={{ opacity: 0 }} animate={{ opacity: 0.8 }} transition={{ delay: 3.4 }} className="mt-6 text-[0.9rem] underline underline-offset-4" onClick={skip}>Voir notre mini-site</motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
