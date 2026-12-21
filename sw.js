// Tiene in memoria la schermata dell'app (non i dati) così si apre anche con rete debole.
// Cambia il numero di versione quando aggiorni index.html: le app installate si aggiornano da sole.
const VERSIONE = 'magazzino-v23';
const FOTO = 'magazzino-foto';   // le foto dei prodotti restano salvate anche quando cambia la versione
const FILE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'logo-barra.png'];

self.addEventListener('install', e => {
  // {cache:'reload'} salta la cache del browser, così si scarica davvero la versione nuova
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSIONE && x !== FOTO).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  // foto prodotti da Google Drive: copia salvata sul telefono, se manca la scarico
  if (req.method === 'GET' && url.hostname === 'drive.google.com' && url.pathname === '/thumbnail') {
    e.respondWith(caches.open(FOTO).then(c => c.match(req).then(s => s || fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }))));
    return;
  }
  if (req.method !== 'GET' || url.origin !== location.origin) return;   // i dati del foglio passano sempre dalla rete
  const pagina = req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  if (pagina) {
    // la pagina dell'app: prima la rete (versione più recente), la copia salvata solo se la rete non risponde entro 4 secondi
    e.respondWith(caches.open(VERSIONE).then(c => {
      const rete = fetch(req, { cache: 'no-store' }).then(r => { if (r.ok) c.put('index.html', r.clone()); return r; });
      const attesa = new Promise(ok => setTimeout(ok, 4000)).then(() => c.match('index.html'));
      return Promise.race([rete.catch(() => c.match('index.html')), attesa.then(x => x || rete)]);
    }));
    return;
  }
  // icone e manifest: copia salvata subito, aggiornata in sottofondo
  e.respondWith(caches.open(VERSIONE).then(c => c.match(req).then(salvata => {
    const rete = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => salvata);
    return salvata || rete;
  })));
});
