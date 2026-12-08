/**
 * Pilote de vignette — le contrat entre la galerie et l'aperçu agrandi.
 *
 * Pourquoi ce fichier existe : les surfaces plein écran de l'application
 * (THE WORLD, Jour J, DREAM…) se placent en `position: fixed` sur la fenêtre.
 * Dans une grille de vignettes, elles recouvriraient tout. On ne peut pas
 * réécrire leur CSS sans toucher à l'application — ce qu'on s'interdit.
 *
 * La solution ne touche pas aux composants : on OUVRE la surface dans un
 * panneau d'aperçu plein écran, à sa taille réelle, et on laisse les vrais
 * boutons fonctionner. C'est la même chose que de cliquer sur l'écran réel —
 * à la différence qu'à la fermeture tout revient.
 */

type Abonné = (scene: string | null) => void;

let scene: string | null = null;
const abonnes = new Set<Abonné>();

export function setVignette(s: string | null): void {
  scene = s;
  abonnes.forEach((f) => f(scene));
}

export function getVignette(): string | null { return scene; }

export function abonner(f: Abonné): () => void {
  abonnes.add(f);
  f(scene);
  return () => { abonnes.delete(f); };
}
