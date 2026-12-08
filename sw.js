/* Service worker — Le Hijâb et le Dévoilement : lecture hors ligne.
   Tout le livre est téléchargé à la première visite. Ensuite, chaque page s'affiche depuis
   l'appareil et se met à jour en arrière-plan quand il y a du réseau.
   Nouveau fichier dans le site : l'ajouter à FILES et changer VERSION. */
const VERSION = '8696864bfa44';
const PREFIX = 'hijab-livre-';
const CACHE = PREFIX + VERSION;
const FILES = [
 "./",
 "01-epitre-i-le-hijab-et-le-devoilement-dans-le-livr.html",
 "02-le-danger-de-la-participation-de-la-femme-a-l-ho.html",
 "03-introduction-de-l-auteur.html",
 "04-chapitre-premier-refutation-des-preuves-de-ceux.html",
 "05-chapitre-deuxieme-les-preuves-de-l-obligation-du.html",
 "06-chapitre-troisieme-deuxiemement-la-sounnah-proph.html",
 "07-chapitre-quatrieme-troisiemement-les-recits-beni.html",
 "08-chapitre-cinquieme-quatriemement-les-recits-rapp.html",
 "09-chapitre-sixieme-cinquiemement-les-paroles-des-s.html",
 "10-chapitre-septieme-sixiemement-citations-diverses.html",
 "11-complement-la-musulmane-peut-elle-paraitre-devan.html",
 "12-epitre-iii-la-tenue-de-la-femme-et-son-influence.html",
 "13-la-solution.html",
 "14-avant-propos-de-l-epitre.html",
 "15-des-verites-qu-il-faut-exposer.html",
 "16-la-femme.html",
 "17-le-hijab.html",
 "18-l-obligation-du-hijab-pour-la-femme-musulmane.html",
 "19-conclusion.html",
 "assets/app.js",
 "assets/style.css",
 "fonts/amiri-arabic-400-normal.woff2",
 "fonts/amiri-arabic-700-normal.woff2",
 "fonts/amiri-latin-400-normal.woff2",
 "fonts/amiri-latin-700-normal.woff2",
 "fonts/amiri-latin-ext-400-normal.woff2",
 "fonts/amiri-latin-ext-700-normal.woff2",
 "fonts/fonts.css",
 "fonts/marcellus-latin-400-normal.woff2",
 "fonts/marcellus-latin-ext-400-normal.woff2",
 "fonts/source-sans-3-latin-400-normal.woff2",
 "fonts/source-sans-3-latin-600-normal.woff2",
 "fonts/source-sans-3-latin-ext-400-normal.woff2",
 "fonts/source-sans-3-latin-ext-600-normal.woff2",
 "fonts/source-serif-4-latin-400-italic.woff2",
 "fonts/source-serif-4-latin-400-normal.woff2",
 "fonts/source-serif-4-latin-600-normal.woff2",
 "fonts/source-serif-4-latin-ext-400-italic.woff2",
 "fonts/source-serif-4-latin-ext-400-normal.woff2",
 "fonts/source-serif-4-latin-ext-600-normal.woff2",
 "icons/apple-touch-icon.png",
 "icons/favicon-32.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-192.png",
 "icons/icon-maskable-512.png",
 "index.html",
 "manifest.webmanifest",
 "pwa.css",
 "pwa.js"
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    let done = 0;
    const queue = FILES.slice();
    const worker = async () => {
      while (queue.length) {
        const url = queue.shift();
        // un téléchargement interrompu reprend où il en était à la visite suivante
        if (!(await cache.match(url))) {
          const res = await fetch(new Request(url, { cache: 'reload' }));
          if (!res.ok) throw new Error(url + ' : ' + res.status);
          await cache.put(url, res);
        }
        done++;
        const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
        clients.forEach(c => c.postMessage({ type: 'pwa-progress', done, total: FILES.length }));
      }
    };
    await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // almeldawy.github.io est partagé entre plusieurs sites : ne supprimer que les anciens caches de ce livre
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req.url, { cache: 'no-cache' }).then(async res => {
      if (res.ok && !res.redirected) await cache.put(req.url.split(/[?#]/)[0], res.clone());
      return res;
    }).catch(() => null);
    if (hit) { event.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    if (req.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
    return Response.error();
  })());
});
