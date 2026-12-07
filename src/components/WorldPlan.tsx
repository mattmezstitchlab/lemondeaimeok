import { useMemo, useRef, useState } from 'react';
import { Camera, Check, Plus, Search, Trash2, Users, Wrench, X } from 'lucide-react';
import { useApp } from '../lib/store';
import { ZONES, ZONE_IDS, demoPlan } from '../lib/worldseed';
import { uploadFile } from '../lib/upload';
import { uid, type Moment, type Person, type Plan, type Venue, type WeddingCfg, type Zone, type ZoneType } from '../lib/types';
import { fmtTime } from '../lib/tz';
import { Avatar } from './Wedding';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* Plan de démonstration dessiné en SVG : coordonnées en pourcentages, alignées sur les zones. */
function DemoArt() {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full" aria-hidden>
      <rect width="100" height="100" fill="#e9efe4" />
      <rect x="2" y="50" width="35" height="47" rx="3" fill="#cfe3c5" />
      {[[8, 58], [16, 56], [26, 57], [31, 66], [7, 74], [30, 82], [10, 90], [24, 92]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="3.2" ry="4.4" fill="#6aa66a" opacity=".85" />)}
      {Array.from({ length: 5 }, (_, r) => Array.from({ length: 6 + r }, (_, i) => { const a = Math.PI * (0.12 + (0.76 * i) / (5 + r)); return <rect key={`${r}${i}`} x={19 + Math.cos(a) * (8 + r * 3.2) - 0.5} y={80 - Math.sin(a) * (8 + r * 3.2) * 1.4 - 0.7} width="1" height="1.4" fill="#8b6b3d" />; }))}
      <rect x="19" y="62" width="1.4" height="9" fill="#b45309" opacity=".6" />
      <rect x="20" y="9" width="14" height="19" rx="1.5" fill="#d9c9a8" stroke="#8b7355" strokeWidth=".4" /><path d="M20 9 L27 4 L34 9Z" fill="#a98466" />
      <rect x="36" y="8" width="14" height="38" rx="1.5" fill="#efe3c9" stroke="#b89d6a" strokeWidth=".3" strokeDasharray="1 1" />
      <rect x="52" y="5" width="45" height="42" rx="2" fill="#f4efe6" stroke="#8b7355" strokeWidth=".5" />
      <line x1="52" y1="31" x2="79" y2="31" stroke="#c9b99a" strokeWidth=".3" /><line x1="79" y1="5" x2="79" y2="47" stroke="#c9b99a" strokeWidth=".3" />
      <rect x="4" y="8" width="14" height="18" fill="#e5e1d8" /><path d="M4 26 L18 8" stroke="#a8a29e" strokeWidth="1.4" strokeDasharray="2 1.4" />
      <rect x="37" y="52" width="13" height="24" rx="2" fill="#bfe0b0" />
      <path d="M36 46 C36 49 40 50 50 50 L60 50 L60 62" stroke="#c9b99a" strokeWidth="1.1" fill="none" strokeDasharray="1.4 1" />
      <rect x="55" y="61" width="42" height="33" rx="2" fill="#d8dbe0" />
      {Array.from({ length: 8 }, (_, i) => <line key={i} x1={58 + i * 5} y1="64" x2={58 + i * 5} y2="73" stroke="#fff" strokeWidth=".4" />)}{Array.from({ length: 8 }, (_, i) => <line key={`b${i}`} x1={58 + i * 5} y1="82" x2={58 + i * 5} y2="91" stroke="#fff" strokeWidth=".4" />)}
    </svg>
  );
}

