import { useEffect, useState } from 'react'
import PixelIcon from './PixelIcon'
import Reveal from './Reveal'

const DISMISS_KEY = 'sakunode-install-dismissed'

export default function InstallApp() {
  const [prompt, setPrompt] = useState(() => window.__sakunodeInstallPrompt || null)
  const [hidden, setHidden] = useState(false)
  const [ios, setIos] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone
    if (standalone || window.sessionStorage?.getItem(DISMISS_KEY)) {
      setHidden(true)
      return undefined
    }

    setIos(/iPad|iPhone|iPod/.test(window.navigator.userAgent || ''))
    setPrompt(window.__sakunodeInstallPrompt || null)

    const onPrompt = (event) => {
      event.preventDefault()
      window.__sakunodeInstallPrompt = event
      setPrompt(event)
      setMessage('')
    }
    const onInstalled = () => setHidden(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (hidden) return null

  const dismiss = () => {
    setHidden(true)
    try {
      window.sessionStorage?.setItem(DISMISS_KEY, '1')
    } catch {
      // Penyimpanan bisa diblokir, kartu tetap bisa ditutup untuk sesi ini.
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
    <Reveal delay={120} className="mx-auto mt-10 max-w-3xl rounded-3xl border border-blue-100 bg-white/90 p-5 shadow-[0_20px_50px_rgba(37,99,235,0.10)] backdrop-blur-xl sm:p-6">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-600 text-white">
          <PixelIcon name="download" size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-extrabold text-slate-900">Pasang Sakunode di perangkatmu</p>
          <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
            Satu ketuk, langsung terpasang seperti aplikasi.
          </p>
        </div>
        <button
          type="button"
          onClick={install}
          className="button button--primary shrink-0"
        >
          <PixelIcon name="download" size={16} /> Pasang aplikasi
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <PixelIcon name="close" size={14} />
        </button>
      </div>

      {message && (
        <p className="mt-4 rounded-2xl bg-blue-50 px-4 py-3 text-[11.5px] leading-relaxed text-blue-800">
          {message}
        </p>
      )}
    </Reveal>
  )
}
