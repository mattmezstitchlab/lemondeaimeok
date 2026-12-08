import { useState } from 'react';
import { Plus, Users, Undo2, Redo2, LayoutGrid } from 'lucide-react';
import Page from './Page';
import { useApp } from '../lib/store';
import { seatingPeople, seatingTables, seatCount, occupancy, placementError } from '../lib/seating';
import type { Person, SeatingTable } from '../lib/types';

const tableName = (t: SeatingTable) => t.name.trim() || `Table ${t.number}`;
const status = (p: Person) => p.rsvp === 'accepted' ? 'Confirmé' : p.rsvp === 'declined' ? 'Absent' : 'À confirmer';
function Seat({ person, size = 30 }: { person?: Person; size?: number }) {
  return <span title={person?.name || 'Chaise libre'} className="flex items-center justify-center rounded-full text-xs font-semibold overflow-hidden" style={{ width: size, height: size, border: '1px solid var(--glass-b)', background: person ? 'var(--fg)' : 'var(--glass)', color: person ? 'var(--ink)' : 'var(--dim)' }}>{person?.photo ? <img src={person.photo} alt="" className="w-full h-full object-cover" /> : person ? person.name.trim().slice(0,1).toUpperCase() || '?' : '·'}</span>;
}
function TableDrawing({ table, people }: { table: SeatingTable; people: Person[] }) {
  const occupied = people.filter(p => p.table === table.number && seatCount(p) > 0).flatMap(p => p.plusOne ? [p, { ...p, name: '+1', photo: undefined }] : [p]);
  const count = Math.min(24, Math.max(table.capacity || 0, occupied.length));
  const size = count > 20 ? 18 : count > 14 ? 22 : 30;
  return <div aria-hidden="true" className="relative mx-auto" style={{ width: 220, height: 184 }}>
    <div className="absolute flex flex-col items-center justify-center text-center" style={{ left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: table.shape === 'round' ? 106 : 132, height: table.shape === 'round' ? 106 : 76, borderRadius: table.shape === 'round' ? '50%' : 12, border: '1px solid var(--glass-b)', background: 'var(--glass-2)' }}>
      <span className="text-sm font-semibold px-2 truncate max-w-full">{tableName(table)}</span><span className="text-xs" style={{ color: 'var(--dim)' }}>{occupied.length} / {table.capacity ?? '?'}</span>
    </div>
    {Array.from({ length: count }, (_, i) => { const angle = 2*Math.PI*i/count-Math.PI/2; const x = table.shape === 'round' ? 78*Math.cos(angle) : 88*Math.cos(angle)/Math.max(Math.abs(Math.cos(angle)),Math.abs(Math.sin(angle))); const y = table.shape === 'round' ? 78*Math.sin(angle) : 62*Math.sin(angle)/Math.max(Math.abs(Math.cos(angle)),Math.abs(Math.sin(angle))); return <div key={i} style={{ position:'absolute', left: 110+x-size/2, top: 92+y-size/2 }}><Seat person={occupied[i]} size={size} /></div>; })}
  </div>;
}

