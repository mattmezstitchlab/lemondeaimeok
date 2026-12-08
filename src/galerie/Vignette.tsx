import { useEffect, useState } from 'react';
import { X, Maximize2 } from 'lucide-react';
import { ECRANS, STATUTS } from '../lib/gallery';
import Scene from './Scene';
import { abonner, setVignette } from './vignetteDriver';

/**
 * L'aperçu agrandi : une seule surface lourde à la fois, à sa taille réelle.
 * Elle est montée dans un portail au-dessus de tout, avec son propre piège à
 * clavier : Échap ferme l'aperçu, jamais l'application.
 */
export default function Vignette() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => abonner(setId), []);

  useEffect(() => {
    if (!id) return;
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); e.stopPropagation();
      setVignette(null);
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [id]);

  if (!id) return null;
  const ecran = ECRANS.find((e) => e.scene === id);
  const s = ecran ? STATUTS[ecran.statut] : null;

  return (
    <div className="fixed inset-0 z-[200] flex flex-col" style={{ background: 'var(--bg)' }} role="dialog" aria-label={ecran ? `Aperçu · ${ecran.nom}` : 'Aperçu'}>
      <div className="flex items-center gap-2 px-3 sm:px-5 py-2.5 border-b flex-wrap" style={{ borderColor: 'var(--faint)', background: 'color-mix(in srgb, var(--bg) 94%, transparent)' }}>
        <Maximize2 size={15} style={{ color: 'var(--dim)' }} />
        <span className="serif text-[1.05rem] leading-tight">{ecran?.nom ?? 'Aperçu'}</span>
        {s && <span className="chip !px-2 !py-0.5 text-[0.74rem]" style={{ color: s.color, borderColor: `${s.color}55` }}>{s.court}</span>}
        <span className="text-[0.78rem] hidden sm:inline" style={{ color: 'var(--dim)' }}>{ecran?.fiche.composant}</span>
        <span className="ml-auto text-[0.78rem] hidden md:inline" style={{ color: 'var(--dim)' }}>Échap ferme l’aperçu et rend le monde réel</span>
        <button className="btn-ghost !px-3 !py-1.5 inline-flex items-center gap-1.5" onClick={() => setVignette(null)}><X size={14} />Fermer</button>
      </div>
      <div className="flex-1 min-h-0 overflow-hidden relative">
        <Scene id={id as never} interactive />
      </div>
    </div>
  );
}

export type Action = 'ouvrir' | 'examiner' | 'monter' | 'replacer';
