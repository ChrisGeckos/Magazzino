// Tiene in memoria la schermata dell'app (non i dati) così si apre subito, anche con rete debole.
// Cambia il numero di versione quando aggiorni index.html, così i telefoni scaricano la nuova.
const VERSIONE = 'magazzino-v9';
const FILE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSIONE).map(x => caches.delete(x)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;   // i dati del foglio passano sempre dalla rete
  // mostra subito la copia salvata e intanto scarica quella nuova per la prossima apertura
  e.respondWith(caches.open(VERSIONE).then(c => c.match(e.request).then(salvata => {
    const rete = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => salvata);
    return salvata || rete;
  })));
});
