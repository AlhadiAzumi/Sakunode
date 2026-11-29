import { useEffect, useState } from 'react'
import PixelIcon from './PixelIcon'

const DISMISS_KEY = 'sakunode-install-dismissed'

export default function InstallApp() {
  const [prompt, setPrompt] = useState(null)
  const [visible, setVisible] = useState(false)
  const [ios, setIos] = useState(false)

  useEffect(() => {
    if (window.sessionStorage?.getItem(DISMISS_KEY)) return undefined
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone
    if (standalone) return undefined

    setIos(/iPad|iPhone|iPod/.test(window.navigator.userAgent || ''))

    const onPrompt = (event) => {
      event.preventDefault()
      setPrompt(event)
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
      // Penyimpanan bisa diblokir, banner tetap bisa ditutup untuk sesi ini.
    }
  }

  const install = async () => {
    if (!prompt) return
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    if (outcome === 'accepted') dismiss()
  }

  const hint = ios
    ? 'Di Safari, ketuk Bagikan lalu Tambah ke Layar Utama.'
    : prompt
      ? 'Pakai seperti aplikasi, tetap sinkron dengan web.'
      : 'Buka menu browser, lalu pilih Install Sakunode.'

  return (
    <div className="fixed bottom-4 left-1/2 z-[60] w-[calc(100%-24px)] max-w-md -translate-x-1/2 sm:bottom-6">
      <div className="install-banner flex items-center gap-3 rounded-2xl border border-blue-100 bg-white/95 p-3 shadow-[0_18px_50px_rgba(15,23,42,0.18)] backdrop-blur-xl">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white">
          <PixelIcon name="download" size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-extrabold text-slate-900">Pasang Sakunode</p>
          <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{hint}</p>
        </div>
        {!ios && prompt && (
          <button
            type="button"
            onClick={install}
            className="shrink-0 rounded-full bg-blue-600 px-3.5 py-2 text-[11.5px] font-bold text-white transition hover:bg-blue-700"
          >
            Pasang
          </button>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <PixelIcon name="close" size={13} />
        </button>
      </div>
    </div>
  )
}
