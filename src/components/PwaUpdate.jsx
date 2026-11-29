import { useEffect, useState } from 'react'

export default function PwaUpdate() {
  const [update, setUpdate] = useState(null)

  useEffect(() => {
    const onAvailable = (event) => setUpdate(() => event.detail?.updateSW || null)
    if (window.__sakunodePendingUpdate) {
      setUpdate(() => window.__sakunodePendingUpdate)
      delete window.__sakunodePendingUpdate
    }
    window.addEventListener('sakunode:pwa-update', onAvailable)
    return () => window.removeEventListener('sakunode:pwa-update', onAvailable)
  }, [])

  if (!update) return null

  return (
    <div className="pwa-update" role="status">
      <div>
        <p className="pwa-update__title">Versi baru sudah tersedia</p>
        <p className="pwa-update__body">Perbarui Sakunode supaya tampilan terbaru langsung dipakai.</p>
      </div>
      <button type="button" className="pwa-update__button" onClick={() => update(true)}>
        Perbarui
      </button>
      <button
        type="button"
        className="pwa-update__close"
        onClick={() => setUpdate(null)}
        aria-label="Tutup pemberitahuan pembaruan"
      >
        ×
      </button>
    </div>
  )
}
