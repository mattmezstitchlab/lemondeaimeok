import { useEffect, useRef } from 'react';
import type { LucideIcon } from 'lucide-react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useApp } from '../lib/store';

export interface RailItem { g: string; i: LucideIcon; l: string; k?: string; p?: string; on?: boolean; f: () => void }
const short = (l: string) => l.split(' · ')[0];

/**
 * Barre d'outils latérale.
 * - Ordinateur : pictos seuls ; le panneau avec les libellés s'ouvre au survol, au focus clavier ou au clic sur le bouton de déploiement.
 * - Mobile : le logo ouvre le même panneau en tiroir.
 * - Un seul accès à la recherche ; les fonctions proches sont regroupées sous un titre.
 */
export default function SideRail({ items, panel, z }: { items: RailItem[]; panel: string | null; z?: number }) {
  const open = useApp((s) => s.railOpen); const setOpen = useApp((s) => s.setRailOpen); const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); (document.activeElement as HTMLElement | null)?.blur(); } };
    const d = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('keydown', k, true); window.addEventListener('pointerdown', d, true);
    return () => { window.removeEventListener('keydown', k, true); window.removeEventListener('pointerdown', d, true); };
  }, [open, setOpen]);
  const nav = (e: React.KeyboardEvent) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const bs = [...(box.current?.querySelectorAll<HTMLButtonElement>('button[data-rail]') || [])]; if (!bs.length) return;
    const i = bs.indexOf(document.activeElement as HTMLButtonElement); e.preventDefault();
    bs[e.key === 'Home' ? 0 : e.key === 'End' ? bs.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length]?.focus();
  };
  let last = '';
  return (
    <>
      {open && <div className="fixed inset-0 z-[29] md:hidden" style={{ background: 'rgba(0,0,0,.45)' }} aria-hidden />}
      <nav ref={box} aria-label="Outils" onKeyDown={nav} className={`rail fixed z-30 ${open ? 'rail-open' : 'max-md:hidden'}`} style={z ? { zIndex: z } : undefined}>
        <div id="rail-panel" className="rail-panel overflow-y-auto no-scrollbar rounded-3xl p-1.5 flex flex-col">
          <button data-rail onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="rail-panel" title={open ? 'Réduire la barre d’outils' : 'Déployer la barre d’outils'} aria-label={open ? 'Réduire la barre d’outils' : 'Déployer la barre d’outils'} className="rail-item rail-toggle flex items-center gap-3 rounded-2xl shrink-0 text-left">
            <span className="rail-ic shrink-0 flex items-center justify-center">{open ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}</span>
            <span className="rail-label text-[12.5px] leading-none whitespace-nowrap pr-3 font-semibold">Outils</span>
          </button>
          {items.map((it) => {
            const head = it.g !== last; last = it.g; const on = it.on ?? (!!it.p && it.p === panel);
            return (
              <div key={it.l} className="contents">
                {head && <div className="rail-sep" role="presentation"><span className="rail-gl">{it.g}</span></div>}
                <button data-rail onClick={(e) => { it.f(); (e.currentTarget as HTMLElement).blur(); }} title={it.l} aria-label={it.l} aria-current={on ? 'page' : undefined} className={`rail-item flex items-center gap-3 rounded-2xl shrink-0 text-left ${on ? 'rail-on' : ''}`}>
                  <span className="rail-ic shrink-0 flex items-center justify-center"><it.i size={18} /></span>
                  <span className="rail-label text-[12.5px] leading-none whitespace-nowrap pr-3">{short(it.l)}</span>
                </button>
              </div>);
          })}
        </div>
      </nav>
    </>
  );
}
