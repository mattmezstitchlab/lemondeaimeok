/**
 * CADRAN — le sélecteur de dimension temporelle
 * ---------------------------------------------
 * Dix dimensions, les mêmes que le moteur, disposées en anneau autour du
 * centre. C'est le geste demandé : la dimension active répond d'un clic,
 * sans qu'une barre de dix crans occupe l'écran en permanence.
 *
 * Trois registres de lecture, qui ne créent aucune dimension :
 *   · le temps court     — seconde, minute, heure
 *   · le temps raconté   — jour, semaine, mois, saison, année
 *   · le temps d'une vie — décennie, vie
 *
 * Deux formes de lecture au même endroit :
 *   · des pastilles nommées, sur deux rayons alternés, pour que dix libellés
 *     tiennent dans le disque sans se chevaucher ;
 *   · un repère central qui dit où l'on est : présent (plein) ou observation
 *     d'une autre époque (creux). On ne confond jamais les deux.
 */

import { useApp } from '../../lib/store';
import { SCALES } from '../../lib/scales';
import { t } from '../../lib/i18n';
import { arcD, pt } from '../../lib/geo';

const R_IN = 26;    // le repère central garde sa place
const R_A = 68;     // premier rayon de pastilles
const R_B = 102;    // second rayon, décalé d'un demi-pas
const R_OUT = 128;  // bord du sélecteur

const SCOPE: { id: string; label: string; ids: number[] }[] = [
  { id: 'fin', label: 'Court', ids: [0, 1, 2] },
  { id: 'recit', label: 'Raconté', ids: [3, 4, 5, 6, 7] },
  { id: 'vie', label: 'Une vie', ids: [8, 9] },
];

export default function Selecteur({ scale, onPick, onClose }: {
  scale: number; onPick: (z: number) => void; onClose: () => void;
}) {
  const follow = useApp((s) => s.follow);
  const cur = Math.round(scale);
  const total = SCALES.length;

  /* Chaque dimension occupe l'angle de sa place dans le tour : les dix
     dimensions se suivent sans trou, comme dans le moteur. */
  const angleOf = (id: number) => ((id + 0.5) / total) * 360;

  /* L'alternance des rayons évite que deux pastilles voisines se touchent. */
  const rayonOf = (id: number) => (id % 2 === 0 ? R_A : R_B);

  return (
    <g role="dialog" aria-label={t('Choisir une dimension de temps')}>
      {/* fond : fermer d'un clic n'importe où */}
      <circle r={170} fill="var(--bg)" fillOpacity={0.985} onClick={onClose} style={{ cursor: 'pointer' }} />

      {/* les trois registres, en bandes de fond — elles ne nomment rien,
          elles séparent. Le nom est écrit une seule fois, dans la pastille. */}
      {SCOPE.map((sec) => {
        const a0 = (Math.min(...sec.ids) / total) * 360;
        const a1 = ((Math.max(...sec.ids) + 1) / total) * 360;
        const on = sec.ids.includes(cur);
        return (
          <path key={sec.id} d={arcD(R_OUT, a0 + 1.2, a1 - 1.2)} fill="none"
            stroke={on ? 'var(--glow)' : 'var(--fg)'} strokeOpacity={on ? 0.85 : 0.16}
            strokeWidth={on ? 2.4 : 1} strokeLinecap="round" pointerEvents="none" />
        );
      })}

      {/* le repère central : présent ou observé. Jamais les deux à la fois. */}
      <g pointerEvents="none">
        <circle r={R_IN} fill={follow ? 'var(--accent)' : 'transparent'}
          stroke={follow ? 'transparent' : 'var(--glow)'} strokeWidth={1.6}
          strokeDasharray={follow ? undefined : '3 4'} />
        <text textAnchor="middle" y={-2} fontSize={8.5} fill={follow ? '#fff' : 'var(--glow)'}
          style={{ fontFamily: 'var(--font-sans)', fontWeight: 700, letterSpacing: '.1em' }}>
          {follow ? 'PRÉSENT' : 'OBSERVÉ'}
        </text>
        <text textAnchor="middle" y={9} fontSize={8} fill={follow ? 'rgba(255,255,255,.85)' : 'var(--dim)'}
          style={{ fontFamily: 'var(--font-sans)' }}>{follow ? '●' : '◐'}</text>
      </g>

      {/* les dix dimensions, les mêmes que SCALES — aucun ajout */}
      {SCALES.map((sc) => {
        const a = angleOf(sc.id);
        const r = rayonOf(sc.id);
        const q = pt(r, a);
        const on = cur === sc.id;
        const w = sc.label.length * 6.6 + 20;
        return (
          <g key={sc.id} role="option" aria-selected={on} tabIndex={0}
            aria-label={`${sc.label}${on ? ' — dimension active' : ''}`}
            transform={`translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`}
            style={{ cursor: 'pointer' }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onPick(sc.id); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onPick(sc.id); } }}>
            <rect x={-w / 2} y={-9.5} width={w} height={19} rx={9.5}
              fill={on ? 'var(--fg)' : 'var(--bg)'} fillOpacity={on ? 0.96 : 0.9}
              stroke={on ? 'transparent' : 'var(--faint)'} strokeWidth={1} />
            <text textAnchor="middle" dominantBaseline="central" y={0.4} fontSize={9.6}
              fill={on ? 'var(--ink)' : 'var(--fg)'}
              style={{ fontFamily: 'var(--font-sans)', fontWeight: on ? 700 : 500, letterSpacing: '.04em' }}>
              {sc.label}
            </text>
          </g>
        );
      })}

      {/* Les registres, nommés au bord du secteur qui les contient — une seule
          fois chacun, à un rayon où rien ne peut les recouvrir. */}
      {SCOPE.map((sec) => {
        const a = (((Math.min(...sec.ids) + Math.max(...sec.ids) + 1) / 2) / total) * 360;
        const q = pt(R_OUT + 13, a);
        return (
          <text key={`l-${sec.id}`} x={q.x.toFixed(1)} y={q.y.toFixed(1)} textAnchor="middle" dominantBaseline="central"
            fontSize={7.2} fill="var(--dim)" opacity={0.85} pointerEvents="none"
            style={{ fontFamily: 'var(--font-sans)', letterSpacing: '.1em', textTransform: 'uppercase' }}>
            {sec.label}
          </text>
        );
      })}
    </g>
  );
}
