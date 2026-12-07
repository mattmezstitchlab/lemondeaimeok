import crypto from 'node:crypto';
import supabase from './db-client.js';

const cors = (res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
};
const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
const newCode = () => Array.from(crypto.randomBytes(10), (b) => ALPHA[b % ALPHA.length]).join('');

async function authorize(req, wid) {
  if (!wid || typeof wid !== 'string' || wid.length < 8 || wid.length > 80 || !/^[A-Za-z0-9_-]+$/.test(wid)) return 400;
  if (wid.startsWith('u_')) {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!token) return 401;
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user || 'u_' + data.user.id !== wid) return 401;
  }
  return 0;
}

/* Liste blanche stricte : aucun budget, contrat, coordonnée, note ou tâche ne peut être stocké. */
const S = (v, n) => String(v ?? '').replace(/[<>]/g, '').slice(0, n);
const N = (v) => (Number.isFinite(+v) ? +v : 0);
const COLOR = (c) => (/^#[0-9a-fA-F]{6}$/.test(c || '') ? c : '#a5b4fc');
const URLOK = (u) => (typeof u === 'string' && /^(\/|https:\/\/)/.test(u) && u.length < 400 ? u : undefined);
const A = (a, n, m) => (Array.isArray(a) ? a.slice(0, n).map((x) => S(x, m)) : []);
const RINGS = ['moments', 'providers', 'travel'];
const KINDS = ['couple', 'family', 'witness', 'guest', 'provider'];

function clean(s) {
  const people = (s.people || []).slice(0, 300).map((p) => ({ id: S(p.id, 40), name: S(p.name, 60), color: COLOR(p.color), kind: KINDS.includes(p.kind) ? p.kind : 'guest', group: S(p.group, 40), photo: URLOK(p.photo), role: S(p.role, 80) }));
  const ids = new Set(people.map((p) => p.id));
  return {
    v: 1, names: [S(s.names?.[0], 40), S(s.names?.[1], 40)], date: N(s.date), tz: S(s.tz, 60), hour12: !!s.hour12, demo: !!s.demo, place: S(s.place, 100),
    loc: { name: S(s.loc?.name, 100), lat: N(s.loc?.lat), lng: N(s.loc?.lng) },
    venues: (s.venues || []).slice(0, 30).map((v) => ({ id: S(v.id, 40), name: S(v.name, 100), kind: S(v.kind, 80), cat: S(v.cat, 20), address: S(v.address, 160), lat: N(v.lat), lng: N(v.lng), color: COLOR(v.color), photo: URLOK(v.photo), capacity: N(v.capacity) })),
    groups: (s.groups || []).slice(0, 12).map((g) => ({ id: S(g.id, 40), name: S(g.name, 60), color: COLOR(g.color) })),
    equipment: (s.equipment || []).slice(0, 30).map((e) => ({ id: S(e.id, 40), name: S(e.name, 80) })),
    people,
    moments: (s.moments || []).slice(0, 400).filter((m) => RINGS.includes(m.ring)).map((m) => ({
      id: S(m.id, 60), title: S(m.title, 120), description: m.ring === 'moments' ? S(m.description, 400) : '', start: N(m.start), end: N(m.end), ring: m.ring, color: COLOR(m.color),
      venueId: S(m.venueId, 40), fromVenue: S(m.fromVenue, 40), toVenue: S(m.toVenue, 40), simulated: !!m.simulated, status: m.status === 'tentative' ? 'tentative' : 'confirmed',
      attend: A(m.attend, 8, 40), equipIds: A(m.equipIds, 12, 40), participants: A(m.participants, 12, 40).filter((id) => ids.has(id)), resources: A(m.resources, 8, 40).filter((id) => ids.has(id)),
      music: S(m.music, 80), photos: (Array.isArray(m.photos) ? m.photos : []).map(URLOK).filter(Boolean).slice(0, 3),
    })),
    sharedAt: Date.now(),
  };
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const code = String(req.query.code || '');
      if (!/^[A-Za-z0-9]{6,24}$/.test(code)) return res.status(400).json({ error: 'Code invalide' });
      const { data, error } = await supabase.from('hl_previews').select('snapshot,updated_at').eq('code', code).maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ error: 'Cette version partag\u00e9e n\u2019existe plus ou a \u00e9t\u00e9 r\u00e9voqu\u00e9e.' });
      return res.status(200).json({ snapshot: data.snapshot, updatedAt: Date.parse(data.updated_at) });
    }
    if (req.method === 'POST') {
      const { action, workspace } = req.body || {};
      const bad = await authorize(req, workspace);
      if (bad) return res.status(bad).json({ error: bad === 401 ? 'Non autoris\u00e9' : 'Identifiant invalide' });
      if (action === 'publish') {
        const snap = clean(req.body.snapshot || {});
        if (!snap.moments.length) return res.status(400).json({ error: 'Aucun moment \u00e0 partager.' });
        let code = String(req.body.code || '');
        if (/^[A-Za-z0-9]{6,24}$/.test(code)) {
          const { data: row } = await supabase.from('hl_previews').select('owner_workspace').eq('code', code).maybeSingle();
          if (row && row.owner_workspace === workspace) {
            const up = await supabase.from('hl_previews').update({ snapshot: snap, updated_at: new Date().toISOString() }).eq('code', code);
            if (up.error) throw up.error;
            return res.status(200).json({ code });
          }
        }
        for (let i = 0; i < 5; i++) {
          code = newCode();
          const ins = await supabase.from('hl_previews').insert({ code, owner_workspace: workspace, snapshot: snap }).select('code').single();
          if (!ins.error) return res.status(201).json({ code });
          if (ins.error.code !== '23505') throw ins.error;
        }
        return res.status(500).json({ error: 'Cr\u00e9ation impossible, r\u00e9essayez.' });
      }
      if (action === 'revoke') {
        const code = String(req.body.code || '');
        const { data: row } = await supabase.from('hl_previews').select('owner_workspace').eq('code', code).maybeSingle();
        if (row && row.owner_workspace !== workspace) return res.status(403).json({ error: 'Seul le cr\u00e9ateur peut r\u00e9voquer ce lien.' });
        await supabase.from('hl_previews').delete().eq('code', code);
        return res.status(200).json({ ok: true });
      }
      return res.status(400).json({ error: 'Action inconnue' });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('preview error:', err);
    return res.status(500).json({ error: err.message || String(err) });
  }
}
