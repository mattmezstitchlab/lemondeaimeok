/**
 * CADRAN — la légende des anneaux, répartie dans l'espace radial
 * -------------------------------------------------------------
 * Défaut d'origine : les libellés des catégories s'empilaient verticalement
 * au même angle, au-dessus du centre — quatre lignes de texte à l'endroit
 * même où l'on doit lire l'heure. Et quand l'anneau était mince, il ne
 * restait qu'une icône : une catégorie qu'on ne pouvait pas nommer.
 *
 * Ici, chaque nom est posé **à la distance même de son anneau**, sur l'axe
 * de six heures. La position du nom est donc sa signification : plus le
 * texte est loin du centre, plus l'anneau est extérieur. Rien n'est empilé
 * au hasard, rien ne recouvre l'horloge.
 *
 * Chaque nom est cliquable et met son anneau en avant (`setSelRing`).
 * Les catégories ne sont pas inventées : elles viennent de `settings.rings`
 * et de `ringMeta`.
 */

import { useApp, wedOn } from '../../lib/store';
import { ringMeta } from '../../lib/defaults';
import type { RingId } from '../../lib/types';
import type { RingBox } from '../../lib/geo';
import { GLYPH } from '../Dial';

export default function Legende({ boxes, sel, compact }: {
  boxes: RingBox[];
  sel: RingId | null;
  compact: boolean;
}) {
  const setSelRing = useApp((s) => s.setSelRing);
  const wedding = useApp((s) => wedOn(s.settings));
  const data = boxes.filter((b) => b.kind === 'data');
  if (!data.length) return null;


  /* Les anneaux de données sont serrés : sur téléphone, deux noms voisins sur
     le même axe se recouvrent et il n'en reste qu'un. On les décale donc en
     alternance à gauche et à droite de l'axe de six heures. La distance au
     centre reste celle de l'anneau, qui continue de dire ce que le nom veut
     dire ; seule la horizontale change, par une constante de respiration. */
  const écart = compact ? 86 : 72;
  const lignes = data.map((b, i) => {
    const meta = ringMeta(b.id, wedding);
    const lab = (meta?.label || b.id).toUpperCase();
    const fs = compact ? 15 : 18;
    const w = fs * 2.5 + lab.length * fs * 0.64 + fs * 0.8;
    const h = fs * 1.44;
    return { b, meta, lab, fs, w, h, x: (i % 2 === 0 ? -1 : 1) * écart, y: b.r };
  });

  /* Deux noms de suite ne doivent jamais se toucher verticalement. On les
     écarte du minimum nécessaire, sans jamais changer l'ordre. */
  const MIN = compact ? 25 : 31;
  const tri = [...lignes].sort((a, b) => a.y - b.y);
  for (let k = 1; k < tri.length; k++) {
    const d = tri[k].y - tri[k - 1].y;
    if (d < MIN) tri[k].y = tri[k - 1].y + MIN;
  }

  return (
    <g role="group" aria-label="Anneaux visibles">
      {lignes.map(({ b, meta, lab, fs, w, h, x, y }) => {
        const actif = b.id === sel;
        return (
          <g key={b.id} role="button" tabIndex={0} aria-pressed={actif}
            aria-label={`${meta?.label || b.id} : ${actif ? 'réduire' : 'mettre en avant'} l’anneau`}
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
            style={{ cursor: 'pointer' }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); setSelRing(actif ? null : b.id); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setSelRing(actif ? null : b.id); } }}>
            <title>{meta?.hint || meta?.label}</title>
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2}
              fill="var(--bg)" fillOpacity={0.82}
              stroke={actif ? 'var(--glow)' : 'var(--faint)'} strokeWidth={actif ? 1 : 0.7} />
            <g transform={`translate(${-w / 2 + fs * 1.2} 0) scale(${fs / 30}) translate(-12 -12)`}
              fill="none" stroke={actif ? 'var(--glow)' : 'var(--fg)'} strokeOpacity={actif ? 1 : 0.8}
              strokeWidth={2.7} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
              <path d={GLYPH[b.id] || GLYPH.moments} />
            </g>
            <text x={fs * 1.0} textAnchor="middle" dominantBaseline="central" y={0.3} fontSize={fs}
              fill={actif ? 'var(--glow)' : 'var(--dim)'} pointerEvents="none"
              style={{ fontFamily: 'var(--font-sans)', fontWeight: actif ? 700 : 500, letterSpacing: '.1em' }}>
              {lab}
            </text>
          </g>
        );
      })}
    </g>
  );
}
