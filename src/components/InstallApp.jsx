import { useEffect, useState } from 'react'
import PixelIcon from './PixelIcon'

export default function InstallApp() {
  const [prompt, setPrompt] = useState(null)
  const [installed, setInstalled] = useState(false)
  const [ios, setIos] = useState(false)

  useEffect(() => {
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone
    if (standalone) {
      setInstalled(true)
      return undefined
    }

    setIos(/iPad|iPhone|iPod/.test(window.navigator.userAgent || ''))
    const onPrompt = (event) => {
      event.preventDefault()
      setPrompt(event)
    }
    const onInstalled = () => {
      setInstalled(true)
      setPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return null

  const install = async () => {
    if (!prompt) return
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    if (outcome === 'accepted') setPrompt(null)
  }

  return (
    <section className="panel">
      <h2 className="panel__title">Pasang di perangkat</h2>
      <p>Pakai Sakunode seperti aplikasi, tetap sinkron dengan web.</p>
      {ios ? (
        <p className="install-app__hint">Di Safari, ketuk Bagikan lalu pilih Tambah ke Layar Utama.</p>
      ) : prompt ? (
        <button type="button" className="button button--primary" onClick={install}>
          <PixelIcon name="download" size={16} /> Pasang aplikasi
        </button>
      ) : (
        <p className="install-app__hint">Buka menu browser, lalu pilih Install Sakunode.</p>
      )}
    </section>
  )
}
