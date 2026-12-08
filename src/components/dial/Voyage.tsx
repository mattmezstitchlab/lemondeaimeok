/**
 * CADRAN — naviguer dans le temps
 * ------------------------------
 * Le défaut d'origine : un curseur horizontal de ±30 crans et deux gros
 * boutons occupaient le bas de l'écran en permanence, pour un geste
 * occasionnel. Le brief demande une navigation **contextuelle**, accessible
 * depuis le cadran, qui n'occupe plus l'écran quand on n'en a pas besoin.
 *
 * Trois principes :
 *
 *   1. Le temps avance d'un cran à la fois, avec `stepFocus` — la fonction du
 *      moteur, celle qui sait ce qu'est « le jour suivant » autour d'un
 *      changement d'heure. Aucun calcul de date n'est refait ici.
 *   2. Le présent est à un clic, toujours, et il est nommé.
 *   3. Passé et futur restent accessibles : on ne cache jamais le temps.
 *
 * Ce contrôle est replié par défaut. Il s'ouvre depuis la pastille de
 * dimension au centre du cadran, ou par le bouton ci-dessous.
 */

import { useApp } from '../../lib/store';
import { SCALES, stepFocus } from '../../lib/scales';
import { fmtTime, parts } from '../../lib/tz';
import { t } from '../../lib/i18n';

export default function Voyage({ compact }: { compact: boolean }) {
  const follow = useApp((s) => s.follow);
  const zoomTarget = useApp((s) => s.zoomTarget);
  const focus = useApp((s) => s.focus);
  const st = useApp((s) => s.settings);
  const A = useApp.getState;

  const scale = Math.round(zoomTarget);
  const SC = SCALES[scale];
  const ref = follow ? Date.now() : focus;
  const step = (dir: number) => A().setFocus(stepFocus(scale, ref, dir, st.tz));
  const q = parts(ref, st.tz);
  const z = (n: number) => String(n).padStart(2, '0');
  const repere = scale >= 9 ? '—' : `${z(q.d)}/${z(q.m)}/${z(q.y % 100)}`;

  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={t('Naviguer dans le temps')}>
      <button className="btn-round" onClick={() => step(-1)} aria-label={`${t('Précédent')} · ${SC?.label || ''}`}
        style={{ width: compact ? 34 : 38, height: compact ? 34 : 38 }}>
        <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 18l-6-6 6-6" /></svg>
      </button>

      <span className="tabular-nums" style={{ fontSize: compact ? 10.5 : 12, color: follow ? 'var(--dim)' : 'var(--fg)', minWidth: compact ? 54 : 64, textAlign: 'center', letterSpacing: '.06em' }}>
        {follow ? t('Maintenant') : repere}
      </span>

      <button className="btn-round" onClick={() => step(1)} aria-label={`${t('Suivant')} · ${SC?.label || ''}`}
        style={{ width: compact ? 34 : 38, height: compact ? 34 : 38 }}>
        <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 18l6-6-6-6" /></svg>
      </button>

      {/* Le présent n'est jamais loin : un seul clic, qu'on soit passé, futur ou en train d'observer. */}
      <button
        onClick={() => A().goNow()}
        className="chip"
        aria-pressed={follow}
        aria-label={t('Revenir au moment présent')}
        title={follow ? t('Vous êtes au présent') : `${t('Revenir au moment présent')} · ${fmtTime(Date.now(), st.tz, st.hour12)}`}
        style={{
          fontSize: compact ? 9.5 : 10.5, letterSpacing: '.12em', textTransform: 'uppercase',
          padding: compact ? '.2rem .5rem' : '.26rem .68rem',
          borderColor: follow ? 'var(--faint)' : 'var(--glow)',
          color: follow ? 'var(--dim)' : 'var(--fg)',
          background: follow ? 'transparent' : 'color-mix(in srgb, var(--accent) 28%, transparent)',
          fontWeight: follow ? 500 : 700,
        }}
      >
        {follow ? '● ' : '◐ '}{t('Présent')}
      </button>
    </div>
  );
}
