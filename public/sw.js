// Service worker simple: la app abre aunque haya mala señal.
const CACHE = 'ba-v2';
// Carpeta donde vive la app: "/" en local, "/barrio-accesible/" en GitHub Pages.
const ROOT = new URL('./', self.location).pathname;
const SLASH = ROOT === '/' ? '' : '/'; // Pages usa barra final en las páginas
const SHELL = [ROOT, ROOT + 'comercios' + SLASH, ROOT + 'manifest.webmanifest', ROOT + 'icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Mapas (teselas): primero caché, así se ven las calles ya visitadas sin conexión.
  if (/basemaps\.cartocdn\.com/.test(u.host)) {
    e.respondWith(caches.open('ba-tiles').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  if (u.origin !== location.origin) return;
  // Páginas y archivos propios: red primero, caché si no hay señal.
  e.respondWith(fetch(e.request).then(r => { if (r.ok && (e.request.mode === 'navigate' || u.pathname.startsWith(ROOT + '_next/static'))) caches.open(CACHE).then(c => c.put(e.request, r.clone())); return r; }).catch(() => caches.match(e.request).then(m => m || caches.match(ROOT))));
});
