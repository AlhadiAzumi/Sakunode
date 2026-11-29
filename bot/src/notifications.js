import { config } from './config.js'
import * as store from './store.js'
import { sendPushToUser } from './push.js'

// Dipanggil setelah transaksi berhasil tersimpan. Notifikasi tetap dibuat
// walaupun balasan WhatsApp ke user gagal dikirim Meta.
export async function notifyTransaction({ userId, title, body, sourceId = null }) {
  if (!userId) return null
  try {
    const record = await store.insertNotification({
      userId,
      title,
      body,
      type: 'transaction',
      sourceId,
    })
    if (record?.duplicate) return record
    if (!config.dryRun) {
      let unread = 1
      try {
        unread = await store.countUnreadNotifications(userId)
      } catch (error) {
        console.error('[Notifikasi] Gagal menghitung notifikasi belum dibaca:', error)
      }
      await sendPushToUser(userId, {
        title,
        body,
        url: '/dashboard',
        tag: 'sakunode-transaction',
        renotify: true,
        unread,
        icon: '/icon-192.png',
      })
    }
    return record
  } catch (error) {
    console.error('[Notifikasi] Gagal membuat notifikasi transaksi:', error)
    return null
  }
}
