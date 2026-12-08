/**
 * HORS LOGE — API shim de prévisualisation (LOCAL UNIQUEMENT)
 * ------------------------------------------------------------
 * L'application d'origine dépend d'un backend serverless Supabase (`/api/*`)
 * déployé sur Vercel/Netlify. Ce shim remplace ce backend *le temps d'un
 * aperçu local* : il répond aux mêmes routes avec les mêmes formes de JSON,
 * en mémoire, sans aucune base de données.
 *
 * Ce fichier n'est PAS exécuté par HORS LOGE en production. Il n'est chargé
 * que par `preview/dev.mjs` (serveur Vite + middleware) et sert de filet :
 * si une route n'est pas couverte (share, minisite, preview, ride, forever,
 * space, upload), on renvoie une erreur explicite 501 au lieu d'un crash.
 *
 * Aucune donnée du dépôt original n'est modifiée : rien n'est écrit sur disque.
 */

const DEMO_TEMPLATE = {
  people: [
    { key: 'me', name: 'Moi', color: '#3f6df0' },
    { key: 'p_lea', name: 'Léa', color: '#f0abfc', role: 'Amie', space: 's_amis' },
    { key: 'p_tom', name: 'Tom', color: '#7dd3fc', role: 'Ami', space: 's_amis' },
    { key: 'p_ines', name: 'Inès', color: '#86efac', role: 'Sœur', space: 's_famille' },
  ],
  spaces: [
    { key: 's_amis', name: 'Les amis', kind: 'amis', members: ['me', 'p_lea', 'p_tom'] },
    { key: 's_famille', name: 'La famille', kind: 'famille', members: ['me', 'p_ines'] },
  ],
  moments: [
    { key: 'm_rituel', at: '07:30', day: 0, dur: 30, title: 'Rituel du matin', category: 'moment', important: true, recurrence: { freq: 'daily', interval: 1 } },
    { key: 'm_marche', at: '08:15', day: 0, dur: 45, title: 'Marche · parc de la Tête d’Or', category: 'moment', location: 'Parc de la Tête d’Or, Lyon' },
    { key: 'm_atelier', at: '10:00', day: 0, dur: 120, title: 'Atelier · Le temps comme espace', category: 'projet', project: 'HORS LOGE' },
    { key: 'm_dejeuner', at: '13:00', day: 0, dur: 60, title: 'Déjeuner avec Léa', category: 'moment', participants: [{ person: 'p_lea', perm: 'collab', rsvp: 'accepted' }] },
    { key: 'm_repet', at: '15:00', day: 1, dur: 90, title: 'Répétition des vœux', category: 'moment', participants: [{ person: 'p_tom', perm: 'read', rsvp: 'pending' }] },
    { key: 'm_essai', at: '18:00', day: 1, dur: 60, title: 'Essayage', category: 'evenement', location: 'Lyon 2ᵉ' },
    { key: 'm_famille', at: '12:30', day: 2, dur: 120, title: 'Déjeuner de famille', category: 'evenement', participants: [{ person: 'p_ines', perm: 'collab', rsvp: 'accepted' }] },
    { key: 'm_livre', at: '21:00', day: 2, dur: 60, title: 'Écrire le chapitre « mémoire »', category: 'projet', project: 'HORS LOGE' },
  ],
  links: [
    { from: 'm_rituel', to: 'm_marche', minGap: 0, tight: true },
    { from: 'm_marche', to: 'm_atelier', minGap: 15, tight: false },
    { from: 'm_atelier', to: 'm_dejeuner', minGap: 10, tight: true },
  ],
};

const workspaceKey = (id) => String(id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80);

export function apiShim() {
  /** @type {Map<string, any>} */
  const workspaces = new Map();

  const seedFor = (id) => {
    const now = Date.now();
    return {
      id,
      settings: null,
      demo_seeded: false, // comme en production : le template est proposé une seule fois
      updatedAt: now,
      people: [],
      moments: [],
      links: [],
      history: [],
      seededAt: now,
    };
  };

  const send = (res, status, body) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(body));
  };

  const readJson = (req) =>
    new Promise((resolve, reject) => {
      let raw = '';
      req.on('data', (c) => {
        raw += c;
        if (raw.length > 32 * 1024 * 1024) reject(new Error('payload too large'));
      });
      req.on('end', () => {
        try {
          resolve(raw ? JSON.parse(raw) : {});
        } catch (e) {
          reject(e);
        }
      });
      req.on('error', reject);
    });

  return async function handleApi(req, res, next) {
    const url = new URL(req.url || '/', 'http://localhost');
    if (!url.pathname.startsWith('/api/')) return next();

    // CORS : même origine en dev, mais on reste tolérant comme l'API d'origine.
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      return res.end();
    }

    const route = url.pathname.replace(/\/+$/, '');

    try {
      /* ---------------- /api/workspace : le cœur (localStorage ↔ mémoire) ---------------- */
      if (route === '/api/workspace') {
        const idRaw = req.method === 'GET' || req.method === 'DELETE' ? url.searchParams.get('id') : undefined;
        let body = null;
        if (req.method === 'POST') body = await readJson(req);
        const id = workspaceKey(idRaw || body?.id);
        if (!id || id.length < 8) return send(res, 400, { error: 'Identifiant invalide' });

        if (req.method === 'GET') {
          let ws = workspaces.get(id);
          if (!ws) {
            ws = seedFor(id);
            workspaces.set(id, ws);
          }
          const template = !ws.demo_seeded || url.searchParams.get('template') ? DEMO_TEMPLATE : null;
          return send(res, 200, {
            seeded: !!ws.demo_seeded,
            template,
            settings: ws.settings,
            updatedAt: ws.updatedAt,
            people: ws.people,
            moments: ws.moments,
            links: ws.links,
            history: ws.history,
          });
        }

        if (req.method === 'POST') {
          let ws = workspaces.get(id);
          if (!ws) ws = seedFor(id);
          const { settings, people = [], moments = [], links = [], history = [], seeded } = body || {};
          ws.settings = settings ?? null;
          if (seeded !== undefined) ws.demo_seeded = !!seeded;
          ws.people = people;
          ws.moments = moments;
          ws.links = links;
          const known = new Set((ws.history || []).map((h) => h.id));
          for (const h of history) if (!known.has(h.id)) ws.history.push(h);
          ws.updatedAt = Date.now();
          workspaces.set(id, ws);
          return send(res, 200, { ok: true, updatedAt: ws.updatedAt });
        }

        if (req.method === 'DELETE') {
          workspaces.delete(id);
          return send(res, 200, { ok: true });
        }
        return send(res, 405, { error: 'Method not allowed' });
      }

      /* ---------------- /api/share : partage d'un moment ---------------- */
      if (route === '/api/share') {
        return send(res, 501, {
          error:
            'Partage indisponible dans l’aperçu local : cette fonction dépend du backend Supabase d’origine (api/share.js).',
        });
      }

      /* ---------------- Routes secondaires : réponses explicites ---------------- */
      const known = new Set(['/api/space', '/api/minisite', '/api/preview', '/api/ride', '/api/forever', '/api/upload']);
      if (known.has(route)) {
        return send(res, 501, {
          error: `Route ${route} non couverte par l’aperçu local (backend Supabase d’origine).`,
        });
      }

      return send(res, 404, { error: `Route inconnue : ${route}` });
    } catch (e) {
      return send(res, 500, { error: e?.message || String(e) });
    }
  };
}
