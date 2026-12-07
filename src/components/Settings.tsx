import { useMemo, useRef, useState } from 'react';
import { Bell, Calendar, CloudSun, Cog, Download, ExternalLink, Globe2, Layers, Mail, MapPin, Maximize2, MessageCircle, Palette, Plus, Plug, RotateCw, Share2, Smartphone, Trash2, Upload, UserRound, Volume2, X, Check, Clock , Navigation, LocateFixed} from 'lucide-react';
import Page from './Page';
import { SimBadge } from './Wedding';
import { useApp } from '../lib/store';
import { THEMES } from '../lib/themes';
import { chime, soft, tick } from '../lib/sound';
import { dayStart, fmt, localTz, tzList } from '../lib/tz';
import { CALENDARS, COUNTRIES, fmtCal, upcomingHolidays } from '../lib/calendars';
import { LANGS, getLang, intlLocale, t, type Lang } from '../lib/i18n';
import { defaultLoc, weatherDay, ymd } from '../lib/weather';
import { routeBetween, tileUrl } from '../lib/worldmap';
import { parts } from '../lib/tz';
import { moon } from '../lib/astro';

const Toggle = ({ on, onChange, label }: { on: boolean; onChange: (b: boolean) => void; label: string }) => (
  <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="w-12 h-7 rounded-full relative transition shrink-0" style={{ background: on ? 'var(--accent)' : 'color-mix(in srgb, var(--fg) 14%, transparent)' }}>
    <span className="absolute top-[3px] rounded-full transition-all" style={{ width: 22, height: 22, left: on ? 23 : 3, background: '#fff' }} />
  </button>
);
const Row = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-4 py-2.5"><div className="min-w-0"><div className="text-[1.05rem]">{label}</div>{hint && <div className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>{hint}</div>}</div>{children}</div>
);
const Note = ({ children }: { children: React.ReactNode }) => <p className="text-[0.92rem]" style={{ color: 'var(--dim)' }}>{children}</p>;
const dn = (type: 'region' | 'calendar', code: string, fb: string) => { try { return new Intl.DisplayNames([intlLocale()], { type }).of(code) || fb; } catch { return fb; } };

const SECTIONS = [
  { id: 'general', label: 'Langue & région', Icon: Globe2 }, { id: 'calendars', label: 'Calendriers', Icon: Calendar }, { id: 'appearance', label: 'Apparence', Icon: Palette },
  { id: 'sky', label: 'Ciel & météo', Icon: CloudSun }, { id: 'integrations', label: 'Intégrations', Icon: Plug }, { id: 'data', label: 'Données', Icon: Layers }, { id: 'account', label: 'Compte & synchronisation', Icon: UserRound },
] as const;

