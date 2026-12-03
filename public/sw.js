/*
  Member portal service worker: makes the portal installable and lets it open fast and offline.

  - Pages: network first, so a new release shows at once; offline, the saved app shell opens instead.
  - The app's own files (scripts, styles, fonts, images): cached after first use. Vite gives built files
    content-hashed names, so a cached file never goes stale.
  - The member API (/api/...) is never cached: claims, cards and health details stay on the server, never on the device.

  Bump VERSION to drop every old cache on the next visit.
*/
const VERSION = 'v1'
const CACHE = `member-portal-${VERSION}`
const SHELL = new URL('./', self.registration.scope).href

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(SHELL, { cache: 'reload' })))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('member-portal-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  // other sites (maps, fonts CDNs) and the member API go straight to the network, uncached
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) return

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((cache) => cache.put(SHELL, copy))
          }
          return res
        })
        .catch(() => caches.match(SHELL).then((hit) => hit || Response.error())),
    )
    return
  }

  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone()
            caches.open(CACHE).then((cache) => cache.put(req, copy))
          }
          return res
        }),
    ),
  )
})
