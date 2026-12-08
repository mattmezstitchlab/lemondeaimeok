import { useEffect } from 'react';
import Galerie from './Galerie';
import { useApp } from '../lib/store';

/**
 * La galerie vit à l'intérieur de l'application, pas à côté : elle a besoin
 * du store réel pour monter les vrais composants. Ce point d'entrée se charge
 * de deux choses et de deux seulement :
 *
 *  1. ne pas laisser l'application peindre le cadran sous la galerie ;
 *  2. rendre l'application inerte pendant l'examen (les surfaces plein écran
 *     posent `inert` sur leurs voisins ; on ne veut pas que la galerie hérite
 *     de cet état).
 */
export default function Mount() {
  /* `init()` est appelé par App.tsx. La galerie remplace App : elle doit donc
     charger le monde réel elle-même, sinon elle examinerait des réglages par
     défaut et croirait les avoir restaurés. */
  useEffect(() => { void useApp.getState().init(); }, []);

  useEffect(() => {
    const root = document.getElementById('root');
    const app = root?.firstElementChild as HTMLElement | null;
    if (app) app.setAttribute('inert', '');
    document.body.style.overflow = 'hidden';
    return () => {
      app?.removeAttribute('inert');
      document.body.style.overflow = '';
      /* Ceinture et bretelles : si un drapeau a survécu à un démontage,
         on le retire. Aucun écran ne doit rester ouvert après la galerie. */
      const s = useApp.getState();
      if (s.panel) useApp.setState({ panel: null });
    };
  }, []);
  return <Galerie />;
}