export function PlanView({ plan, highlight, selected, onSelect, editable, onChange, label }: { plan: Plan; highlight?: string[]; selected?: string | null; onSelect?: (id: string | null) => void; editable?: boolean; onChange?: (z: Zone[]) => void; label?: string }) {
  const box = useRef<HTMLDivElement>(null); const drag = useRef<{ id: string; mode: 'move' | 'size'; x: number; y: number; z: Zone } | null>(null); const hl = new Set(highlight || []);
  const down = (e: React.PointerEvent, z: Zone, mode: 'move' | 'size') => { if (!editable || selected !== z.id) return; e.stopPropagation(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag.current = { id: z.id, mode, x: e.clientX, y: e.clientY, z }; };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; const r = box.current?.getBoundingClientRect(); if (!d || !r || !onChange) return; const dx = ((e.clientX - d.x) / r.width) * 100, dy = ((e.clientY - d.y) / r.height) * 100;
    onChange(plan.zones.map((z) => (z.id !== d.id ? z : d.mode === 'move' ? { ...z, x: clamp(d.z.x + dx, 0, 100 - z.w), y: clamp(d.z.y + dy, 0, 100 - z.h) } : { ...z, w: clamp(d.z.w + dx, 3, 100 - z.x), h: clamp(d.z.h + dy, 3, 100 - z.y) })));
  };
  return (
    <div ref={box} className="relative w-full rounded-2xl overflow-hidden" style={{ aspectRatio: '16 / 10', background: '#e9efe4', boxShadow: 'inset 0 0 0 1px var(--glass-b)', touchAction: editable && selected ? 'none' : 'auto' }} role="group" aria-label={label || `Plan intérieur : ${plan.name}`} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onClick={() => onSelect?.(null)}>
      {plan.url ? <img src={plan.url} alt={`Plan : ${plan.name}`} className="absolute inset-0 w-full h-full object-contain" draggable={false} /> : plan.demo ? <DemoArt /> : <svg className="absolute inset-0 w-full h-full" aria-hidden><defs><pattern id="pg" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#b7c4b1" strokeWidth=".6" /></pattern></defs><rect width="100%" height="100%" fill="url(#pg)" /></svg>}
      {plan.zones.map((z) => { const meta = ZONES[z.type]; const on = selected === z.id; const hi = hl.has(z.id); const small = z.w < 7;
        return (
          <div key={z.id} role="button" tabIndex={0} aria-label={z.name} aria-pressed={on} onClick={(e) => { e.stopPropagation(); onSelect?.(on ? null : z.id); }} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect?.(on ? null : z.id)} onPointerDown={(e) => down(e, z, 'move')}
            className="absolute flex items-center justify-center text-center overflow-hidden" style={{ left: `${z.x}%`, top: `${z.y}%`, width: `${z.w}%`, height: `${z.h}%`, background: `color-mix(in srgb, ${meta.color} ${hi ? 80 : on ? 62 : 38}%, transparent)`, border: `${hi || on ? 2.5 : 1.2}px solid ${hi ? '#111' : meta.color}`, borderRadius: z.type === 'tables' ? '50%' : 7, boxShadow: hi ? '0 0 0 3px rgba(255,255,255,.9), 0 0 24px rgba(0,0,0,.4)' : on ? '0 0 0 2px #fff' : undefined, cursor: editable && on ? 'move' : 'pointer', transition: 'background .25s, box-shadow .25s', zIndex: hi || on ? 5 : 1 }}>
            <span className="font-semibold leading-tight px-0.5" style={{ color: '#1a1a24', fontSize: small ? '0.62rem' : 'clamp(0.62rem, 1.35vw, 0.86rem)' }}>{z.type === 'tables' && z.table ? z.table : z.name}</span>
            {editable && on && <span onPointerDown={(e) => down(e, z, 'size')} className="absolute right-0 bottom-0 w-4 h-4 rounded-tl-lg" style={{ background: '#111', cursor: 'nwse-resize' }} aria-label="Redimensionner la zone" />}
          </div>); })}
      <span className="absolute right-2 top-2 text-[0.72rem] px-2 py-0.5 rounded-full font-semibold" style={{ background: 'rgba(5,5,26,.75)', color: '#fff' }}>{plan.demo && !plan.url ? 'Plan de démonstration · ' : ''}Plan intérieur, pas une carte GPS</span>
    </div>
  );
}

