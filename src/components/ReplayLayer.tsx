import { useEffect, useState } from 'react';
import { Check, Clock, FileAudio, Play, X } from 'lucide-react';
import { AuthBadge } from './ForeverCommon';
import type { Memory } from '../lib/forever';
import type { Media, Moment } from '../lib/types';
import { fmtTime } from '../lib/tz';

/** Souvenirs d'une scène du replay : seuls les contenus réellement enregistrés apparaissent, chacun étiqueté authentique ou reconstitution. */
export function ReplayLayer({ m, lived, tz, h12, planned }: { m: Moment; lived: boolean; tz: string; h12: boolean; planned?: { start: number; end: number } }) {
  const [big, setBig] = useState<Media | null>(null);
  const media: Media[] = m.media.filter((x) => (x.url || x.text) && !(x.sound && !x.url && x.kind !== 'text'));
  const auth = (x: Media) => x.auth ?? (m.isDemo ? 'demo' : 'original');
  useEffect(() => { if (!big) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); setBig(null); } }; window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true); }, [big]);
  return (
    <div className="mt-3 space-y-2.5" style={{ maxWidth: 'min(38rem, 100%)' }} aria-label="Souvenirs de cette scène">
      <div className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[.8rem] font-semibold" style={{ background: lived ? 'rgba(134,239,172,.22)' : 'rgba(252,211,77,.22)', color: lived ? '#bbf7d0' : '#fde68a' }}>{lived ? <Check size={14} /> : <Clock size={14} />}{lived ? `Horaire réellement vécu · ${fmtTime(m.start, tz, h12)}–${fmtTime(m.end, tz, h12)}` : `Horaire prévu, non confirmé · ${fmtTime(m.start, tz, h12)}–${fmtTime(m.end, tz, h12)}`}{lived && planned && (planned.start !== m.start || planned.end !== m.end) ? <span className="font-normal opacity-80"> (prévu {fmtTime(planned.start, tz, h12)})</span> : null}</div>
      {media.length === 0 ? <p className="text-[.9rem] opacity-80">Aucun souvenir n’est enregistré pour cette scène : rien n’a été ajouté ni imaginé.</p> : (
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1" role="list">
          {media.slice(0, 12).map((x) => (
            <button key={x.id} role="listitem" onClick={() => setBig(x)} className="shrink-0 relative rounded-2xl overflow-hidden text-left" style={{ width: x.kind === 'text' ? 220 : 116, height: 116, boxShadow: '0 8px 26px rgba(0,0,0,.4), 0 0 0 2.5px rgba(255,255,255,.88)', background: x.kind === 'photo' ? (x.drawing ? '#fff' : '#111') : 'rgba(20,16,40,.72)', backdropFilter: 'blur(10px)' }} aria-label={`Ouvrir : ${x.caption || x.name || (x.kind === 'text' ? 'message' : x.kind)}`}>
              {x.kind === 'photo' && x.url ? <img src={x.url} alt="" className="w-full h-full object-cover" /> : x.kind === 'video' ? <span className="absolute inset-0 flex items-center justify-center text-white"><Play size={26} /></span> : x.kind === 'audio' ? <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-white"><FileAudio size={24} /><span className="text-[.7rem] px-2 text-center leading-tight line-clamp-2">{x.caption || x.name || 'Enregistrement'}</span></span> : <span className="serif block p-3 text-white leading-snug line-clamp-4" style={{ fontSize: '.92rem' }}>« {x.text} »</span>}
              <span className="absolute left-1 bottom-1"><AuthBadge a={auth(x)} small /></span>
            </button>))}
        </div>)}
      {big && <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-10" style={{ background: 'rgba(5,3,14,.82)' }} role="dialog" aria-label="Souvenir agrandi" onClick={(e) => e.target === e.currentTarget && setBig(null)}>
        <div className="relative w-full max-w-3xl space-y-3 text-white"><button className="btn-round absolute -top-2 right-0 z-10" onClick={() => setBig(null)} aria-label="Fermer le souvenir"><X size={18} /></button>
          {big.kind === 'photo' && big.url ? <img src={big.url} alt={big.caption || ''} className="w-full rounded-2xl" style={{ maxHeight: '72vh', objectFit: 'contain', background: big.drawing ? '#fff' : undefined }} /> : big.kind === 'video' && big.url ? <video src={big.url} controls autoPlay className="w-full rounded-2xl" style={{ maxHeight: '72vh', background: '#000' }} /> : big.kind === 'audio' && big.url ? <div className="rounded-2xl p-6 glass"><audio src={big.url} controls autoPlay className="w-full" /></div> : <blockquote className="serif rounded-2xl p-6 glass" style={{ fontSize: '1.7rem', lineHeight: 1.35 }}>« {big.text} »</blockquote>}
          <div className="flex flex-wrap items-center gap-2 text-[.95rem]"><AuthBadge a={auth(big)} />{big.by && <span>{big.by}</span>}{big.caption && <span className="opacity-85">· {big.caption}</span>}<span className="opacity-70">· {m.title}</span></div></div></div>}
    </div>
  );
}
export type { Memory };
