# HORS LOGE — Le moteur du temps

> *Le temps n’est plus une mesure. C’est un espace.*  
> Horloge universelle, causalité, mémoire et temps partagé.

**HORS LOGE** est une expérience interactive qui reconfigure notre rapport au temps.  
Ce n’est pas un calendrier. Ce n’est pas un agenda. C’est un espace dans lequel on se déplace, on place des moments, on tisse des relations, on se souvient et on partage.

La bande-son porte le nom **LE MONDE AIME**.

## Philosophie (AIME)

- **Simplicité** dans l’expérience, **complexité** dans le moteur.
- **Évidence** : le cadran est le geste principal.
- **Causalité** : chaque élément a une source unique et des relations.
- **Émotion** et **intemporalité**.
- **Utilité réelle** : chaque interaction a une raison d’exister.
- La technologie sert l’œuvre, elle ne la précède pas.

## Architecture

- **Cadran universel** : navigation continue des secondes à la vie (SECOND → LIFE).
- **Anneaux** : Moments, Projets, Événements, Personnes, Déplacement…
- **Mémoire vivante** et historique des modifications.
- **Monde** : carte intégrée, lieux, trajets, présence.
- **Bande-son** : cues temporels, playlists, ambiances, interventions live.
- **Univers** : Vie / Mariage (avec Dream, Forever, capsules, livre…).
- **Création naturelle** : barre de commande + NLP (« Rendez-vous vendredi à 14 heures »).
- **Partage et synchronisation** (espaces, propositions, comptes).

## Stack

- React 19 + TypeScript + Vite
- Zustand (état)
- Tailwind CSS 4 + Framer Motion
- Supabase (sync optionnelle)
- Design system multi-thèmes (Horlogerie, Astronomique, Minimaliste, Organique…)

## Démarrage

```bash
npm install
npm run dev
```

## Principes de contribution

1. Préserver la métaphore du temps-espace.
2. Ne jamais dupliquer une information.
3. Rendre les conséquences d’une modification visibles et humaines.
4. Privilégier le geste direct sur le cadran.
5. Garder la complexité dans le moteur.

---

*Une identité. Tout est lié.*  
*La complexité dans le moteur. La simplicité dans l’expérience. L’émotion dans la création.*


## Déploiement

```bash
npm install
npm run build
```

Le dossier `dist/` contient le site statique prêt à être déployé (Vercel, Netlify, Cloudflare Pages, etc.).

Variables d’environnement éventuelles (Supabase) : voir `src/lib/supabase.ts`.


### Déploiement rapide

- **Vercel** : le fichier `vercel.json` est déjà configuré. Connecte le repo ou uploade le dossier.
- **Netlify** : le fichier `netlify.toml` est déjà configuré. Même chose.

Dans les deux cas, la commande de build est `npm run build` et le dossier de sortie est `dist`.
