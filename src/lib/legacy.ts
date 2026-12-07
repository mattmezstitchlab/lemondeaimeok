import supabase from './supabase';
import { useApp } from './store';
import { foreverOf, legacySnap } from './forever';
import type { Capsule, Data, ForeverCfg, Settings, Transmission } from './types';

export async function legacyApi(body: Record<string, unknown>) {
  const tk = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;
  const r = await fetch('/api/forever', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: `Bearer ${tk}` } : {}) }, body: JSON.stringify({ workspace: useApp.getState().workspace, ...body }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`); return j as { code?: string; ok?: boolean };
}
export const legacyUrl = (code: string) => `${location.origin}/?legacy=${code}`;
/** Publie (ou met à jour) un lien destinataire : le serveur retient le contenu jusqu'à la date d'ouverture. */
export async function publishTransmission(t: Transmission, data: Data, st: Settings, f: ForeverCfg): Promise<string> {
  const snap = { ...legacySnap(t, data, st, f, st.profileName || ''), perm: t.perm };
  const r = await legacyApi({ action: 'publish', code: t.code, pin: t.pin, openAt: t.openAt, snapshot: snap }); return r.code as string;
}
export const capsuleAsTransmission = (c: Capsule): Transmission => ({ id: c.id, title: c.title, to: c.to, message: '', includeBook: false, capsuleIds: [c.id], memoryRefs: [], openAt: c.openAt, code: c.link?.code, pin: c.link?.pin, perm: 'view', created: c.created, demo: c.demo });
export { foreverOf };
