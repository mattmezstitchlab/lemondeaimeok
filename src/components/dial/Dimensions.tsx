/**
 * CADRAN — les dix dimensions, en accès direct
 * --------------------------------------------
 * La barre permanente de dix crans occupait le bas de l'écran en permanence.
 * Le brief demande qu'elle n'encombre plus.
 *
 * Mais on ne supprime pas une fonctionnalité sous prétexte de simplification
 * graphique : les dix dimensions restent **toutes** présentes, nommées, et
 * actionnables d'un seul clic, depuis le cadran lui-même. Elles vivent dans
 * la barre d'échelle du disque — une ligne, repliée sous 560 px, où le
 * sélecteur circulaire prend le relais.
 *
 * Aucune dimension n'est ajoutée ni retirée : ce sont celles de `SCALES`.
 */

import { useApp } from '../../lib/store';
import { SCALES } from '../../lib/scales';
import { t } from '../../lib/i18n';

export default function Dimensions({ scale, compact }: { scale: number; compact: boolean }) {
  const setZoomTarget = useApp((s) => s.setZoomTarget);
  const cur = Math.round(scale);

  return (
    <div
      role="group"
      aria-label={t('Dimension de temps')}
      className="flex items-center justify-center"
      style={{ gap: 2, flexWrap: 'nowrap' }}
    >
      {SCALES.map((sc) => {
        const on = cur === sc.id;
        return (
          <button
            key={sc.id}
            type="button"
            onClick={() => setZoomTarget(sc.id)}
            aria-pressed={on}
            aria-label={`${sc.label}${on ? ' — dimension active' : ''}`}
            title={sc.label}
            style={{
              fontSize: compact ? 8.5 : 10,
              letterSpacing: '.06em',
              textTransform: 'uppercase',
              fontWeight: on ? 700 : 500,
              padding: compact ? '3px 4px' : '4px 8px',
              borderRadius: 999,
              border: `1px solid ${on ? 'var(--glow)' : 'transparent'}`,
              background: on ? 'var(--fg)' : 'transparent',
              color: on ? 'var(--ink)' : 'var(--dim)',
              whiteSpace: 'nowrap',
              transition: 'color .15s, background .15s',
            }}
          >
            {sc.label}
          </button>
        );
      })}
    </div>
  );
}