interface PanelProps { W: WeddingCfg; venue: Venue | undefined; persona: { role: string; subject: Person | null }; people: Person[]; scene: Moment[]; owner: boolean; jump: (t: number) => void; tz: string; h12: boolean; initial?: { planId?: string; zoneId?: string } }
export function PlanPanel({ W, venue, persona, people, scene, owner, jump, tz, h12, initial }: PanelProps) {
  const A = useApp.getState; const plans = W.plans || {}; const ids = Object.keys(plans);
  const [planId, setPlanId] = useState(initial?.planId || venue?.planId || ids[0] || ''); const plan = plans[planId];
  const [sel, setSel] = useState<string | null>(initial?.zoneId || null); const [hl, setHl] = useState<string[]>(initial?.zoneId ? [initial.zoneId] : []); const [edit, setEdit] = useState(false);
  const [busy, setBusy] = useState(false); const f = useRef<HTMLInputElement>(null); const [nt, setNt] = useState<ZoneType>('tables'); const [pick, setPick] = useState('');
  const save = (p: Plan) => A().setSettings({ wedding: { ...W, plans: { ...plans, [p.id]: p } } });
  const zones = plan?.zones || []; const zone = zones.find((z) => z.id === sel);
  const T = (x: number) => fmtTime(x, tz, h12);
  const sub = persona.subject; const canNames = persona.role === 'couple' || persona.role === 'coordinator';
  const guests = useMemo(() => people.filter((p) => ['guest', 'family', 'witness'].includes(p.kind || '') && p.rsvp !== 'declined' && p.table).sort((a, b) => a.name.localeCompare(b.name, 'fr')), [people]);
  const findTable = (p: Person | null | undefined) => { if (!p?.table) { A().toast(p ? `${p.name.split(' ')[0]} n’a pas encore de table.` : 'Choisissez un invité.', { essential: true }); return; } const z = zones.find((x) => x.type === 'tables' && x.table === p.table); if (!z) { A().toast(`La table ${p.table} n’est pas dessinée sur ce plan.`, { essential: true }); return; } setSel(z.id); setHl([z.id]); };
  const findMine = () => { const ids2 = new Set(scene.filter((m) => m.participants.some((q) => q.personId === sub?.id) || m.resources?.includes(sub?.id || '')).map((m) => m.id)); const zs = zones.filter((z) => z.momentIds.some((i) => ids2.has(i))); if (!zs.length) { A().toast('Aucune zone n’est associée à vos interventions sur ce plan.', { essential: true }); return; } setHl(zs.map((z) => z.id)); setSel(zs[0].id); };
  const upZone = (id: string, patch: Partial<Zone>) => plan && save({ ...plan, zones: plan.zones.map((z) => (z.id === id ? { ...z, ...patch } : z)) });
  const addZone = () => { if (!plan) return; const z: Zone = { id: uid(), type: nt, name: ZONES[nt].fr, x: 40, y: 40, w: nt === 'tables' ? 6 : 16, h: nt === 'tables' ? 9 : 12, momentIds: [] }; save({ ...plan, zones: [...plan.zones, z] }); setSel(z.id); setEdit(true); };
  const up = async (file: File) => { if (!plan) return; setBusy(true); try { const r = await uploadFile(file, A().workspace); save({ ...plan, url: r.url, demo: false }); A().toast('Plan importé.'); } catch (e) { A().toast((e as Error).message, { essential: true }); } finally { setBusy(false); } };
  const create = () => { const p: Plan = { id: uid(), name: venue?.name || 'Nouveau plan', zones: [] }; A().setSettings({ wedding: { ...W, plans: { ...plans, [p.id]: p }, venues: venue ? W.venues.map((v) => (v.id === venue.id ? { ...v, planId: p.id } : v)) : W.venues } }); setPlanId(p.id); setEdit(true); };
  const tableGuests = zone?.type === 'tables' && zone.table ? guests.filter((g) => g.table === zone.table) : [];
  const mine = !!(zone?.type === 'tables' && sub && zone.table === sub.table);
  return (
    <div className="space-y-4">
      <p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>Plan intérieur du lieu de réception : il reste distinct de la carte GPS. Chaque zone est liée aux moments qui s’y déroulent.</p>
      {ids.length > 1 && <select className="field" value={planId} onChange={(e) => { setPlanId(e.target.value); setSel(null); setHl([]); }} aria-label="Plan">{ids.map((i) => <option key={i} value={i}>{plans[i].name}</option>)}</select>}
      {!plan ? <div className="card text-center space-y-3"><p>Aucun plan pour ce lieu.</p>{owner && <button className="btn-solid" onClick={create}>Créer un plan</button>}</div> : <>
        <div className="flex flex-wrap gap-2">
          {sub && ['guest', 'family', 'witness'].includes(sub.kind || '') && <button className="btn-solid" onClick={() => findTable(sub)}><Search size={15} className="inline mr-1.5 -mt-0.5" />Retrouver ma table</button>}
          {sub?.kind === 'provider' && <button className="btn-solid" onClick={findMine}><Wrench size={15} className="inline mr-1.5 -mt-0.5" />Ma zone d’installation</button>}
          {canNames && <select className="field !w-auto" value={pick} onChange={(e) => { setPick(e.target.value); findTable(guests.find((g) => g.id === e.target.value)); }} aria-label="Retrouver la table d’un invité"><option value="">Table d’un invité…</option>{guests.map((g) => <option key={g.id} value={g.id}>{g.name} · table {g.table}</option>)}</select>}
          {(hl.length > 0) && <button className="chip" onClick={() => setHl([])}>Effacer la mise en évidence</button>}
        </div>
        <PlanView plan={plan} highlight={hl} selected={sel} onSelect={setSel} editable={owner && edit} onChange={(z) => save({ ...plan, zones: z })} />
        <div className="flex flex-wrap gap-1.5">{ZONE_IDS.filter((t) => zones.some((z) => z.type === t)).map((t) => <span key={t} className="inline-flex items-center gap-1.5 text-[0.82rem]"><i className="w-3 h-3 rounded-sm" style={{ background: ZONES[t].color }} />{ZONES[t].fr}</span>)}</div>
        {zone && <div className="card !p-4 space-y-3">
          <div className="flex items-start gap-2"><div className="min-w-0 flex-1"><div className="text-[1.1rem] font-semibold leading-snug">{zone.name}</div><div className="text-[0.85rem]" style={{ color: 'var(--dim)' }}>{ZONES[zone.type].fr}{zone.table ? ` · table ${zone.table}` : ''}</div></div><button className="opacity-60 hover:opacity-100" onClick={() => setSel(null)} aria-label="Fermer"><X size={17} /></button></div>
          {mine && <p className="text-[0.95rem] font-semibold" style={{ color: '#86efac' }}>C’est votre table.</p>}
          {zone.momentIds.length > 0 ? <div className="space-y-1"><div className="lbl">Moments associés</div>{zone.momentIds.map((id) => scene.find((m) => m.id === id)).filter((m): m is Moment => !!m).sort((a, b) => a.start - b.start).map((m) => <button key={m.id} onClick={() => jump(m.start)} className="w-full flex gap-3 text-left text-[0.95rem] hover:underline underline-offset-4"><span className="tabular-nums w-24 shrink-0" style={{ color: 'var(--dim)' }}>{T(m.start)}–{T(m.end)}</span><span className="truncate">{m.title}</span></button>)}</div> : <p className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>Aucun moment associé.</p>}
          {zone.type === 'tables' && zone.table && <div className="space-y-1"><div className="lbl flex items-center gap-1.5"><Users size={14} />Convives</div>{canNames ? <div className="flex flex-wrap gap-2">{tableGuests.map((g) => <span key={g.id} className="inline-flex items-center gap-1.5 rounded-full pl-1 pr-2.5 py-1 text-[0.85rem]" style={{ background: 'var(--glass-2)' }}><Avatar p={g} size={24} />{g.name.split(' ')[0]}</span>)}{!tableGuests.length && <span style={{ color: 'var(--dim)' }}>Personne à cette table.</span>}</div> : <p className="text-[0.88rem]" style={{ color: 'var(--dim)' }}>{tableGuests.length} convive{tableGuests.length > 1 ? 's' : ''}. Les noms ne sont visibles que par les organisateurs.</p>}</div>}
          {owner && edit && <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--glass-b)' }}>
            <input className="field" defaultValue={zone.name} key={zone.id + zone.name} onBlur={(e) => e.target.value.trim() && upZone(zone.id, { name: e.target.value.trim() })} aria-label="Nom de la zone" />
            <div className="grid grid-cols-2 gap-2"><select className="field" value={zone.type} onChange={(e) => upZone(zone.id, { type: e.target.value as ZoneType })} aria-label="Type de zone">{ZONE_IDS.map((t) => <option key={t} value={t}>{ZONES[t].fr}</option>)}</select>{zone.type === 'tables' && <input className="field" inputMode="numeric" placeholder="N° de table" defaultValue={zone.table ?? ''} key={zone.id + (zone.table ?? '')} onBlur={(e) => { const n = parseInt(e.target.value, 10); upZone(zone.id, { table: Number.isFinite(n) && n > 0 ? n : undefined }); }} aria-label="Numéro de table" />}</div>
            <div className="lbl">Moments liés</div><div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">{scene.filter((m) => (m.ring || 'moments') !== 'travel').map((m) => { const on = zone.momentIds.includes(m.id); return <button key={m.id} className={`chip !text-[0.8rem] ${on ? 'chip-on' : ''}`} aria-pressed={on} onClick={() => upZone(zone.id, { momentIds: on ? zone.momentIds.filter((x) => x !== m.id) : [...zone.momentIds, m.id] })}>{T(m.start)} {m.title.length > 22 ? `${m.title.slice(0, 21)}…` : m.title}</button>; })}</div>
            <button className="btn-ghost w-full" style={{ color: '#f9a8d4' }} onClick={() => { save({ ...plan, zones: plan.zones.filter((z) => z.id !== zone.id) }); setSel(null); }}><Trash2 size={15} className="inline mr-1.5 -mt-0.5" />Supprimer la zone</button>
          </div>}
        </div>}
        {owner && <div className="card !p-4 space-y-3">
          <div className="flex items-center gap-2"><div className="lbl !mb-0 flex-1">Organisateurs</div><button className={`chip ${edit ? 'chip-on' : ''}`} onClick={() => setEdit(!edit)} aria-pressed={edit}>{edit ? 'Modification activée' : 'Modifier les zones'}</button></div>
          {edit && <>
            <div className="flex gap-2"><select className="field" value={nt} onChange={(e) => setNt(e.target.value as ZoneType)} aria-label="Type de nouvelle zone">{ZONE_IDS.map((t) => <option key={t} value={t}>{ZONES[t].fr}</option>)}</select><button className="btn-solid !px-4" onClick={addZone}><Plus size={16} className="inline mr-1 -mt-0.5" />Zone</button></div>
            <p className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>Sélectionnez une zone puis déplacez-la ou redimensionnez-la avec le coin noir.</p>
            <div className="grid grid-cols-2 gap-2"><button className="btn-ghost" disabled={busy} onClick={() => f.current?.click()}><Camera size={15} className="inline mr-1.5 -mt-0.5" />{busy ? 'Envoi…' : plan.url ? 'Remplacer l’image' : 'Importer le plan'}</button>{plan.url ? <button className="btn-ghost" onClick={() => save({ ...plan, url: undefined })}>Retirer l’image</button> : <button className="btn-ghost" onClick={() => { const d = demoPlan(); save({ ...plan, demo: true, zones: plan.zones.length ? plan.zones : d.zones }); }}>Plan de démonstration</button>}</div>
            <input ref={f} type="file" hidden accept="image/*" onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ''; if (x) void up(x); }} />
            <p className="text-[0.84rem]" style={{ color: 'var(--dim)' }}>Image (PNG, JPEG, WebP…) de 3 Mo maximum, conservée hors connexion après la première consultation. Les PDF ne sont pas affichés : exportez la page en image.</p>
          </>}
        </div>}
      </>}
    </div>
  );
}
export { Check };
