import { useEffect, useState } from 'react'
import PixelIcon from './PixelIcon'
import Reveal from './Reveal'

const DISMISS_KEY = 'sakunode-install-dismissed'

export default function InstallApp() {
  const [prompt, setPrompt] = useState(null)
  const [hidden, setHidden] = useState(false)
  const [ios, setIos] = useState(false)

  useEffect(() => {
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone
    if (standalone || window.sessionStorage?.getItem(DISMISS_KEY)) {
      setHidden(true)
      return undefined
    }

    setIos(/iPad|iPhone|iPod/.test(window.navigator.userAgent || ''))

    const onPrompt = (event) => {
      event.preventDefault()
      setPrompt(event)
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
    if (!prompt) return
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    if (outcome === 'accepted') dismiss()
  }

  const hint = ios
    ? 'Di Safari, ketuk Bagikan lalu pilih Tambah ke Layar Utama.'
    : prompt
      ? 'Buka seperti aplikasi, data tetap sinkron dengan web.'
      : 'Buka menu browser, lalu pilih Install Sakunode.'

  return (
    <Reveal delay={120} className="mx-auto mt-10 max-w-3xl rounded-3xl border border-blue-100 bg-white/90 p-5 shadow-[0_20px_50px_rgba(37,99,235,0.10)] backdrop-blur-xl sm:p-6">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-600 text-white">
          <PixelIcon name="download" size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-extrabold text-slate-900">Pasang Sakunode di perangkatmu</p>
          <p className="mt-1 text-[12px] leading-relaxed text-slate-500">{hint}</p>
        </div>
        {!ios && prompt && (
          <button
            type="button"
            onClick={install}
            className="shrink-0 rounded-full bg-blue-600 px-4 py-2.5 text-[12px] font-bold text-white transition hover:bg-blue-700"
          >
            Pasang aplikasi
          </button>
        )}
        {!ios && !prompt && (
          <span className="shrink-0 rounded-full bg-slate-100 px-3.5 py-2 text-[11px] font-bold text-slate-500">
            Lewat menu browser
          </span>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <PixelIcon name="close" size={14} />
        </button>
      </div>
    </Reveal>
  )
}
