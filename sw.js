const CACHE_NAME = 'mbe-app-shell-v4';
const BASE = self.registration.scope;
const OFFLINE = new URL('offline.html', BASE).href;
const SHELL = ['index.html','style.css','app.js','config.js','pwa.js','hub.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','offline.html'].map(path => new URL(path, BASE).href);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(names => Promise.all(names.filter(name => name.startsWith('mbe-app-shell-') && name !== CACHE_NAME).map(name => caches.delete(name)))),
    self.clients.claim()
  ]));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  // Only static files on our GitHub Pages site. Never intercept Supabase auth,
  // authenticated data, uploaded files or third-party CDN responses.
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(new URL(BASE).pathname)) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
    return;
  }
  if (!SHELL.includes(url.href)) return;
  event.respondWith(fetch(req).then(response => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(req, copy)));
    }
    return response;
  }).catch(() => caches.match(req)));
});
