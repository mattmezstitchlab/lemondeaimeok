import supabase from './db-client.js';

const cors = (res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
};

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

const iso = (ms) => new Date(Number.isFinite(ms) ? ms : Date.now()).toISOString();

function momentToRow(wid, m) {
  const { id, owner, title, start, end, category, status, shareCode, isDemo, updatedAt, ...rest } = m;
  return { id, workspace_id: wid, owner: owner || 'me', title: title || '', start_at: iso(start), end_at: iso(end), category: category || 'moment', status: status || 'confirmed', share_code: shareCode || null, is_demo: !!isDemo, data: rest, updated_at: iso(updatedAt) };
}
function rowToMoment(r) {
  return { ...(r.data || {}), id: r.id, owner: r.owner, title: r.title, start: Date.parse(r.start_at), end: Date.parse(r.end_at), category: r.category, status: r.status, shareCode: r.share_code, isDemo: r.is_demo, updatedAt: Date.parse(r.updated_at) };
}

async function prune(table, wid, ids) {
  let q = supabase.from(table).delete().eq('workspace_id', wid);
  if (ids.length) q = q.not('id', 'in', `(${ids.map((i) => `"${String(i).replace(/"/g, '')}"`).join(',')})`);
  const { error } = await q;
  if (error) throw error;
}
async function upsertChunks(table, rows) {
  for (let i = 0; i < rows.length; i += 150) {
    const { error } = await supabase.from(table).upsert(rows.slice(i, i + 150));
    if (error) throw error;
  }
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const wid = req.method === 'GET' || req.method === 'DELETE' ? req.query.id : req.body?.id;
    const bad = await authorize(req, wid);
    if (bad) return res.status(bad).json({ error: bad === 401 ? 'Non autorisé' : 'Identifiant invalide' });

    if (req.method === 'GET') {
      let { data: ws, error } = await supabase.from('hl_workspaces').select('*').eq('id', wid).maybeSingle();
      if (error) throw error;
      if (!ws) {
        const ins = await supabase.from('hl_workspaces').insert({ id: wid, settings: null, demo_seeded: false }).select().single();
        if (ins.error) throw ins.error;
        ws = ins.data;
      }
      const [pe, mo, li, hi] = await Promise.all([
        supabase.from('hl_people').select('*').eq('workspace_id', wid),
        supabase.from('hl_moments').select('*').eq('workspace_id', wid).limit(5000),
        supabase.from('hl_links').select('*').eq('workspace_id', wid),
        supabase.from('hl_history').select('*').eq('workspace_id', wid).order('ts', { ascending: true }).limit(200),
      ]);
      for (const r of [pe, mo, li, hi]) if (r.error) throw r.error;
      let template = null;
      if (!ws.demo_seeded || req.query.template) {
        const t = await supabase.from('hl_demo_template').select('payload').eq('id', 'default').maybeSingle();
        template = t.data?.payload || null;
      }
      return res.status(200).json({
        seeded: !!ws.demo_seeded, template, settings: ws.settings, updatedAt: Date.parse(ws.updated_at),
        people: pe.data.map((p) => ({ ...(p.data || {}), id: p.id, name: p.name, color: p.color, isDemo: p.is_demo })),
        moments: mo.data.map(rowToMoment),
        links: li.data.map((l) => ({ id: l.id, from: l.from_id, to: l.to_id, minGap: l.min_gap, tight: l.tight, isDemo: l.is_demo })),
        history: hi.data.map((h) => ({ ...(h.payload || {}), id: h.id, label: h.label, ts: Date.parse(h.ts) })),
      });
    }

    if (req.method === 'POST') {
      const { settings, people = [], moments = [], links = [], history = [], historyIds = [], seeded } = req.body;
      const up = { id: wid, settings: settings ?? null, updated_at: new Date().toISOString() };
      if (seeded !== undefined) up.demo_seeded = !!seeded;
      const w = await supabase.from('hl_workspaces').upsert(up).select('updated_at').single();
      if (w.error) throw w.error;
      await upsertChunks('hl_people', people.map((p) => { const { id, name, color, isDemo, ...rest } = p; return { id, workspace_id: wid, name, color, is_demo: !!isDemo, data: rest }; }));
      await prune('hl_people', wid, people.map((p) => p.id));
      await upsertChunks('hl_moments', moments.filter((m) => m && m.id && Number.isFinite(m.start) && Number.isFinite(m.end)).map((m) => momentToRow(wid, m)));
      await prune('hl_moments', wid, moments.map((m) => m.id));
      await upsertChunks('hl_links', links.map((l) => ({ id: l.id, workspace_id: wid, from_id: l.from, to_id: l.to, min_gap: l.minGap || 0, tight: !!l.tight, is_demo: !!l.isDemo })));
      await prune('hl_links', wid, links.map((l) => l.id));
      await upsertChunks('hl_history', history.map((h) => { const { id, label, ts, ...rest } = h; return { id, workspace_id: wid, label, ts: iso(ts), payload: rest }; }));
      await prune('hl_history', wid, historyIds);
      return res.status(200).json({ ok: true, updatedAt: Date.parse(w.data.updated_at) });
    }

    if (req.method === 'DELETE') {
      await supabase.from('hl_shared').delete().eq('owner_workspace', wid);
      const { error } = await supabase.from('hl_workspaces').delete().eq('id', wid);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('workspace error:', err);
    return res.status(500).json({ error: err.message || String(err) });
  }
}
