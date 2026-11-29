import { useEffect, useState } from 'react'
import PixelIcon from './PixelIcon'

const DISMISS_KEY = 'sakunode-install-dismissed'

export default function InstallApp() {
  const [prompt, setPrompt] = useState(() => window.__sakunodeInstallPrompt || null)
  const [visible, setVisible] = useState(false)
  const [ios, setIos] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone
    if (standalone || window.sessionStorage?.getItem(DISMISS_KEY)) return undefined

    setIos(/iPad|iPhone|iPod/.test(window.navigator.userAgent || ''))
    setPrompt(window.__sakunodeInstallPrompt || null)

    const onPrompt = (event) => {
      event.preventDefault()
      window.__sakunodeInstallPrompt = event
      setPrompt(event)
      setMessage('')
    }
    const onInstalled = () => setVisible(false)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)

    const timer = setTimeout(() => setVisible(true), 1800)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!visible) return null

  const dismiss = () => {
    setVisible(false)
    try {
      window.sessionStorage?.setItem(DISMISS_KEY, '1')
    } catch {
      // Penyimpanan bisa diblokir, notifikasi tetap bisa ditutup untuk sesi ini.
    }
  }

  const install = async () => {
    if (!prompt) {
      setMessage(ios
        ? 'Buka Safari, ketuk Bagikan, lalu pilih Tambah ke Layar Utama.'
        : 'Chrome butuh sekitar 30 detik dan satu ketukan di halaman sebelum tombol ini aktif. Tunggu sebentar, lalu ketuk lagi.')
      return
    }

    setMessage('')
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    if (outcome === 'accepted') dismiss()
    window.__sakunodeInstallPrompt = null
    setPrompt(null)
  }

  return (
    <div className="fixed bottom-4 left-1/2 z-[60] w-[calc(100%-24px)] max-w-md -translate-x-1/2 sm:bottom-6">
      <div className="install-banner rounded-2xl border border-blue-100 bg-white/95 p-3.5 shadow-[0_18px_50px_rgba(15,23,42,0.18)] backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white">
            <PixelIcon name="download" size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-extrabold text-slate-900">Pasang Sakunode</p>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
              Satu ketuk, langsung jadi aplikasi.
            </p>
          </div>
          <button
            type="button"
            onClick={install}
            className="button button--primary shrink-0 px-3.5 py-2 text-[11.5px]"
          >
            Pasang
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Tutup"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <PixelIcon name="close" size={13} />
          </button>
        </div>
        {message && (
          <p className="mt-3 rounded-xl bg-blue-50 px-3 py-2 text-[11px] leading-snug text-blue-800">
            {message}
          </p>
        )}
      </div>
    </div>
  )
}
