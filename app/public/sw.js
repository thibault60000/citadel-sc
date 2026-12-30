// minimal service worker: makes the site installable and keeps the home page for offline starts
const CACHE = 'citadelle-v2'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add('/')).catch(() => null))
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    Promise.all([
      caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
      // the page request leaves while the worker starts, instead of after: no delay added to a navigation
      self.registration.navigationPreload?.enable(),
    ]),
  )
  self.clients.claim()
})

// pages always come from the network (the preloaded answer when there is one); the cached home page only answers
// when offline
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return
  e.respondWith(
    (async () => {
      try {
        return (await e.preloadResponse) || (await fetch(e.request))
      } catch {
        return (await caches.match('/')) || Response.error()
      }
    })(),
  )
})

// a finished timer's notification (lib/timers/alerts.ts) brings back the site's tab, or opens the timers
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = e.notification.data?.url || '/timers'
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const tab = list.find((c) => new URL(c.url).origin === self.location.origin)
      if (tab) return tab.focus().then((c) => c.navigate?.(url).catch(() => null))
      return self.clients.openWindow(url)
    }),
  )
})
