const CACHE = 'horsloge-v2';
const MEDIA = 'horsloge-media-v1';
const MEDIA_MAX = 700;
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/favicon.svg', '/manifest.webmanifest']).catch(() => undefined))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== MEDIA).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.startsWith('/api/')) return;
  /* fonds de carte (tuiles visitées) et plans/photos de lieux : consultables hors connexion */
  if (url.hostname === 'tile.openstreetmap.org' || (url.hostname.endsWith('.supabase.co') && url.pathname.includes('/storage/v1/object/public/'))) {
    e.respondWith(caches.open(MEDIA).then(async (c) => {
      const hit = await c.match(req);
      const net = fetch(req).then((res) => { if (res && (res.status === 200 || res.type === 'opaque')) { c.put(req, res.clone()).then(() => c.keys()).then((ks) => { if (ks.length > MEDIA_MAX) return Promise.all(ks.slice(0, ks.length - MEDIA_MAX).map((k) => c.delete(k))); }).catch(() => undefined); } return res; }).catch(() => hit || Response.error());
      return hit || net;
    }));
    return;
  }
  const ok = url.origin === self.location.origin || url.hostname.endsWith('gstatic.com') || url.hostname.endsWith('googleapis.com');
  if (!ok) return;
  e.respondWith(
    fetch(req).then((res) => { if (res && (res.status === 200 || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req).then((m) => m || (req.mode === 'navigate' ? caches.match('/') : undefined)))
  );
});

self.addEventListener('message', (e) => {
  if (!e.data || e.data.type !== 'cache') return;
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all((e.data.urls || []).map((u) => c.add(u).catch(() => undefined)))));
});
