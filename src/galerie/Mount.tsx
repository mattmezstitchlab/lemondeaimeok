import { useEffect } from 'react';
import Galerie from './Galerie';
import { useApp } from '../lib/store';

/**
 * La galerie vit à l'intérieur de l'application, pas à côté : elle a besoin
 * du store réel pour monter les vrais composants. Ce point d'entrée ne fait
 * plus qu'une chose : charger le monde réel avant de le photographier.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * CE QUI ÉTAIT FAUX, ET POURQUOI PLUS RIEN NE RÉPONDAIT
 *
 * La version précédente voulait rendre l'application inerte sous la galerie :
 *
 *     const app = document.getElementById('root')?.firstElementChild;
 *     app.setAttribute('inert', '');            // ← la galerie elle-même
 *
 * Or la galerie n'est pas posée SUR l'application : elle la REMPLACE dans
 * `#root`. `firstElementChild` n'est donc pas l'application — c'est le
 * conteneur de la galerie. Elle se rendait elle-même `inert`.
 *
 * Un sous-arbre `inert` ne reçoit plus aucun geste : pas de clic, pas de
 * survol, pas de défilement à la molette ni au doigt. C'est exactement ce qui
 * a été observé — rien ne s'ouvrait, rien ne défilait — alors que le DOM était
 * correct, les `onClick` câblés et le conteneur déclaré `overflow-y-auto`.
 * Le symptôme était spectaculaire, la cause tenait en une ligne.
 *
 * Il n'y a rien à rendre inerte : quand la galerie est montée, l'application
 * n'existe pas dans le document. On ne touche donc plus à `inert`, et on ne
 * verrouille plus le défilement du document — la galerie a son propre
 * conteneur défilant, `body { overflow: hidden }` est déjà la règle globale.
 * ─────────────────────────────────────────────────────────────────────────
 */
export default function Mount() {
  /* `init()` est appelé par App.tsx. La galerie remplace App : elle doit donc
     charger le monde réel elle-même, sinon elle examinerait des réglages par
     défaut et croirait les avoir restaurés. */
  useEffect(() => { void useApp.getState().init(); }, []);

  useEffect(() => {
    /* Ceinture et bretelles : si un `inert` traîne sur le conteneur (état
       laissé par une version précédente, ou par un composant qui a mal
       désigné ses voisins), on le retire. La galerie doit rester le seul
       endroit où l'on clique. */
    const retirer = () => {
      const root = document.getElementById('root');
      root?.removeAttribute('inert');
      root?.firstElementChild?.removeAttribute('inert');
    };
    retirer();
    return () => {
      /* Aucun écran ne doit rester ouvert après la galerie. */
      const s = useApp.getState();
      if (s.panel) useApp.setState({ panel: null });
    };
  }, []);
  return <Galerie />;
}
