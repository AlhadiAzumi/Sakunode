import { supabase } from './supabase'

// Kunci publik aman disimpan di klien. Private key hanya ada di bot/Vercel.
const DEFAULT_VAPID_PUBLIC_KEY = 'BNMpmrOdd-sf2mLTdD2qdYrFXqx1so9EpHflD47uuXNY-uJnnrYncWF5Fdb3p9L2rIuFo3NP9n0AhN_mQLFc9kc'
const vapidPublicKey = (import.meta.env.VITE_VAPID_PUBLIC_KEY || DEFAULT_VAPID_PUBLIC_KEY).trim()

function urlBase64ToUint8Array(value) {
  const padding = '='.repeat((4 - (value.length % 4)) % 4)
  const base64 = `${value}${padding}`.replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  return Uint8Array.from(raw, (char) => char.charCodeAt(0))
}

export function pushSupported() {
  return typeof window !== 'undefined'
    && 'Notification' in window
    && 'serviceWorker' in navigator
    && 'PushManager' in window
}

export function notificationPermission() {
  if (!pushSupported()) return 'unsupported'
  return Notification.permission
}

// Badge angka didukung di desktop dan iOS. Di Android Chrome, dot launcher
// muncul otomatis dari notifikasi yang masih aktif, jadi panggil ini aman
// walau tidak terlihat di platform tersebut.
export async function setAppBadge(count) {
  if (typeof navigator === 'undefined' || typeof navigator.setAppBadge !== 'function') return
  try {
    await navigator.setAppBadge(Math.max(0, Math.round(Number(count) || 0)))
  } catch {
    // Badge opsional. Kegagalannya tidak boleh mengganggu aplikasi.
  }
}

export async function pushStatus() {
  const supported = pushSupported()
  const permission = supported ? Notification.permission : 'unsupported'
  let subscribed = false
  if (supported && permission === 'granted') {
    try {
      const registration = await navigator.serviceWorker.ready
      subscribed = Boolean(await registration.pushManager.getSubscription())
    } catch {
      subscribed = false
    }
  }
  return { supported, permission, subscribed }
}

export async function sendTestPush() {
  const apiUrl = (import.meta.env.VITE_BOT_API_URL || '').replace(/\/$/, '')
  if (!apiUrl) throw new Error('Alamat bot belum dikonfigurasi.')
  if (!supabase) throw new Error('Masuk ke akun Sakunode dulu.')
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sesi login tidak ditemukan. Masuk lagi, ya.')

  let response
  try {
    response = await fetch(`${apiUrl}/api/push/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: '{}',
    })
  } catch {
    throw new Error(`Tidak bisa menghubungi bot di ${apiUrl}.`)
  }
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || 'Gagal mengirim notifikasi uji.')
  return payload
}

export async function enablePushNotifications(userId) {
  if (!userId) throw new Error('Masuk ke akun Sakunode dulu.')
  if (!pushSupported()) throw new Error('Browser ini belum mendukung notifikasi.')
  if (!vapidPublicKey) throw new Error('Kunci notifikasi belum tersedia.')

  const permission = notificationPermission() === 'default'
    ? await Notification.requestPermission()
    : notificationPermission()
  if (permission !== 'granted') throw new Error('Izin notifikasi belum diberikan.')

  const registration = await navigator.serviceWorker.ready
  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    })
  }

  const data = subscription.toJSON()
  const keys = data.keys || {}
  if (!data.endpoint || !keys.p256dh || !keys.auth) {
    throw new Error('Langganan notifikasi tidak lengkap.')
  }

  const { error } = await supabase.from('push_subscriptions').upsert({
    user_id: userId,
    endpoint: data.endpoint,
    p256dh: keys.p256dh,
    auth: keys.auth,
  }, { onConflict: 'user_id,endpoint' })
  if (error) throw error

  const { data: saved, error: checkError } = await supabase
    .from('push_subscriptions')
    .select('id')
    .eq('user_id', userId)
    .eq('endpoint', data.endpoint)
    .maybeSingle()
  if (checkError) throw checkError
  if (!saved) throw new Error('Langganan belum tersimpan. Coba jalankan ulang supabase/setup.sql.')

  return true
}
