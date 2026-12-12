const DISMISS_KEY = 'sakunode-install-dismissed-until'

export function isStandaloneMode() {
  if (typeof window === 'undefined') return false
  return Boolean(window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone)
}

export function isIosDevice() {
  if (typeof window === 'undefined') return false
  return /iPad|iPhone|iPod/.test(window.navigator.userAgent || '')
}

export function getInstallPrompt() {
  if (typeof window === 'undefined') return null
  return window.__sakunodeInstallPrompt || null
}

export function clearInstallPrompt() {
  if (typeof window !== 'undefined') window.__sakunodeInstallPrompt = null
}

export function readInstallDismissed() {
  try {
    const value = Number(localStorage.getItem(DISMISS_KEY) || 0)
    return Number.isFinite(value) && value > Date.now()
  } catch {
    return false
  }
}

export function dismissInstallPrompt(days = 7) {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + days * 24 * 60 * 60 * 1000))
  } catch {
    // Penyimpanan bisa diblokir; cukup sembunyikan untuk sesi ini.
  }
}
