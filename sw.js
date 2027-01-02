'use strict';

// Fa funzionare Todubbles senza connessione.
// Con la connessione si usa sempre la versione più recente; senza, l'ultima copia scaricata.
const COPIA = 'todubbles-32';
const FILE = [
  './', 'style.css', 'testi.js', 'icone-categorie.js', 'cellule.js', 'sincro.js', 'scambio.js', 'postino.js', 'guida.js', 'app.js', 'manifest.webmanifest',
  'librerie/qrcode.js', 'librerie/firebase-app.js', 'librerie/firebase-auth.js', 'librerie/firebase-firestore.js',
  'caratteri/google-sans.woff2', 'caratteri/google-sans-est.woff2', 'caratteri/google-sans-cirillico.woff2', 'caratteri/google-sans-hindi.woff2', 'caratteri/google-sans-arabo.woff2',
  'caratteri/arco.woff', 'caratteri/cherry-bomb-one.woff2', 'caratteri/cherry-bomb-one-est.woff2',
  'caratteri/montserrat.woff2', 'caratteri/montserrat-est.woff2',
  'caratteri/rubik-cirillico.woff2', 'caratteri/montserrat-cirillico.woff2', 'caratteri/baloo-hindi.woff2', 'caratteri/poppins-hindi.woff2',
  'caratteri/baloo-arabo.woff2', 'caratteri/cairo-arabo.woff2', 'caratteri/cherry-bomb-one-kana.woff2',
  'audio/Audio_bolla.mp3', 'sfondi/chiaro.webp', 'sfondi/scuro.webp',
  'icone/icona-mail.png', 'icone/icona-guida.png', 'icone/icona-ingranaggio.png',
  'icone/icona.svg', 'icone/icona-192.png', 'icone/icona-512.png', 'icone/icona-piena-512.png', 'icone/icona-apple-180.png'
];
const INDIRIZZI = new Set(FILE.map(f => new URL(f, self.registration.scope).href));
const ATTESA = 4000;  // con una rete lentissima, dopo 4 secondi si usa la copia

self.addEventListener('install', e => {
  e.waitUntil(caches.open(COPIA).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nomi => Promise.all(nomi.filter(n => n.startsWith('todubbles-') && n !== COPIA).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const indirizzo = new URL(e.request.url);
  indirizzo.search = indirizzo.hash = '';
  indirizzo.pathname = indirizzo.pathname.replace(/\/index\.html$/, '/');
  if (!INDIRIZZI.has(indirizzo.href)) return;  // il resto non riguarda l'app

  const rete = fetch(indirizzo.href, { cache: 'no-cache' }).then(async risposta => {
    if (!risposta.ok) throw new Error(risposta.status);
    const copia = risposta.clone();
    await caches.open(COPIA).then(c => c.put(indirizzo.href, copia)).catch(() => {});
    return risposta;
  });
  const salvata = () => caches.match(indirizzo.href, { cacheName: COPIA });
  e.waitUntil(rete.catch(() => {}));
  e.respondWith((async () => {
    const lenta = new Promise(r => setTimeout(r, ATTESA)).then(salvata).then(c => c ?? rete);
    try { return await Promise.race([rete, lenta]); }
    catch { return await salvata() ?? Response.error(); }
  })());
});
