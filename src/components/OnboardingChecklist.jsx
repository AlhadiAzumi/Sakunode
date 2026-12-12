import PixelIcon from './PixelIcon'
import { useApp } from '../context/useApp'
import { dismissChecklist, isWhatsAppLinked, readChecklistDismissed } from '../lib/onboarding'
import { getInstallPrompt, isIosDevice, isStandaloneMode, readInstallDismissed } from '../lib/pwaInstall'

export default function OnboardingChecklist({ onOpenAdd, onOpenWhatsApp, onOpenData }) {
  const { mode, transactions, pushState, pushBusy, enablePush, showToast } = useApp()
  const dismissed = readChecklistDismissed(mode)
  const standalone = isStandaloneMode()
  const installDismissed = readInstallDismissed()
  const canInstall = !standalone && !installDismissed && (Boolean(getInstallPrompt()) || isIosDevice())
  const pushReady = Boolean(pushState?.subscribed && (pushState?.permission || 'default') === 'granted')
  const waLinked = isWhatsAppLinked() || transactions.some((tx) => tx.source === 'whatsapp')

  const steps = [
    {
      id: 'first-note',
      done: transactions.length > 0,
      title: 'Catat transaksi pertama',
      text: 'Mulai dari satu catatan supaya ringkasan langsung terisi.',
      action: { label: 'Catat sekarang', onClick: onOpenAdd },
    },
    ...(mode === 'cloud' ? [{
      id: 'whatsapp',
      done: waLinked,
      title: 'Hubungkan WhatsApp',
      text: 'Kirim catatan lewat chat, lalu otomatis masuk ke dashboard.',
      action: { label: waLinked ? 'Sudah terhubung' : 'Buka pengaturan', onClick: onOpenWhatsApp, disabled: waLinked },
    }] : []),
    ...(canInstall ? [{
      id: 'install',
      done: standalone,
      title: 'Pasang Sakunode',
      text: 'Buka lebih cepat dari layar utama seperti aplikasi.',
      action: { label: 'Lihat cara pasang', onClick: onOpenData },
    }] : []),
    ...(mode === 'cloud' && pushState?.supported ? [{
      id: 'push',
      done: pushReady,
      title: 'Aktifkan notifikasi',
      text: 'Dapatkan notifikasi saat catatan dari WhatsApp masuk.',
      action: {
        label: pushBusy ? 'Memproses...' : pushReady ? 'Sudah aktif' : 'Aktifkan',
        onClick: () => {
          if (pushReady || pushBusy) return
          enablePush()
        },
        disabled: pushBusy || pushReady,
      },
    }] : []),
  ]

  const doneCount = steps.filter((step) => step.done).length
  const allDone = steps.length > 0 && doneCount === steps.length

  // Checklist hanya untuk pengguna baru. Setelah beberapa catatan, panel ini
  // disembunyikan supaya tidak mengganggu pengguna lama.
  if (dismissed || allDone || transactions.length > 4) return null

  return (
    <section className="panel onboarding" aria-label="Langkah awal">
      <div className="onboarding__head">
        <div>
          <p className="onboarding__eyebrow"><PixelIcon name="sparkles" size={12} /> Mulai cepat</p>
          <h2 className="panel__title">Siapkan Sakunode</h2>
          <p className="onboarding__sub">{doneCount} dari {steps.length} langkah selesai.</p>
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label="Sembunyikan langkah awal"
          onClick={() => { dismissChecklist(mode); showToast('Langkah awal disembunyikan.'); }}
        >
          <PixelIcon name="close" size={14} />
        </button>
      </div>

      <div className="onboarding__list">
        {steps.map((step) => (
          <div className={`onboarding__item ${step.done ? 'is-done' : ''}`} key={step.id}>
            <span className="onboarding__check" aria-hidden="true">
              {step.done ? <PixelIcon name="check" size={13} /> : <span className="onboarding__dot" />}
            </span>
            <div className="onboarding__body">
              <strong>{step.title}</strong>
              <p>{step.text}</p>
            </div>
            <button
              type="button"
              className="button button--ghost onboarding__action"
              onClick={step.action.onClick}
              disabled={step.action.disabled}
            >
              {step.action.label}
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
