import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

precacheAndRoute(self.__WB_MANIFEST || [])
cleanupOutdatedCaches()

// Halaman privasi & ketentuan punya file statis sendiri, jangan diarahkan ke SPA.
registerRoute(new NavigationRoute(
  createHandlerBoundToURL('/index.html'),
  { denylist: [/^\/privacy/, /^\/terms/, /^\/api\//] },
))

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('push', (event) => {
  let payload = {}
  if (event.data) {
    try {
      payload = event.data.json()
    } catch {
      payload = { body: event.data.text() }
    }
  }

  const url = new URL(payload.url || '/dashboard', self.location.origin)
  const title = payload.title || 'Sakunode'
  const rawUnread = Number(payload.unread)
  const unread = Number.isFinite(rawUnread) ? Math.max(0, Math.round(rawUnread)) : 1
  const options = {
    body: payload.body || '',
    icon: payload.icon || '/icon-192.png',
    badge: '/icon-192.png',
    tag: payload.tag || 'sakunode',
    renotify: Boolean(payload.renotify),
    data: { url: url.href },
  }

  const badgeTask = typeof self.navigator?.setAppBadge === 'function'
    ? self.navigator.setAppBadge(unread).catch(() => {})
    : Promise.resolve()

  event.waitUntil(Promise.all([
    self.registration.showNotification(title, options),
    badgeTask,
  ]))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || '/dashboard', self.location.origin)

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const existing = windows.find((item) => item.url.startsWith(self.location.origin) && 'focus' in item)
      if (existing) {
        if (existing.url !== url.href && 'navigate' in existing) {
          return existing.navigate(url.href).then(() => existing.focus()).catch(() => existing.focus())
        }
        return existing.focus()
      }
      if (self.clients.openWindow) return self.clients.openWindow(url.href)
      return undefined
    }),
  )
})
