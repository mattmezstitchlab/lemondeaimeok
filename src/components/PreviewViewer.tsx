import { useEffect, useState } from 'react';
import { Film } from './Preview';
import { fromSnap, type PData, type Snap } from '../lib/preview';

export default function PreviewViewer({ code }: { code: string }) {
  const [P, setP] = useState<PData | null>(null); const [err, setErr] = useState('');
  useEffect(() => {
    document.title = 'HORS LOGE — Aperçu de mariage';
    fetch(`/api/preview?code=${encodeURIComponent(code)}`).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Version introuvable'); setP(fromSnap(j.snapshot as Snap)); }).catch((e) => setErr((e as Error).message));
  }, [code]);
  if (err) return <div className="fixed inset-0 flex flex-col items-center justify-center text-center px-6 gap-4" style={{ background: '#05051a', color: '#fff' }}><div className="serif text-[2rem]">Cet aperçu n’est plus disponible</div><p className="opacity-75 max-w-md">{err}</p><a className="btn-solid" href="/">Ouvrir HORS LOGE</a></div>;
  if (!P) return <div className="fixed inset-0 flex items-center justify-center" style={{ background: '#05051a', color: '#fff' }}><span className="tracking-[.4em] text-[0.85rem] opacity-70">HORS LOGE</span></div>;
  return <Film P={P} readOnly onClose={() => location.assign('/')} />;
}
