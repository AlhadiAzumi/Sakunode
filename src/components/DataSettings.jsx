import { useState } from 'react'
import ConfirmDialog from './ConfirmDialog'
import PixelIcon from './PixelIcon'
import IconLegend from './IconLegend'
import { useApp } from '../context/useApp'
import { clearInstallPrompt, getInstallPrompt, isIosDevice, isStandaloneMode } from '../lib/pwaInstall'

export default function DataSettings() {
  const {
    mode, user, transactions, exportData, clearLocalData, signOut, showToast,
    pushState, pushBusy, enablePush,
  } = useApp()
  const [confirmClear, setConfirmClear] = useState(false)
  const [installMessage, setInstallMessage] = useState('')
  const [installPrompt, setInstallPrompt] = useState(() => getInstallPrompt())
  const standalone = isStandaloneMode()
  const ios = isIosDevice()

  const handleInstall = async () => {
    const prompt = getInstallPrompt() || installPrompt
    if (!prompt) {
      setInstallMessage(ios
        ? 'Buka menu Bagikan di Safari, lalu pilih Tambah ke Layar Utama.'
        : 'Buka menu browser (titik tiga), lalu pilih Pasang aplikasi atau Tambahkan ke layar utama.')
      return
    }
    setInstallMessage('')
    await prompt.prompt()
    await prompt.userChoice
    clearInstallPrompt()
    setInstallPrompt(null)
  }

  const handleEnablePush = () => enablePush()

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch (err) {
      showToast(err?.message || 'Gagal keluar.', 'error')
    }
  }

  const handleClear = () => {
    clearLocalData()
    setConfirmClear(false)
  }

  return (
    <>
      <section className="panel">
        <h2 className="panel__title">Akun &amp; data</h2>

        <div className="settings-row">
          <div className="settings-row__icon"><PixelIcon name="user" size={18} /></div>
          <div className="settings-row__body">
            <strong>Akun</strong>
            <span>{mode === 'cloud' ? (user?.email || 'Akun terhubung') : 'Perangkat ini (tanpa login)'}</span>
          </div>
          <span className={`mode-badge mode-badge--${mode}`}>{mode === 'cloud' ? 'Cloud' : 'Lokal'}</span>
        </div>

        <div className="settings-row">
          <div className="settings-row__icon"><PixelIcon name="package" size={18} /></div>
          <div className="settings-row__body">
            <strong>Jumlah catatan</strong>
            <span>{transactions.length} transaksi tersimpan</span>
          </div>
        </div>

        <div className="settings-actions">
          <button type="button" className="button button--outline" onClick={exportData}>
            <PixelIcon name="download" size={16} /> Unduh data (Excel)
          </button>
          {mode === 'cloud' ? (
            <button type="button" className="button button--ghost" onClick={handleSignOut}>
              <PixelIcon name="logout" size={16} /> Keluar akun
            </button>
          ) : (
            <button type="button" className="button button--danger-ghost" onClick={() => setConfirmClear(true)}>
              <PixelIcon name="trash" size={16} /> Hapus data lokal
            </button>
          )}
        </div>
      </section>

      <section className="panel">
        <h2 className="panel__title">Aplikasi &amp; notifikasi</h2>

        <div className="settings-row">
          <div className="settings-row__icon"><PixelIcon name="download" size={18} /></div>
          <div className="settings-row__body">
            <strong>Pasang aplikasi</strong>
            <span>{standalone ? 'Sakunode sudah dibuka sebagai aplikasi.' : 'Buka lebih cepat dari layar utama.'}</span>
          </div>
          {standalone ? (
            <span className="mode-badge mode-badge--cloud">Terpasang</span>
          ) : (
            <button type="button" className="button button--outline" onClick={handleInstall}>
              Pasang
            </button>
          )}
        </div>

        {installMessage && <p className="form-notice">{installMessage}</p>}

        {mode === 'cloud' && (
          <div className="settings-row">
            <div className="settings-row__icon"><PixelIcon name="zap" size={18} /></div>
            <div className="settings-row__body">
              <strong>Notifikasi catatan</strong>
              <span>
                {pushState?.subscribed
                  ? 'Aktif di perangkat ini.'
                  : pushState?.supported
                    ? 'Aktifkan supaya catatan baru langsung memberi kabar.'
                    : 'Browser ini belum mendukung notifikasi.'}
              </span>
            </div>
            {pushState?.subscribed ? (
              <span className="mode-badge mode-badge--cloud">Aktif</span>
            ) : pushState?.supported ? (
              <button type="button" className="button button--outline" onClick={handleEnablePush} disabled={pushBusy}>
                {pushBusy ? 'Memproses...' : 'Aktifkan'}
              </button>
            ) : null}
          </div>
        )}
      </section>

      <section className="panel">
        <h2 className="panel__title">Cara pakai Sakunode</h2>
        <ol className="howto">
          <li><span>1</span><div><strong>Catat sekali ketuk</strong><p>Pilih jenis, isi nominal. Selesai.</p></div></li>
          <li><span>2</span><div><strong>Lihat peta uangmu</strong><p>Arah uangmu tampil di beranda.</p></div></li>
          <li><span>3</span><div><strong>Baca insight</strong><p>Bandingkan pengeluaran tiap bulan.</p></div></li>
        </ol>
      </section>

      {mode === 'local' && (
        <section className="panel panel--tip">
          <span className="panel__tip-icon"><PixelIcon name="cloud" size={22} /></span>
          <div>
            <strong>Sinkron di semua perangkat?</strong>
            <p>Isi kunci Supabase di <code>.env</code>, lalu jalankan ulang aplikasi.</p>
          </div>
        </section>
      )}

      <IconLegend />
      <ConfirmDialog
        open={confirmClear}
        title="Hapus semua data lokal?"
        description="Semua catatan dan pengaturan di perangkat ini akan dihapus dan tidak bisa dikembalikan. Unduh data dulu kalau masih dibutuhkan."
        confirmLabel="Hapus semua"
        onCancel={() => setConfirmClear(false)}
        onConfirm={handleClear}
      />
    </>
  )
}
