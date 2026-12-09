/* Crescent Care service worker
   Network-first: always tries the latest files, falls back to the cache when offline.
   Bump VERSION when you change the list of pre-cached files. */
const VERSION = 'cc-v14';
const CORE = [
  './', './index.html', './manifest.webmanifest',
  './assets/css/main.css', './assets/css/ds.css', './assets/css/themes/partner-in.css', './assets/css/themes/provider.css', './assets/css/themes/member.css', './assets/css/themes/hr.css', './assets/css/login.css', './assets/js/login-shell.js', './assets/js/hero-viz.js', './assets/js/ui.js', './assets/fonts/figtree-latin-wght.woff2', './assets/fonts/bricolage-latin-wght.woff2', './assets/js/core.js', './assets/js/charts.js', './assets/js/data.js',
  './assets/js/member.js', './assets/js/cases.js', './assets/js/wellness.js', './assets/js/briefings.js', './assets/js/assistant.js', './assets/js/demo.js', './assets/vendor/qrcode.js',
  './assets/brand/logo.png', './assets/icons/icon-192.png', './assets/icons/icon-512.png',
  './member/login.html', './member/dashboard.html', './member/card.html', './member/family.html',
  './member/utilization.html', './member/claims.html', './member/hospitals.html', './member/doctor.html', './member/profile.html', './member/care.html', './member/activity.html'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
