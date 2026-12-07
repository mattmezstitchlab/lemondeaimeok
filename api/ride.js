import crypto from 'node:crypto';
import supabase from './db-client.js';

const cors = (res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
};
const hash = (ws, code) => crypto.createHash('sha256').update(`${ws}:${code}`).digest('hex').slice(0, 12);
const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);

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

async function list(code, me) {
  const [r, q, mem] = await Promise.all([
    supabase.from('hl_rides').select('*').eq('code', code).order('depart_at', { ascending: true }).limit(100),
    supabase.from('hl_ride_reqs').select('*').limit(1000),
    supabase.from('hl_space_members').select('member_hash,name').eq('code', code),
  ]);
  if (r.error) throw r.error;
  const ids = new Set(r.data.map((x) => x.id));
  const reqs = (q.error ? [] : q.data).filter((x) => ids.has(x.ride_id));
  return r.data.map((x) => {
    const mine = x.driver_hash === me; const rq = reqs.filter((y) => y.ride_id === x.id && y.status !== 'cancelled' && y.status !== 'declined');
    const taken = rq.filter((y) => y.status === 'accepted').reduce((a, y) => a + y.seats, 0);
    return {
      id: x.id, driver: x.driver_name, mine, seats: x.seats, left: Math.max(0, x.seats - taken), from: x.from_label, to: x.to_label, toVenue: x.to_venue, departAt: Date.parse(x.depart_at), note: x.note || '',
      requests: rq.filter((y) => mine || y.rider_hash === me).map((y) => ({ id: y.id, rider: y.rider_name, mine: y.rider_hash === me, seats: y.seats, status: y.status, note: y.note || '' })),
      pending: rq.filter((y) => y.status === 'pending').length,
    };
  });
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { action, workspace } = req.body || {};
    const bad = await authorize(req, workspace);
    if (bad) return res.status(bad).json({ error: bad === 401 ? 'Non autoris\u00e9' : 'Identifiant invalide' });
    const code = clean(req.body.code, 24).toLowerCase();
    if (!/^[a-z0-9]{6,24}$/.test(code)) return res.status(400).json({ error: 'Code d\u2019espace invalide' });
    const me = hash(workspace, code);
    const mem = await supabase.from('hl_space_members').select('name').eq('id', `${code}:${me}`).maybeSingle();
    if (mem.error) throw mem.error;
    if (!mem.data) return res.status(403).json({ error: 'R\u00e9serv\u00e9 aux membres de cet espace.' });
    const myName = mem.data.name || 'Membre';

    if (action === 'list') return res.status(200).json({ rides: await list(code, me), me });
    if (action === 'offer') {
      const seats = Math.round(+req.body.seats); const dep = new Date(+req.body.departAt);
      if (!(seats >= 1 && seats <= 8)) return res.status(400).json({ error: 'Entre 1 et 8 places.' });
      if (Number.isNaN(dep.getTime())) return res.status(400).json({ error: 'Heure de d\u00e9part invalide.' });
      const from = clean(req.body.fromLabel, 100); if (!from) return res.status(400).json({ error: 'Indiquez le lieu de d\u00e9part (ville ou quartier).' });
      const ins = await supabase.from('hl_rides').insert({ id: crypto.randomUUID(), code, driver_hash: me, driver_name: myName, seats, from_label: from, to_label: clean(req.body.toLabel, 100), to_venue: clean(req.body.toVenue, 40), depart_at: dep.toISOString(), note: clean(req.body.note, 200) });
      if (ins.error) throw ins.error;
      return res.status(201).json({ rides: await list(code, me) });
    }
    const rid = clean(req.body.rideId, 60);
    const ride = rid ? (await supabase.from('hl_rides').select('*').eq('id', rid).eq('code', code).maybeSingle()).data : null;
    if (action === 'request') {
      if (!ride) return res.status(404).json({ error: 'Proposition introuvable.' });
      if (ride.driver_hash === me) return res.status(400).json({ error: 'C\u2019est votre propre trajet.' });
      const seats = Math.max(1, Math.min(4, Math.round(+req.body.seats) || 1));
      const ex = await supabase.from('hl_ride_reqs').select('id,status').eq('ride_id', rid).eq('rider_hash', me).in('status', ['pending', 'accepted']).maybeSingle();
      if (ex.data) return res.status(409).json({ error: 'Vous avez d\u00e9j\u00e0 une demande pour ce trajet.' });
      const ins = await supabase.from('hl_ride_reqs').insert({ id: crypto.randomUUID(), ride_id: rid, rider_hash: me, rider_name: myName, seats, status: 'pending', note: clean(req.body.note, 160) });
      if (ins.error) throw ins.error;
      return res.status(201).json({ rides: await list(code, me) });
    }
    if (action === 'respond') {
      const rq = (await supabase.from('hl_ride_reqs').select('*').eq('id', clean(req.body.reqId, 60)).maybeSingle()).data;
      if (!rq) return res.status(404).json({ error: 'Demande introuvable.' });
      const rd = (await supabase.from('hl_rides').select('*').eq('id', rq.ride_id).eq('code', code).maybeSingle()).data;
      if (!rd || rd.driver_hash !== me) return res.status(403).json({ error: 'Seul le conducteur peut r\u00e9pondre.' });
      if (rq.status !== 'pending') return res.status(409).json({ error: 'Cette demande a d\u00e9j\u00e0 re\u00e7u une r\u00e9ponse.' });
      if (req.body.accept) {
        const acc = (await supabase.from('hl_ride_reqs').select('seats').eq('ride_id', rd.id).eq('status', 'accepted')).data || [];
        if (acc.reduce((a, y) => a + y.seats, 0) + rq.seats > rd.seats) return res.status(409).json({ error: 'Plus assez de places libres.' });
      }
      const up = await supabase.from('hl_ride_reqs').update({ status: req.body.accept ? 'accepted' : 'declined', updated_at: new Date().toISOString() }).eq('id', rq.id);
      if (up.error) throw up.error;
      return res.status(200).json({ rides: await list(code, me) });
    }
    if (action === 'cancel') {
      const rq = (await supabase.from('hl_ride_reqs').select('*').eq('id', clean(req.body.reqId, 60)).maybeSingle()).data;
      if (!rq || rq.rider_hash !== me) return res.status(403).json({ error: 'Action non autoris\u00e9e.' });
      await supabase.from('hl_ride_reqs').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', rq.id);
      return res.status(200).json({ rides: await list(code, me) });
    }
    if (action === 'close') {
      if (!ride || ride.driver_hash !== me) return res.status(403).json({ error: 'Seul le conducteur peut retirer cette proposition.' });
      await supabase.from('hl_rides').delete().eq('id', rid);
      return res.status(200).json({ rides: await list(code, me) });
    }
    return res.status(400).json({ error: 'Action inconnue' });
  } catch (err) {
    console.error('ride error:', err);
    return res.status(500).json({ error: err.message || String(err) });
  }
}
