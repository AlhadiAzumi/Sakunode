import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { useApp } from '../context/useApp'

function formatNotificationTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const time = date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  const today = new Date()
  const sameDay = date.toDateString() === today.toDateString()
  if (sameDay) return `Hari ini, ${time}`
  return `${date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}, ${time}`
}

export default function NotificationsBell() {
  const {
    mode, user, notifications, notificationsLoading, unreadNotifications,
    markNotificationRead, markAllNotificationsRead, pushBusy, pushPermission, enablePush,
  } = useApp()
  const [open, setOpen] = useState(false)
  const wrapper = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (event) => {
      if (!wrapper.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  if (mode !== 'cloud' || !user) return null

  return (
    <div className="notification-bell" ref={wrapper}>
      <button
        type="button"
        className="notification-bell__button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Buka notifikasi"
        aria-expanded={open}
      >
        <Bell size={17} strokeWidth={2.1} />
        {unreadNotifications > 0 && (
          <span className="notification-bell__dot">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>
        )}
      </button>

      {open && (
        <div className="notifications-panel" role="dialog" aria-label="Daftar notifikasi">
          <div className="notifications-panel__head">
            <div>
              <p className="notifications-panel__title">Notifikasi</p>
              <p className="notifications-panel__subtitle">
                {unreadNotifications > 0 ? `${unreadNotifications} belum dibaca` : 'Semua sudah dibaca'}
              </p>
            </div>
            {unreadNotifications > 0 && (
              <button type="button" className="notifications-panel__link" onClick={markAllNotificationsRead}>
                Tandai dibaca
              </button>
            )}
          </div>

          <div className="notifications-panel__list">
            {notificationsLoading && <p className="notifications-panel__empty">Memuat notifikasi...</p>}
            {!notificationsLoading && notifications.length === 0 && (
              <p className="notifications-panel__empty">Belum ada notifikasi.</p>
            )}
            {!notificationsLoading && notifications.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`notification-item${item.read_at ? '' : ' notification-item--unread'}`}
                onClick={() => { if (!item.read_at) markNotificationRead(item.id) }}
              >
                <div className="notification-item__top">
                  <span className="notification-item__title">{item.title}</span>
                  <span className="notification-item__time">{formatNotificationTime(item.created_at)}</span>
                </div>
                {item.body && <p className="notification-item__body">{item.body}</p>}
              </button>
            ))}
          </div>

          <div className="notifications-panel__footer">
            {pushPermission === 'granted' && (
              <p className="notifications-panel__status">Notifikasi aktif di perangkat ini.</p>
            )}
            {pushPermission === 'denied' && (
              <p className="notifications-panel__status">
                Izin diblokir. Ubah di pengaturan browser untuk mengaktifkan kembali.
              </p>
            )}
            {pushPermission !== 'granted' && pushPermission !== 'denied' && pushPermission !== 'unsupported' && (
              <button
                type="button"
                className="notifications-panel__enable"
                onClick={enablePush}
                disabled={pushBusy}
              >
                {pushBusy ? 'Mengaktifkan...' : 'Aktifkan notifikasi'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