function WorldClocks() {
  const st = useApp((s) => s.settings); const A = useApp.getState; const [z, setZ] = useState(''); const now = Date.now();
  return (
    <div className="space-y-2">
      <div className="lbl">{t('Horloges du monde')}</div>
      {st.extraTz.map((x) => <div key={x} className="flex items-center gap-3 text-[1rem]"><span className="flex-1">{x.replace(/_/g, ' ')}</span><span className="tabular-nums" style={{ color: 'var(--dim)' }}>{fmt(now, x, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span><button className="opacity-60 hover:opacity-100" onClick={() => A().setSettings({ extraTz: st.extraTz.filter((y) => y !== x) })} aria-label={t('Retirer')}><X size={16} /></button></div>)}
      <div className="flex gap-2"><select className="field" value={z} onChange={(e) => setZ(e.target.value)} aria-label={t('Ajouter un fuseau')}><option value="">{t('Ajouter un fuseau…')}</option>{tzList().map((x) => <option key={x}>{x}</option>)}</select><button className="btn-solid !px-3.5" disabled={!z} onClick={() => { if (z && !st.extraTz.includes(z)) A().setSettings({ extraTz: [...st.extraTz, z] }); setZ(''); }} aria-label={t('Ajouter')}><Plus size={17} /></button></div>
    </div>
  );
}

/* ---------------------------------------------------------------- Intégrations */
type Status = 'live' | 'device' | 'off';
interface Integ { id: string; name: string; cat: string; status: Status; desc: string; alt?: string; Icon: typeof Mail }
const CATALOG: Integ[] = [
  { id: 'weather', name: 'Météo · Open-Meteo', cat: 'Ciel & météo', status: 'live', Icon: CloudSun, desc: 'Prévisions jusqu’à 15 jours et observations passées, recherche de lieux. Sans clé et sans compte.' },
  { id: 'ics', name: 'Calendriers ICS', cat: 'Calendriers', status: 'live', Icon: Calendar, desc: 'Import et export .ics : Google Agenda, Outlook, Apple Calendrier, Thunderbird.' },
  { id: 'google-signin', name: 'Connexion Google', cat: 'Compte', status: 'live', Icon: UserRound, desc: 'Identification uniquement. Aucun accès à vos agendas, e-mails ou contacts.' },
  { id: 'storage', name: 'Base de données, synchronisation et fichiers', cat: 'Compte', status: 'live', Icon: Layers, desc: 'Vos moments, photos et réglages sont enregistrés et synchronisés entre vos appareils.' },
  { id: 'mail', name: 'E-mail', cat: 'Communication', status: 'device', Icon: Mail, desc: 'Ouvre votre application de messagerie avec un message prérempli. Vous relisez et envoyez vous-même.' },
  { id: 'whatsapp', name: 'WhatsApp', cat: 'Communication', status: 'device', Icon: MessageCircle, desc: 'Ouvre WhatsApp (application ou web) avec un message prérempli. Vous appuyez sur Envoyer.' },
  { id: 'sms', name: 'SMS', cat: 'Communication', status: 'device', Icon: Smartphone, desc: 'Ouvre l’application de messages de votre téléphone avec un texte prérempli.' },
  { id: 'notif', name: 'Notifications du navigateur', cat: 'Communication', status: 'device', Icon: Bell, desc: 'Vos rappels s’affichent aussi comme notifications tant que l’application est ouverte.' },
  { id: 'osm', name: 'Fond de carte & adresses · OpenStreetMap', cat: 'Lieux', status: 'live', Icon: MapPin, desc: 'Tuiles OpenStreetMap pour THE WORLD et recherche d’adresses (Nominatim). Sans clé ni compte. Envoie à OpenStreetMap la zone de carte affichée et vos recherches ; sans ce service, la carte reste schématique.' },
  { id: 'routing', name: 'Itinéraires · OpenStreetMap (FOSSGIS · OSRM)', cat: 'Lieux', status: 'live', Icon: Navigation, desc: 'Calcule routes et durées (voiture, marche) et recommande des heures de départ. Envoie les coordonnées de départ et d’arrivée. Désactivé par défaut : sans lui, aucune durée n’est calculée.' },
  { id: 'location', name: 'Partage de position', cat: 'Lieux', status: 'device', Icon: LocateFixed, desc: 'GPS de votre appareil avec votre autorisation. Désactivé par défaut, temporaire, révocable, limité aux membres des espaces que vous choisissez.' },
  { id: 'maps', name: 'Ouvrir dans Google Maps ou OpenStreetMap', cat: 'Lieux', status: 'device', Icon: MapPin, desc: 'Ouvre l’itinéraire ou le lieu dans un nouvel onglet.' },
  { id: 'gmaps', name: 'Google Maps · carte et itinéraires intégrés', cat: 'Lieux', status: 'off', Icon: MapPin, desc: 'Fond de carte, trafic et itinéraires Google dans l’application.', alt: 'OpenStreetMap ci-dessus est utilisé ; le bouton « Ouvrir dans Google Maps » reste disponible.' },
  { id: 'maplibre', name: 'MapLibre · fonds vectoriels personnalisés', cat: 'Lieux', status: 'off', Icon: Layers, desc: 'Styles de carte vectoriels hébergés.', alt: 'Les tuiles OpenStreetMap sont utilisées à la place, avec un cycle jour/nuit synchronisé sur le ciel.' },
  { id: 'transit', name: 'Horaires de trains et de vols', cat: 'Lieux', status: 'off', Icon: Layers, desc: 'Durées et retards en temps réel pour train et avion.', alt: 'Saisissez la durée du trajet : elle est prise en compte pour les heures de départ.' },
  { id: 'share', name: 'Partage natif', cat: 'Communication', status: 'device', Icon: Share2, desc: 'Partage un lien avec les applications de votre appareil.' },
  { id: 'gcal', name: 'Google Agenda · synchronisation directe', cat: 'Calendriers', status: 'off', Icon: Calendar, desc: 'Lire et écrire dans votre agenda Google automatiquement.', alt: 'Exportez votre agenda Google en .ics puis importez-le ici ; exportez vos moments en .ics pour les ajouter à Google Agenda.' },
  { id: 'stripe', name: 'Stripe · paiements en ligne', cat: 'Paiement', status: 'off', Icon: Layers, desc: 'Encaisser acomptes et paiements par carte.', alt: 'Le budget est un suivi déclaratif : aucun paiement n’est effectué ni simulé.' },
  { id: 'bank', name: 'Banque · Open Banking', cat: 'Paiement', status: 'off', Icon: Layers, desc: 'Rapprocher automatiquement vos dépenses.', alt: 'Saisissez et confirmez vos montants dans la page Budget.' },
  { id: 'esign', name: 'Signature électronique', cat: 'Paiement', status: 'off', Icon: Layers, desc: 'Faire signer devis et contrats en ligne.', alt: 'Joignez le contrat signé comme document du moment.' },
  { id: 'smtp', name: 'Envoi automatique d’e-mails', cat: 'Communication', status: 'off', Icon: Mail, desc: 'Envoyer invitations et relances depuis l’application (Gmail, SMTP, Mailchimp…).', alt: 'Utilisez le bouton E-mail ci-dessus : il prépare le message dans votre messagerie.' },
  { id: 'wabiz', name: 'WhatsApp Business API', cat: 'Communication', status: 'off', Icon: MessageCircle, desc: 'Messages WhatsApp envoyés automatiquement.', alt: 'Utilisez le lien WhatsApp ci-dessus : le message est prêt, vous l’envoyez.' },
  { id: 'twilio', name: 'SMS automatiques', cat: 'Communication', status: 'off', Icon: Smartphone, desc: 'Rappels par SMS envoyés par l’application (Twilio…).', alt: 'Utilisez le lien SMS ci-dessus.' },
  { id: 'drive', name: 'Google Drive · Dropbox', cat: 'Fichiers', status: 'off', Icon: Layers, desc: 'Lier des dossiers de documents ou de photos.', alt: 'Téléversez les fichiers directement dans un moment (3 Mo maximum).' },
  { id: 'work', name: 'Slack · Notion · Airtable', cat: 'Automatisation', status: 'off', Icon: Layers, desc: 'Synchroniser tâches et notes avec vos outils.', alt: 'Exportez vos données en JSON.' },
  { id: 'zap', name: 'Zapier · Make · webhooks', cat: 'Automatisation', status: 'off', Icon: Layers, desc: 'Déclencher des scénarios à chaque modification.', alt: 'Exportez vos données en JSON ou ICS.' },
  { id: 'spotify', name: 'Spotify · playlists', cat: 'Musique', status: 'off', Icon: Layers, desc: 'Relier les playlists du DJ aux moments.', alt: 'Ajoutez le lien de la playlist dans la description du moment.' },
  { id: 'visio', name: 'Zoom · Google Meet · Teams', cat: 'Visio', status: 'off', Icon: Layers, desc: 'Créer automatiquement les liens de visioconférence.', alt: 'Collez le lien de la visio dans le lieu du moment.' },
];
const ST: Record<Status, { l: string; c: string }> = { live: { l: 'Actif', c: '#86efac' }, device: { l: 'Via votre appareil', c: '#93c5fd' }, off: { l: 'Non disponible', c: '#fcd34d' } };

function Integrations() {
  const A = useApp.getState; const st = useApp((s) => s.settings); const user = useApp((s) => s.user); const sync = useApp((s) => s.sync);
  const [f, setF] = useState<'all' | Status>('all'); const [test, setTest] = useState(''); const [busy, setBusy] = useState(false);
  const icsRef = useRef<HTMLInputElement>(null);
  const [perm, setPerm] = useState<string>(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
  const loc = st.location ?? defaultLoc(st.tz);
  const wxOn = st.integrations?.weather !== false;
  const body = t('Bonjour, je vous écris depuis HORS LOGE.');
  const shareUrl = location.origin;
  const dl = (name: string, text: string, type: string) => { const u = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
  const counts = { all: CATALOG.length, live: CATALOG.filter((x) => x.status === 'live').length, device: CATALOG.filter((x) => x.status === 'device').length, off: CATALOG.filter((x) => x.status === 'off').length };
  const list = CATALOG.filter((x) => f === 'all' || x.status === f);
  const testWx = async () => { setBusy(true); setTest(''); try { const p = parts(Date.now(), st.tz); const r = await weatherDay(loc.lat, loc.lng, ymd(p.y, p.m, p.d), st.tz, ymd(p.y, p.m, p.d)); const h = r.hours.find((x) => x.t <= Date.now()) || r.hours[0]; setTest(h ? `${t('Connexion réussie')} · ${loc.name} · ${Math.round(h.temp)}°C` : t('Connexion réussie, sans donnée pour ce jour.')); } catch { setTest(t('Échec : réseau indisponible ou service injoignable.')); } finally { setBusy(false); } };
  const notif = async (on: boolean) => {
    if (!on) { A().setSettings({ notify: false }); return; }
    if (typeof Notification === 'undefined') { A().toast(t('Notifications non prises en charge par ce navigateur.'), { essential: true }); return; }
    const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission(); setPerm(p);
    if (p === 'granted') { A().setSettings({ notify: true }); try { new Notification('HORS LOGE', { body: t('Les rappels apparaîtront ici.') }); } catch { /* ignore */ } } else A().toast(t('Autorisation refusée : réactivez-la dans les réglages du navigateur.'), { essential: true });
  };
  const share = async () => { try { if (navigator.share) await navigator.share({ title: 'HORS LOGE', text: t('Le temps n’est plus une mesure. C’est un espace.'), url: shareUrl }); else { await navigator.clipboard.writeText(shareUrl); A().toast(t('Lien copié.')); } } catch { /* annulé */ } };
  const act = (id: string): React.ReactNode => {
    const linkCls = 'btn-ghost inline-flex items-center gap-2';
    switch (id) {
      case 'weather': return <div className="space-y-3"><Row label={t('Utiliser la météo réelle')}><Toggle label={t('Météo réelle')} on={wxOn} onChange={(b) => A().setSettings({ integrations: { ...st.integrations, weather: b } })} /></Row><div className="flex flex-wrap items-center gap-3"><button className="btn-solid" disabled={busy || !wxOn} onClick={() => void testWx()}>{busy ? t('Test…') : t('Tester la connexion')}</button><button className="btn-ghost" onClick={() => A().setPanel('sky')}>{t('Ouvrir Ciel & temps')}</button></div>{test && <p className="text-[0.95rem]" style={{ color: test.startsWith(t('Échec')) ? '#fcd34d' : '#86efac' }}>{test}</p>}</div>;
      case 'ics': return <div className="flex flex-wrap gap-2"><button className="btn-ghost" onClick={() => { const x = A().exportICS(false); if (!x.includes('BEGIN:VEVENT')) { A().toast(t('Aucun moment réel à exporter : la démonstration est exclue.'), { essential: true }); return; } dl('hors-loge.ics', x, 'text/calendar'); }}><Download size={16} className="inline mr-2 -mt-0.5" />{t('Exporter')}</button><button className="btn-ghost" onClick={() => icsRef.current?.click()}><Upload size={16} className="inline mr-2 -mt-0.5" />{t('Importer')}</button><input ref={icsRef} type="file" hidden accept=".ics,text/calendar" onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ''; if (!x) return; const r = new FileReader(); r.onload = () => A().toast(A().importICS(String(r.result)), { essential: true }); r.readAsText(x); }} /></div>;
      case 'google-signin': return <div className="flex flex-wrap items-center gap-3"><span className="text-[0.98rem]">{user ? user.email : t('Non connecté')}</span><button className="btn-ghost" onClick={() => A().setPanel('account')}>{user ? t('Mon compte') : t('Se connecter')}</button></div>;
      case 'storage': return <div className="flex flex-wrap items-center gap-3"><span className="inline-flex items-center gap-2 text-[0.98rem]"><span className="w-2.5 h-2.5 rounded-full" style={{ background: sync === 'synced' ? '#86efac' : sync === 'saving' ? 'var(--glow)' : '#fbbf24' }} />{sync === 'synced' ? t('Synchronisé') : sync === 'saving' ? t('Synchronisation…') : sync === 'offline' ? t('Hors connexion') : t('Synchronisation à relancer')}</span><button className="btn-ghost" onClick={() => void A().pushNow()}>{t('Synchroniser')}</button></div>;
      case 'mail': return <a className={linkCls} href={`mailto:?subject=${encodeURIComponent('HORS LOGE')}&body=${encodeURIComponent(body + '\n' + shareUrl)}`}><Mail size={16} />{t('Écrire un e-mail')}</a>;
      case 'whatsapp': return <a className={linkCls} href={`https://wa.me/?text=${encodeURIComponent(body + ' ' + shareUrl)}`} target="_blank" rel="noreferrer"><MessageCircle size={16} />{t('Ouvrir WhatsApp')}<ExternalLink size={13} /></a>;
      case 'sms': return <a className={linkCls} href={`sms:?&body=${encodeURIComponent(body)}`}><Smartphone size={16} />{t('Écrire un SMS')}</a>;
      case 'notif': return <div className="space-y-2"><Row label={t('Doubler les rappels en notifications')}><Toggle label={t('Notifications')} on={!!st.notify && perm === 'granted'} onChange={(b) => void notif(b)} /></Row><Note>{perm === 'unsupported' ? t('Non pris en charge par ce navigateur.') : perm === 'denied' ? t('Autorisation refusée dans le navigateur.') : perm === 'granted' ? t('Autorisées.') : t('Autorisation non encore demandée.')}</Note></div>;
      case 'maps': return <a className={linkCls} href={`https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=12/${loc.lat}/${loc.lng}`} target="_blank" rel="noreferrer"><MapPin size={16} />{loc.name}<ExternalLink size={13} /></a>;
      case 'osm': return <div className="space-y-3"><Row label={t('Utiliser OpenStreetMap')}><Toggle label="OpenStreetMap" on={st.integrations?.osm !== false} onChange={(b) => A().setSettings({ integrations: { weather: true, ...st.integrations, osm: b } })} /></Row><div className="flex flex-wrap items-center gap-3"><button className="btn-solid" disabled={busy || st.integrations?.osm === false} onClick={() => { setBusy(true); setTest(''); const im = new Image(); const to = setTimeout(() => { setBusy(false); setTest('Pas de réponse : fond schématique utilisé.'); }, 9000); im.onload = () => { clearTimeout(to); setBusy(false); setTest('Connexion réussie : tuiles OpenStreetMap reçues.'); }; im.onerror = () => { clearTimeout(to); setBusy(false); setTest('Service indisponible : fond schématique utilisé.'); }; im.src = tileUrl(13, 4247, 2883) + '?t=' + Date.now(); }}>{busy ? t('Test…') : t('Tester la connexion')}</button>{test && <span className="text-[0.95rem]">{test}</span>}</div></div>;
      case 'routing': return <div className="space-y-3"><Row label={t('Calculer les itinéraires')}><Toggle label="Itinéraires" on={st.integrations?.routing === true} onChange={(b) => A().setSettings({ integrations: { weather: true, ...st.integrations, routing: b } })} /></Row><div className="flex flex-wrap items-center gap-3"><button className="btn-solid" disabled={busy || st.integrations?.routing !== true} onClick={async () => { setBusy(true); setTest(''); try { const r = await routeBetween({ lat: 45.764, lng: 4.8357 }, { lat: 45.7715, lng: 4.851 }, 'car'); setTest(r ? `Connexion réussie : ${r.min} min, ${r.km.toFixed(1)} km.` : 'Connexion réussie, sans itinéraire.'); } catch { setTest('Service indisponible.'); } finally { setBusy(false); } }}>{busy ? t('Test…') : t('Tester la connexion')}</button>{test && <span className="text-[0.95rem]">{test}</span>}</div></div>;
      case 'location': return <button className="btn-ghost inline-flex items-center gap-2" onClick={() => { A().setPanel(null); A().openWorld({ focus: { view: 'position' } }); }}><LocateFixed size={16} />{t('Gérer le partage de position')}</button>;
      case 'share': return <button className="btn-ghost inline-flex items-center gap-2" onClick={() => void share()}><Share2 size={16} />{t('Partager HORS LOGE')}</button>;
      default: return null;
    }
  };
  return (
    <div className="space-y-5">
      <div className="card space-y-2"><div className="lbl">{t('Brancher des services')}</div>
        <p className="text-[1rem]">{t('Voici ce qui fonctionne réellement, ce qui passe par votre appareil, et ce qui n’est pas disponible. Aucune clé d’API n’est demandée : cette application ne peut pas stocker de secrets tiers.')}</p>
        <div className="flex flex-wrap gap-2 pt-1">{([['all', 'Tous'], ['live', 'Actifs'], ['device', 'Via votre appareil'], ['off', 'Non disponibles']] as const).map(([id, l]) => <button key={id} className={`chip ${f === id ? 'chip-on' : ''}`} onClick={() => setF(id)}>{t(l)} · {counts[id]}</button>)}</div></div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {list.map((x) => { const dynOff = (x.id === 'osm' && st.integrations?.osm === false) || (x.id === 'routing' && st.integrations?.routing !== true); const sc = { c: dynOff ? '#fcd34d' : ST[x.status].c, l: dynOff ? 'Désactivé' : ST[x.status].l }; return (
          <div key={x.id} className="card space-y-3 flex flex-col">
            <div className="flex items-start gap-3"><span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: `color-mix(in srgb, ${sc.c} 18%, transparent)` }}><x.Icon size={22} style={{ color: sc.c }} /></span>
              <div className="min-w-0 flex-1"><div className="text-[1.08rem] font-semibold leading-snug">{t(x.name)}</div><div className="text-[0.85rem]" style={{ color: 'var(--dim)' }}>{t(x.cat)}</div></div>
              <span className="inline-flex items-center gap-1.5 text-[0.8rem] font-medium rounded-full px-2.5 py-1 shrink-0" style={{ background: `color-mix(in srgb, ${sc.c} 16%, transparent)`, color: sc.c }}>{x.status === 'off' || dynOff ? <X size={13} /> : <Check size={13} />}{t(sc.l)}</span></div>
            <p className="text-[0.98rem]" style={{ color: 'var(--dim)' }}>{t(x.desc)}</p>
            {x.status === 'off' ? <div className="space-y-1.5 mt-auto"><p className="text-[0.9rem]" style={{ color: '#fcd34d' }}>{t('Nécessite une clé d’API ou un secret serveur : cette application n’en stocke ni n’en demande.')}</p>{x.alt && <p className="text-[0.92rem]"><b>{t('Alternative')} :</b> {t(x.alt)}</p>}</div> : <div className="mt-auto">{act(x.id)}</div>}
          </div>); })}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Écran principal */
export default function SettingsSheet() {
  const A = useApp.getState;
  const st = useApp((s) => s.settings), sync = useApp((s) => s.sync), user = useApp((s) => s.user), dirty = useApp((s) => s.dirty), sec = useApp((s) => s.settingsSec);
  const jsonRef = useRef<HTMLInputElement>(null), icsRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge'); const [confirmErase, setConfirmErase] = useState(false); const [tzq, setTzq] = useState('');
  const tzs = useMemo(() => tzList(), []);
  const tzOpts = useMemo(() => { const q = tzq.trim().toLowerCase().replace(/ /g, '_'); const l = q ? tzs.filter((z) => z.toLowerCase().includes(q)) : tzs; return l.includes(st.tz) ? l : [st.tz, ...l]; }, [tzs, tzq, st.tz]);
  const now = Date.now();
  const lang = getLang();
  const dl = (name: string, text: string, type: string) => { const u = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
  const readFile = (f: File, cb: (t: string) => void) => { const r = new FileReader(); r.onload = () => cb(String(r.result)); r.readAsText(f); };
  const time = (v: number) => `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
  const pm = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };
  const syncLbl = { idle: t('En attente'), saving: t('Synchronisation…'), synced: dirty ? t('Modifications locales') : t('Synchronisé'), offline: t('Hors connexion · enregistré sur cet appareil'), error: t('Synchronisation à relancer') }[sync];
  const loc = st.location ?? defaultLoc(st.tz);
  const hols = st.holidays ? upcomingHolidays(st.holidays, now, st.tz, 6) : [];
  const dow = (i: number) => fmt(Date.UTC(2023, 0, 1 + i, 12), 'UTC', { weekday: 'narrow' });
  const dowL = (i: number) => fmt(Date.UTC(2023, 0, 1 + i, 12), 'UTC', { weekday: 'long' });

  const nav = (
    <div className="lg:sticky lg:top-28"><div className="flex lg:flex-col gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1" role="tablist" aria-label={t('Sections des réglages')}>
      {SECTIONS.map((s) => { const on = sec === s.id; return <button key={s.id} role="tab" aria-selected={on} onClick={() => A().openSettings(s.id)} className="shrink-0 flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition" style={{ background: on ? 'var(--fg)' : 'var(--glass)', color: on ? 'var(--ink)' : 'var(--fg)', boxShadow: on ? undefined : 'inset 0 0 0 1px var(--glass-b)' }}><s.Icon size={20} /><span className="text-[1rem] font-medium whitespace-nowrap">{t(s.label)}</span></button>; })}
    </div></div>
  );

  return (
    <Page title={t('Réglages')} kicker={t('Toute l’application')} wide onClose={() => A().setPanel(null)} aside={nav}>
      {sec === 'general' && <>
        <section className="card space-y-4">
          <div className="lbl">{t('Langue')}</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{LANGS.map((l) => <button key={l.id} onClick={() => A().setSettings({ lang: l.id as Lang })} aria-pressed={lang === l.id} className={`chip !rounded-2xl !py-3 text-left ${lang === l.id ? 'chip-on' : ''}`}><div className="font-semibold">{l.native}</div><div className="text-[0.82rem] opacity-70 uppercase">{l.id}</div></button>)}</div>
          <Note>{t('Dates, heures et nombres suivent la langue. Les menus principaux, les réglages et Ciel & temps sont traduits ; les pages du mode Mariage et du Live restent en français pour l’instant. Les commandes en langage naturel comprennent le français uniquement.')}</Note>
        </section>
        <section className="card space-y-3">
          <div className="lbl">{t('Fuseau horaire')}</div>
          <div className="grid sm:grid-cols-[1fr_1.4fr] gap-3"><input className="field" placeholder={t('Filtrer : Paris, Tokyo, New_York…')} value={tzq} onChange={(e) => setTzq(e.target.value)} aria-label={t('Filtrer les fuseaux')} /><select className="field" value={st.tz} onChange={(e) => A().setSettings({ tz: e.target.value })} aria-label={t('Fuseau horaire')}>{tzOpts.map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}</select></div>
          <div className="flex flex-wrap items-center gap-3"><span className="serif text-[1.6rem] tabular-nums">{fmt(now, st.tz, { hour: '2-digit', minute: '2-digit', hour12: st.hour12 })}</span><span style={{ color: 'var(--dim)' }}>{fmt(now, st.tz, { weekday: 'long', day: 'numeric', month: 'long' })}</span>{st.tz !== localTz() && <button className="chip ml-auto" onClick={() => A().setSettings({ tz: localTz() })}>{t('Utiliser celui de l’appareil')} · {localTz()}</button>}</div>
          <Note>{t('Changements d’heure d’été et d’hiver gérés automatiquement pour chaque fuseau.')}</Note>
          <WorldClocks />
        </section>
        <section className="card space-y-1">
          <div className="lbl">{t('Format')}</div>
          <Row label={t('Format horaire')}><select className="field !w-auto" value={st.hour12 ? '12' : '24'} onChange={(e) => A().setSettings({ hour12: e.target.value === '12' })}><option value="24">24 h</option><option value="12">12 h</option></select></Row>
          <Row label={t('Premier jour de la semaine')}><select className="field !w-auto" value={st.weekStart} onChange={(e) => A().setSettings({ weekStart: +e.target.value as 0 | 1 })}><option value={1}>{dowL(1)}</option><option value={0}>{dowL(0)}</option></select></Row>
          <Row label={t('Année de naissance')} hint={st.birthSet ? t('Échelle « Vie »') : t('À régler pour l’échelle « Vie »')}><input className="field !w-28" inputMode="numeric" defaultValue={st.birthYear} onBlur={(e) => { const y = parseInt(e.target.value, 10); if (y > 1900 && y <= new Date().getFullYear()) A().setSettings({ birthYear: y, birthSet: true }); else e.target.value = String(st.birthYear); }} /></Row>
          <Row label={t('Taux horaire par défaut')}><div className="flex gap-2 items-center"><input className="field !w-24" inputMode="decimal" defaultValue={st.hourlyRate} onBlur={(e) => { const n = parseFloat(e.target.value.replace(',', '.')); if (n >= 0) A().setSettings({ hourlyRate: n }); }} /><input className="field !w-16" defaultValue={st.currency} aria-label={t('Devise')} onBlur={(e) => e.target.value.trim() && A().setSettings({ currency: e.target.value.trim().slice(0, 3) })} /></div></Row>
        </section>
      </>}

      {sec === 'calendars' && <>
        <section className="card space-y-3">
          <div className="lbl">{t('Calendrier secondaire')}</div>
          <p className="text-[1rem]" style={{ color: 'var(--dim)' }}>{t('Affiche la date dans un second calendrier à côté de la date grégorienne (cadran, journée, Ciel & temps). Les calculs de semaines et de mois restent grégoriens.')}</p>
          <select className="field" value={st.calSecondary || ''} onChange={(e) => A().setSettings({ calSecondary: e.target.value })} aria-label={t('Calendrier secondaire')}><option value="">{t('Aucun')}</option>{CALENDARS.map((c) => <option key={c.id} value={c.id}>{dn('calendar', c.id, c.fr)}</option>)}</select>
          {st.calSecondary && <div className="card !p-4"><div className="text-[0.82rem] uppercase tracking-[.06em]" style={{ color: 'var(--dim)' }}>{t('Aujourd’hui')}</div><div className="serif text-[1.4rem]">{fmtCal(now, st.tz, st.calSecondary)}</div></div>}
        </section>
        <section className="card space-y-3">
          <div className="lbl">{t('Jours fériés')}</div>
          <select className="field" value={st.holidays || ''} onChange={(e) => A().setSettings({ holidays: e.target.value })} aria-label={t('Pays des jours fériés')}><option value="">{t('Aucun')}</option>{COUNTRIES.map((c) => <option key={c.id} value={c.id}>{dn('region', c.id, c.fr)}{c.id === 'US' ? ' · federal' : ''}</option>)}</select>
          {hols.length > 0 && <div className="space-y-1.5">{hols.map((h, i) => <div key={i} className="flex gap-3 text-[1rem]"><span className="tabular-nums w-32 shrink-0" style={{ color: 'var(--dim)' }}>{fmt(h.ts, 'UTC', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span><span>{h.name}</span></div>)}</div>}
          <Note>{t('Calculés sur votre appareil à partir des règles nationales (jours fixes, Pâques, jours de semaine). Jours nationaux uniquement : pas de fêtes régionales.')}</Note>
        </section>
        <section className="card space-y-1">
          <div className="lbl">{t('Lune')}</div>
          <Row label={t('Afficher la phase de lune')} hint={`${t(moon(now).name)} · ${Math.round(moon(now).illum * 100)} %`}><Toggle label={t('Phase de lune')} on={st.moonOn !== false} onChange={(b) => A().setSettings({ moonOn: b })} /></Row>
        </section>
        <section className="card space-y-3">
          <div className="lbl">{t('Disponibilités')}</div>
          <p className="text-[0.98rem]" style={{ color: 'var(--dim)' }}>{t('Utilisées pour le temps libre et la détection des conflits.')}</p>
          <div className="flex gap-2 items-center"><input type="time" className="field !w-auto" style={{ colorScheme: 'dark' }} value={time(st.availability.start)} aria-label={t('Début')} onChange={(e) => e.target.value && A().setSettings({ availability: { ...st.availability, start: pm(e.target.value) } })} /><span>–</span><input type="time" className="field !w-auto" style={{ colorScheme: 'dark' }} value={time(st.availability.end)} aria-label={t('Fin')} onChange={(e) => e.target.value && A().setSettings({ availability: { ...st.availability, end: pm(e.target.value) } })} /></div>
          <div className="flex gap-1.5">{[1, 2, 3, 4, 5, 6, 0].map((i) => <button key={i} aria-label={dowL(i)} aria-pressed={st.availability.days.includes(i)} className={`w-10 h-10 rounded-full text-[0.95rem] font-medium ${st.availability.days.includes(i) ? 'chip-on' : ''}`} style={{ boxShadow: 'inset 0 0 0 1px var(--glass-b)' }} onClick={() => A().setSettings({ availability: { ...st.availability, days: st.availability.days.includes(i) ? st.availability.days.filter((d) => d !== i) : [...st.availability.days, i] } })}>{dow(i).toUpperCase()}</button>)}</div>
        </section>
        <section className="card space-y-1">
          <div className="lbl">{t('Règles de dépendance')}</div>
          <Row label={t('Propager les déplacements')} hint={t('Recalcule les moments liés quand l’un d’eux bouge')}><Toggle label={t('Propager')} on={st.rules.propagate} onChange={(b) => A().setSettings({ rules: { ...st.rules, propagate: b } })} /></Row>
          <Row label={t('Tampon entre moments')} hint={t('Minutes minimales pour le temps libre')}><input className="field !w-24" inputMode="numeric" defaultValue={st.rules.minBuffer} onBlur={(e) => A().setSettings({ rules: { ...st.rules, minBuffer: Math.max(0, parseInt(e.target.value, 10) || 0) } })} /></Row>
          <Note>{t('Règle fixe : un engagement confirmé avec d’autres personnes n’est jamais modifié silencieusement.')}</Note>
        </section>
        <section className="card space-y-3"><div className="lbl">{t('Autres calendriers')}</div><p className="text-[1rem]" style={{ color: 'var(--dim)' }}>{t('Google Agenda, Outlook, Apple Calendrier : importez ou exportez un fichier .ics.')}</p><button className="btn-ghost" onClick={() => A().openSettings('integrations')}>{t('Voir les intégrations')}</button></section>
      </>}

      {sec === 'appearance' && <section className="card space-y-3">
        <div className="lbl">{t('Apparence du cadran')}</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{Object.values(THEMES).map((th) => (
          <button key={th.id} onClick={() => A().setSettings({ theme: th.id })} className="text-left rounded-2xl p-3.5 transition" style={{ boxShadow: st.theme === th.id ? 'inset 0 0 0 2px var(--glow)' : 'inset 0 0 0 1px var(--glass-b)', background: th.vars.bg }} aria-pressed={st.theme === th.id}>
            <div className="flex gap-1 mb-2">{[th.vars.fg, th.vars.accent, th.vars.glow].map((c, i) => <span key={i} className="w-3.5 h-3.5 rounded-full" style={{ background: c }} />)}</div>
            <div className="text-[1rem] font-medium" style={{ color: th.vars.fg }}>{t(th.label)}</div></button>))}</div>
        <Row label={t('Couleur d’accent')}><div className="flex gap-2 items-center flex-wrap justify-end">{['#6366f1', '#8b5cf6', '#06b6d4', '#f43f5e', '#f59e0b', '#10b981'].map((c) => <button key={c} aria-label={`${t('Accent')} ${c}`} onClick={() => A().setSettings({ accent: c })} className="w-7 h-7 rounded-full border-2" style={{ background: c, borderColor: st.accent === c ? 'var(--fg)' : 'transparent' }} />)}<input type="color" aria-label={t('Couleur personnalisée')} className="w-8 h-8 bg-transparent border-0 p-0" value={st.accent} onChange={(e) => A().setSettings({ accent: e.target.value })} /></div></Row>
        <Row label={t('Secondes au centre')}><Toggle label={t('Secondes')} on={st.showSeconds} onChange={(b) => A().setSettings({ showSeconds: b })} /></Row>
        <Row label={t('Date au centre')}><Toggle label={t('Date')} on={st.showDate} onChange={(b) => A().setSettings({ showDate: b })} /></Row>
        <Row label={t('Graduations numérotées')}><Toggle label={t('Numéros')} on={st.showNumerals} onChange={(b) => A().setSettings({ showNumerals: b })} /></Row>
        <Row label={t('Lignes de causalité')}><Toggle label={t('Lignes')} on={st.showLinks} onChange={(b) => A().setSettings({ showLinks: b })} /></Row>
        <Row label={t('Temps disponible lumineux')}><Toggle label={t('Temps libre')} on={st.showFree} onChange={(b) => A().setSettings({ showFree: b })} /></Row>
        <Row label={t('Animations')} hint={t('Désactive pulsations et flux lumineux')}><select className="field !w-auto" value={st.motion} onChange={(e) => A().setSettings({ motion: e.target.value as 'full' })} aria-label={t('Animations')}><option value="full">{t('Complètes')}</option><option value="reduced">{t('Réduites')}</option></select></Row>
        <Row label={t('Sons')} hint={t('Tic-tac, carillon d’heure et de début de moment')}><div className="flex gap-2 items-center"><select className="field !w-auto" value={st.sound} onChange={(e) => { A().setSettings({ sound: e.target.value as 'off' }); if (e.target.value !== 'off') chime(); }} aria-label={t('Sons')}><option value="off">{t('Silence')}</option><option value="ticks">{t('Tic-tac')}</option><option value="chime">{t('Carillons')}</option><option value="all">{t('Tout')}</option></select><button className="btn-ghost !p-2.5" onClick={() => { tick(); setTimeout(soft, 200); }} aria-label={t('Écouter')}><Volume2 size={17} /></button></div></Row>
        <button className="btn-ghost w-full" onClick={() => A().setArt(true)}><Maximize2 size={16} className="inline mr-2 -mt-0.5" />{t('Afficher l’horloge en plein écran')}</button>
      </section>}

      {sec === 'sky' && <>
        <section className="card space-y-3">
          <div className="lbl">{t('Lieu')}</div>
          <div className="flex items-center gap-3"><MapPin size={20} style={{ color: 'var(--glow)' }} /><div className="flex-1"><div className="text-[1.15rem] font-semibold">{loc.name}</div><div className="text-[0.9rem]" style={{ color: 'var(--dim)' }}>{loc.lat.toFixed(2)}°, {loc.lng.toFixed(2)}° {!st.location && '· ' + t('selon le fuseau')}</div></div><button className="btn-solid" onClick={() => A().setPanel('sky')}>{t('Choisir sur Ciel & temps')}</button></div>
        </section>
        <section className="card space-y-1">
          <Row label={t('Météo réelle')} hint={t('Open-Meteo : sans clé, sans compte')}><Toggle label={t('Météo réelle')} on={st.integrations?.weather !== false} onChange={(b) => A().setSettings({ integrations: { ...st.integrations, weather: b } })} /></Row>
          <Row label={t('Ambiance du ciel sur toute l’application')} hint={t('Les nuages de fond suivent le ciel réel de votre lieu')}><Toggle label={t('Ambiance du ciel')} on={!!st.sky?.ambient} onChange={(b) => A().setSettings({ sky: { live: true, ...st.sky, ambient: b } })} /></Row>
        </section>
        <button className="btn-solid w-full !py-3.5" onClick={() => A().setPanel('sky')}><CloudSun size={18} className="inline mr-2 -mt-0.5" />{t('Ouvrir Ciel & temps')}</button>
      </>}

      {sec === 'integrations' && <Integrations />}

      {sec === 'data' && <>
        <section className="card space-y-3">
          <div className="lbl">{t('Import et export')}</div>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-ghost" onClick={() => dl('hors-loge.json', A().exportJSON(false), 'application/json')}><Download size={16} className="inline mr-2 -mt-0.5" />{t('JSON (mes données)')}</button>
            <button className="btn-ghost" onClick={() => dl('hors-loge-complet.json', A().exportJSON(true), 'application/json')}><Download size={16} className="inline mr-2 -mt-0.5" />{t('JSON (avec démo)')}</button>
            <button className="btn-ghost" onClick={() => { const x = A().exportICS(false); if (!x.includes('BEGIN:VEVENT')) { A().toast(t('Aucun moment réel à exporter : la démonstration est exclue.'), { essential: true }); return; } dl('hors-loge.ics', x, 'text/calendar'); }}><Download size={16} className="inline mr-2 -mt-0.5" />{t('Calendrier ICS')}</button>
            <button className="btn-ghost" onClick={() => dl('hors-loge-demo.ics', A().exportICS(true), 'text/calendar')}><Download size={16} className="inline mr-2 -mt-0.5" />{t('ICS (avec démo)')}</button>
            <button className="btn-ghost col-span-2" onClick={() => icsRef.current?.click()}><Upload size={16} className="inline mr-2 -mt-0.5" />{t('Importer un fichier ICS')}</button>
          </div>
          <div className="flex gap-2 items-center flex-wrap"><button className={`chip ${mode === 'merge' ? 'chip-on' : ''}`} onClick={() => setMode('merge')}>{t('Fusionner')}</button><button className={`chip ${mode === 'replace' ? 'chip-on' : ''}`} onClick={() => setMode('replace')}>{t('Remplacer tout')}</button><button className="btn-ghost flex-1" onClick={() => jsonRef.current?.click()}><Upload size={16} className="inline mr-2 -mt-0.5" />{t('Importer JSON')}</button></div>
          <input ref={jsonRef} type="file" hidden accept="application/json,.json" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) readFile(f, (x) => A().toast(A().importJSON(x, mode), { essential: true })); }} />
          <input ref={icsRef} type="file" hidden accept=".ics,text/calendar" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) readFile(f, (x) => A().toast(A().importICS(x), { essential: true })); }} />
        </section>
        <section className="card space-y-3">
          <div className="lbl">{t('Démonstration')}</div>
          <div className="grid grid-cols-2 gap-2"><button className="btn-ghost" onClick={() => A().purgeDemo()}>{t('Supprimer la démo')}</button><button className="btn-ghost" onClick={() => void A().reloadDemo()}><RotateCw size={15} className="inline mr-2 -mt-0.5" />{t('Recharger la démo')}</button></div>
          <Note>{t('Les moments, personnes et liens de démonstration portent le badge « démo » et restent séparés de vos données réelles.')}</Note>
        </section>
        <section className="card space-y-3">
          <div className="lbl">{t('Mode Mariage')}</div>
          <p className="text-[1rem]" style={{ color: 'var(--dim)' }}>{t('Univers séparé : le mariage fictif de Camille & Gabriel (26 juin 2027, 80 invités, 12 prestataires, 7 lieux, budget de 25 000 €).')} <SimBadge /></p>
          <div className="grid sm:grid-cols-2 gap-2"><button className="btn-solid" onClick={() => A().setUniverse('wedding')}>{t('Ouvrir le mode Mariage')}</button><button className="btn-ghost" onClick={() => { A().loadWedding(); A().toast(t('Mariage de démonstration rechargé.')); }}>{t('Recharger la démonstration')}</button></div>
        </section>
        <section className="card space-y-3">
          {!confirmErase ? <button className="btn-ghost w-full" style={{ color: '#f9a8d4' }} onClick={() => setConfirmErase(true)}><Trash2 size={16} className="inline mr-2 -mt-0.5" />{t('Effacer toutes mes données')}</button>
            : <div className="space-y-2"><p>{t('Cela supprime définitivement votre espace sur le serveur et sur cet appareil.')}</p><div className="flex gap-2"><button className="btn-ghost flex-1" onClick={() => setConfirmErase(false)}>{t('Annuler')}</button><button className="btn-solid flex-1 !bg-[#be3b4a]" onClick={() => void A().eraseAll()}>{t('Tout effacer')}</button></div></div>}
        </section>
      </>}

      {sec === 'account' && <>
        <section className="card space-y-3">
          <div className="lbl">{t('Synchronisation')}</div>
          <div className="flex items-center gap-3 text-[1.05rem]"><span className="w-2.5 h-2.5 rounded-full" style={{ background: sync === 'synced' ? '#86efac' : sync === 'saving' ? 'var(--glow)' : '#fbbf24' }} />{syncLbl}<button className="btn-ghost ml-auto" onClick={() => void A().pushNow()}>{t('Synchroniser')}</button></div>
          <button className="btn-ghost w-full" onClick={() => A().setPanel('account')}>{user ? `${t('Mon compte')} · ${user.email}` : t('Se connecter ou créer un compte')}</button>
        </section>
        <section className="card space-y-2">
          <div className="lbl">{t('Vos données')}</div>
          <p className="text-[1rem]" style={{ color: 'var(--dim)' }}>{t('Sans compte, votre espace est lié à ce navigateur par une clé secrète anonyme. Avec un compte, il est protégé par authentification côté serveur. Les espaces partagés ne transmettent que vos plages occupées.')}</p>
          <button className="btn-ghost" onClick={() => A().openSettings('data')}>{t('Exporter ou effacer mes données')}</button>
        </section>
        <section className="card space-y-2"><div className="lbl">{t('À propos')}</div><p className="text-[1rem]" style={{ color: 'var(--dim)' }}><Cog size={15} className="inline mr-1.5 -mt-0.5" />HORS LOGE · {t('Le temps n’est plus une mesure. C’est un espace.')}</p><button className="btn-ghost" onClick={() => A().openSettings('integrations')}><Clock size={15} className="inline mr-2 -mt-0.5" />{t('Ce qui est réel, ce qui est simulé')}</button></section>
      </>}
    </Page>
  );
}
