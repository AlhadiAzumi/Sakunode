import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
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
    markNotificationRead, markAllNotificationsRead, pushBusy, pushTestBusy,
    pushState, pushPermission, enablePush, testPush,
  } = useApp()
  const permission = pushState?.permission || pushPermission
  const pushActive = Boolean(pushState?.subscribed && permission === 'granted')
  const [open, setOpen] = useState(false)
  const [panelStyle, setPanelStyle] = useState({ visibility: 'hidden' })
  const wrapper = useRef(null)
  const button = useRef(null)
  const panel = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    const updatePosition = () => {
      const rect = button.current?.getBoundingClientRect()
      if (!rect) return
      const width = Math.min(320, window.innerWidth - 24)
      const height = Math.min(panel.current?.offsetHeight || 440, window.innerHeight - 24)
      const left = Math.min(
        Math.max(12, rect.right - width),
        Math.max(12, window.innerWidth - width - 12),
      )
      const top = Math.min(
        Math.max(12, rect.bottom + 10),
        Math.max(12, window.innerHeight - height - 12),
      )
      setPanelStyle({ position: 'fixed', top, left, width })
    }

    const onPointerDown = (event) => {
      if (!wrapper.current?.contains(event.target) && !panel.current?.contains(event.target)) {
        setOpen(false)
      }
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)

    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(updatePosition) : null
    if (observer && panel.current) observer.observe(panel.current)

    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      if (observer) observer.disconnect()
    }
  }, [open])

  if (mode !== 'cloud' || !user) return null

  const panelView = open && typeof document !== 'undefined' && createPortal(
    <div
      ref={panel}
      className="notifications-panel"
      style={panelStyle}
      role="dialog"
      aria-label="Daftar notifikasi"
    >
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
        {pushActive && (
          <>
            <p className="notifications-panel__status">Notifikasi aktif di perangkat ini.</p>
            <button
              type="button"
              className="notifications-panel__enable"
              onClick={testPush}
              disabled={pushTestBusy}
            >
              {pushTestBusy ? 'Mengirim...' : 'Uji notifikasi'}
            </button>
          </>
        )}
        {permission === 'denied' && (
          <p className="notifications-panel__status">
            Izin diblokir. Ubah di pengaturan browser untuk mengaktifkan kembali.
          </p>
        )}
        {permission === 'unsupported' && (
          <p className="notifications-panel__status">Browser ini belum mendukung notifikasi.</p>
        )}
        {!pushActive && permission !== 'denied' && permission !== 'unsupported' && (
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
    </div>,
    document.body,
  )

  return (
    <div className="notification-bell" ref={wrapper}>
      <button
        type="button"
        ref={button}
        className="notification-bell__button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Buka notifikasi"
        aria-expanded={open}
        title="Notifikasi"
      >
        <Bell size={17} strokeWidth={2.2} />
        {unreadNotifications > 0 && (
          <span className="notification-bell__dot">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>
        )}
      </button>
      {panelView}
    </div>
  )
}
