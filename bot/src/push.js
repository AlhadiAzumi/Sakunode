import webpush from 'web-push'
import { config } from './config.js'
import * as store from './store.js'

let configured = false
let warnedMissingKey = false

export function pushConfigured() {
  return Boolean(config.vapidPublicKey && config.vapidPrivateKey)
}

export async function pushSubscriptionCount(userId) {
  if (config.dryRun || !userId) return 0
  const subscriptions = await store.listPushSubscriptions(userId)
  return subscriptions.length
}

function configure() {
  if (configured) return true
  if (!pushConfigured()) {
    if (!warnedMissingKey) {
      console.error('[Web Push] Kunci VAPID belum terpasang. Set VAPID_PUBLIC_KEY dan VAPID_PRIVATE_KEY di Vercel bot, lalu deploy ulang.')
      warnedMissingKey = true
    }
    return false
  }
  webpush.setVapidDetails(config.vapidSubject, config.vapidPublicKey, config.vapidPrivateKey)
  configured = true
  return true
}

// Kirim Web Push ke semua perangkat yang terlanggan untuk satu user.
// Kegagalan satu perangkat tidak membatalkan notifikasi di tabel.
export async function sendPushToUser(userId, payload) {
  if (config.dryRun || !userId) return 0
  if (!configure()) return 0

  const subscriptions = await store.listPushSubscriptions(userId)
  if (!subscriptions.length) return 0

  const body = JSON.stringify(payload)
  const results = await Promise.allSettled(subscriptions.map((item) => webpush.sendNotification({
    endpoint: item.endpoint,
    keys: { p256dh: item.p256dh, auth: item.auth },
  }, body)))

  let sent = 0
  for (const [index, result] of results.entries()) {
    if (result.status === 'fulfilled') {
      sent += 1
      continue
    }
    const status = result.reason?.statusCode
    if (status === 404 || status === 410) {
      await store.removePushSubscription(userId, subscriptions[index].endpoint)
    }
    console.error('[Web Push] Gagal mengirim ke satu perangkat:', status || result.reason?.message || 'unknown')
  }
  return sent
}
