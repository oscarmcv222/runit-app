// sw.js — Run It offline support
//
// Keeps a copy of the app's own files on your phone so it opens with no signal
// (at the pool, on a ride). Your training and check-in data is NOT in here: it lives
// in the browser's own storage on the device and never leaves it.

const CACHE = 'run-it-v15';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-rb-180.png', './icon-rb-512.png', './food-db.json'];

// First visit: save the app's files.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// New version: clear out older saved copies.
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  // The app page: try the internet first so you get updates, fall back to the saved copy.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req.url, {cache:'no-store'})   // always ask GitHub for the newest version, so fixes arrive straight away
        .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Icons and other files: saved copy first, then the internet.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