export default function SeatingSheet() {
  const A = useApp.getState;
  const w = useApp(s => s.settings.wedding);
  const all = useApp(s => s.data.people);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const [onlyUnplaced, setOnlyUnplaced] = useState(true);
  const [drag, setDrag] = useState<string | null>(null);
  const people = seatingPeople(all);
  const tables = w ? seatingTables(w, people) : [];
  const active = people.filter(p => seatCount(p) > 0);
  const waiting = active.filter(p => !p.table);
  const reserved = active.reduce((n,p) => n + seatCount(p), 0);
  const capacity = tables.reduce((n,t) => n+(t.capacity ?? 0), 0);
  const placed = active.filter(p => !!p.table).reduce((n,p) => n+seatCount(p), 0);
  const tell = (s: string) => setMessage(s);
  function save(next: SeatingTable[]) {
    const current = A().settings.wedding;
    if (current) A().setSettings({ wedding: { ...current, seatingTables: next } });
  }
  function patch(number: number, patch: Partial<SeatingTable>) {
    const s = A(), current = s.settings.wedding;
    if (!current) return;
    const pp = seatingPeople(s.data.people);
    const tt = seatingTables(current, pp);
    if (patch.capacity != null && (!Number.isInteger(patch.capacity) || patch.capacity < 1 || patch.capacity > 24)) return tell('Choisissez entre 1 et 24 chaises.');
    if (patch.capacity != null && patch.capacity < occupancy(pp, number)) return tell('Retirez des personnes avant de réduire cette capacité.');
    save(tt.map(t => t.number === number ? { ...t, ...patch } : t));
    tell('Table mise à jour.');
  }
  function add() {
    const s=A(), current=s.settings.wedding;
    if (!current) return;
    const tt=seatingTables(current,seatingPeople(s.data.people));
    const number=Math.max(0,...tt.map(t=>t.number))+1;
    save([...tt,{number,name:'',shape:'round',capacity:8}]);
    tell(`Table ${number} ajoutée avec 8 chaises modifiables.`);
  }
  function remove(number:number) {
    const s=A(), current=s.settings.wedding;
    if (!current) return;
    const pp=seatingPeople(s.data.people);
    if (pp.some(p=>p.table===number)) return tell('Retirez d’abord toutes les affectations, y compris les personnes absentes.');
    save(seatingTables(current,pp).filter(t=>t.number!==number));
    tell(`Table ${number} supprimée.`);
  }
  function move(id: string, number?:number) {
    const s=A(), current=s.settings.wedding;
    if (!current) return;
    const pp=seatingPeople(s.data.people), p=pp.find(p=>p.id===id);
    if (!p) return;
    if (number != null) {
      const t=seatingTables(current,pp).find(t=>t.number===number);
      if (!t) return tell('Table introuvable.');
      const err=placementError(p,t,pp);
      if (err) return tell(err);
    }
    if (p.table===number) return;
    s.upsertPerson({...p,table:number});
    tell(number==null ? `${p.name} : placement retiré.` : `${p.name} : table ${number}.`);
  }
  if (!w) return <Page kicker="Mariage" title="Plan de table" onClose={()=>A().setPanel(null)}><p>Créez d’abord votre mariage.</p></Page>;
  const filtered=people.filter(p=>(!onlyUnplaced || (!p.table && seatCount(p)>0)) && p.name.toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr'))).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  return <Page title="Plan de table" kicker={w.names.join(' & ')} wide onClose={()=>A().setPanel('people')} closeLabel="Retour aux invités">
    <div className="flex flex-wrap items-center gap-2">
      <button className="btn-solid inline-flex items-center gap-2" onClick={add}><Plus size={18}/>Ajouter une table</button>
      <button className="btn-ghost inline-flex items-center gap-2" onClick={()=>A().setPanel('people')}><Users size={18}/>Gérer les invités</button>
      <button className="btn-ghost inline-flex items-center gap-1" onClick={()=>A().undo()} aria-label="Annuler le dernier changement de données"><Undo2 size={17}/>Annuler</button>
      <button className="btn-ghost inline-flex items-center gap-1" onClick={()=>A().redo()} aria-label="Rétablir le dernier changement de données"><Redo2 size={17}/>Rétablir</button>
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {([['Places à prévoir',reserved],['Places affectées',placed],['Places restantes à affecter',reserved-placed],['Chaises définies',capacity]] as const).map(([label,n])=><div key={label} className="card !p-4"><div className="serif text-3xl tabular-nums">{n}</div><div className="text-sm" style={{color:'var(--dim)'}}>{label}</div></div>)}
    </div>
    <p className="text-sm" style={{color:'var(--dim)'}}>Les mariés et les invités confirmés, en attente ou sans réponse sont comptés. Un +1 déclaré réserve une chaise supplémentaire. Les absents ne comptent pas. Les prestataires sont exclus. {waiting.length} personne(s) à placer. Le plan est privé dans cet espace local, non publié.</p>
    {tables.some(t=>t.capacity==null) && <p className="card text-sm">Certaines tables historiques n’ont pas encore de capacité définie. Confirmez leurs chaises avant d’ajouter des invités.</p>}
    {tables.some(t=>t.capacity!=null && occupancy(people,t.number)>t.capacity) && <p role="alert" className="card">Une ou plusieurs tables sont surchargées : vérifiez les réponses et les accompagnants.</p>}
    <div role="status" aria-live="polite" className="min-h-6 text-sm">{message}</div>
    <div className="grid lg:grid-cols-[minmax(240px,1fr)_2fr] gap-5">
      <aside className="card space-y-3 self-start">
        <h2 className="font-semibold text-lg">Invités</h2>
        <input className="field" placeholder="Rechercher un invité…" aria-label="Rechercher dans le plan de table" value={query} onChange={e=>setQuery(e.target.value)}/>
        <label className="flex gap-2 items-center text-sm"><input type="checkbox" checked={onlyUnplaced} onChange={e=>setOnlyUnplaced(e.target.checked)}/>À placer uniquement</label>
        {filtered.length===0 && <p className="text-sm" style={{color:'var(--dim)'}}>Aucun invité dans cette sélection.</p>}
        <div className="space-y-2 max-h-[60vh] overflow-y-auto">{filtered.map(p=><div key={p.id} draggable={seatCount(p)>0} onDragStart={e=>{setDrag(p.id);e.dataTransfer.setData('text/plain',p.id);e.dataTransfer.effectAllowed='move';}} onDragEnd={()=>setDrag(null)} className="rounded-xl p-3 space-y-2" style={{background:'var(--glass)'}}>
          <div className="flex items-center gap-2"><Seat person={p}/><div className="min-w-0"><div className="font-medium break-words">{p.name}{p.plusOne?' +1':''}</div><div className="text-xs" style={{color:'var(--dim)'}}>{status(p)}</div></div></div>
          <select className="field" aria-label={`Table de ${p.name}`} value={p.table ?? ''} onChange={e=>move(p.id,e.target.value?Number(e.target.value):undefined)}><option value="">Sans table</option>{tables.map(t=><option key={t.number} value={t.number} disabled={!!placementError(p,t,people) && p.table!==t.number}>{tableName(t)} · {t.capacity==null?'capacité à définir':`${Math.max(0,t.capacity-occupancy(people,t.number))} libres`}</option>)}</select>
        </div>)}</div>
      </aside>
      <section className="space-y-3" aria-label="Atelier des tables">
        <h2 className="font-semibold text-lg flex items-center gap-2"><LayoutGrid size={18}/>Vos tables</h2>
        <p className="text-sm" style={{color:'var(--dim)'}}>Glissez une personne sur une table ou utilisez son menu. Le dessin illustre les chaises ; il ne représente pas encore les distances de la salle.</p>
        {!tables.length && <div className="card text-center py-10"><p>Aucune table créée.</p><button className="btn-solid mt-4" onClick={add}>Créer la première table</button></div>}
        <div className="grid xl:grid-cols-2 gap-3">{tables.map(t=>{
          const occupants=people.filter(p=>p.table===t.number);
          const used=occupancy(people,t.number);
          return <article key={t.number} aria-label={tableName(t)} onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect='move';}} onDrop={e=>{e.preventDefault();const id=drag||e.dataTransfer.getData('text/plain');setDrag(null);move(id,t.number);}} className="card space-y-3" style={{ outline:drag?'1px dashed var(--dim)':undefined }}>
            <div className="flex gap-2 items-center"><span className="font-semibold text-sm shrink-0">N° {t.number}</span><input className="field min-w-0" aria-label={`Nom de la table ${t.number}`} key={t.name} defaultValue={t.name} placeholder={`Table ${t.number}`} maxLength={60} onBlur={e=>{if(e.target.value.trim()!==t.name)patch(t.number,{name:e.target.value.trim()});}}/></div>
            <div className="grid grid-cols-2 gap-2"><label className="text-sm">Forme<select className="field mt-1" aria-label={`Forme de la table ${t.number}`} value={t.shape} onChange={e=>patch(t.number,{shape:e.target.value==='rectangle'?'rectangle':'round'})}><option value="round">Ronde</option><option value="rectangle">Rectangulaire</option></select></label>
              <label className="text-sm">Chaises<input className="field mt-1" type="number" min={1} max={24} aria-label={`Chaises de la table ${t.number}`} key={String(t.capacity)} defaultValue={t.capacity??''} placeholder="À définir" onBlur={e=>{const n=Number(e.target.value);if(n!==t.capacity){patch(t.number,{capacity:n});e.target.value=String(A().settings.wedding?.seatingTables?.find(x=>x.number===t.number)?.capacity??t.capacity??'');}}}/></label></div>
            <TableDrawing table={t} people={people}/>
            <div className="text-sm font-medium">{used} place(s) réservée(s) · {t.capacity==null?'capacité inconnue':`${Math.max(0,t.capacity-used)} libre(s)`}</div>
            {occupants.map(p=><div key={p.id} className="flex items-center justify-between gap-2 text-sm"><span>{p.name}{p.plusOne?' +1':''} <span style={{color:'var(--dim)'}}>· {status(p)}</span></span><button className="chip" onClick={()=>move(p.id)} aria-label={`Retirer ${p.name} de la table`}>Retirer</button></div>)}
            <button className="btn-ghost text-sm" disabled={occupants.length>0} onClick={()=>remove(t.number)}>Supprimer cette table</button>
          </article>;
        })}</div>
      </section>
    </div>
    <p className="text-sm" style={{color:'var(--dim)'}}>Les affectations utilisent les fiches existantes et leur historique. Les réglages de forme et de capacité sont enregistrés avec le mariage ; leur modification n’est pas annulée par l’historique des personnes.</p>
  </Page>;
}
