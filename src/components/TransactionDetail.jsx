import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import CategoryIcon from './CategoryIcon'
import ConfirmDialog from './ConfirmDialog'
import PixelIcon from './PixelIcon'
import { getCategory, isSavingsTx } from '../lib/categories'
import { formatDateLabel, formatRupiah } from '../lib/format'

const FOCUSABLE = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export default function TransactionDetail({ tx, onClose, onEdit, onDuplicate, onDelete }) {
  const titleId = useId()
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const previousFocus = useRef(null)
  const closeHandler = useRef(onClose)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  closeHandler.current = onClose

  useEffect(() => {
    if (!tx) return undefined
    previousFocus.current = document.activeElement
    const frame = requestAnimationFrame(() => closeRef.current?.focus())

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeHandler.current?.()
        return
      }
      if (event.key !== 'Tab') return
      const items = Array.from(panelRef.current?.querySelectorAll(FOCUSABLE) || [])
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
      if (previousFocus.current instanceof HTMLElement) previousFocus.current.focus()
    }
  }, [tx])

  useEffect(() => { setConfirming(false); setDeleting(false) }, [tx?.id])

  if (!tx || typeof document === 'undefined') return null

  const category = getCategory(tx.type, tx.category)
  const savings = isSavingsTx(tx)
  const typeLabel = savings ? 'Tabungan' : tx.type === 'income' ? 'Uang masuk' : 'Uang keluar'
  const amountPrefix = savings ? '+ ' : tx.type === 'income' ? '+ ' : '- '
  const amountTone = savings ? 'savings' : tx.type
  const sourceLabel = tx.source === 'whatsapp' ? 'WhatsApp' : 'Web'

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await onDelete?.(tx.id)
      setConfirming(false)
    } finally {
      setDeleting(false)
    }
  }

  return createPortal(
    <div
      className="modal-backdrop detail-backdrop"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.() }}
    >
      <div
        ref={panelRef}
        className="modal detail-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="detail-sheet__handle" aria-hidden="true" />
        <div className="detail-sheet__header">
          <div className="detail-sheet__heading">
            <span
              className="detail-sheet__icon"
              style={{ background: `${category.color}1F`, color: category.color }}
              aria-hidden="true"
            >
              <CategoryIcon category={category} size={22} />
            </span>
            <div>
              <p className="detail-sheet__eyebrow">{typeLabel}</p>
              <h2 id={titleId} className="detail-sheet__title">{category.label}</h2>
            </div>
          </div>
          <button
            type="button"
            ref={closeRef}
            className="icon-button"
            onClick={onClose}
            aria-label="Tutup detail catatan"
          >
            <PixelIcon name="close" size={14} />
          </button>
        </div>

        <p className={`detail-sheet__amount detail-sheet__amount--${amountTone}`}>
          {amountPrefix}{formatRupiah(tx.amount)}
        </p>

        <dl className="detail-sheet__meta">
          <div className="detail-sheet__meta-row">
            <dt>Tanggal</dt>
            <dd>{formatDateLabel(tx.date)}</dd>
          </div>
          <div className="detail-sheet__meta-row">
            <dt>Catatan</dt>
            <dd>{tx.note || (savings ? 'Uang ditabung' : tx.type === 'income' ? 'Uang masuk' : 'Pengeluaran')}</dd>
          </div>
          <div className="detail-sheet__meta-row">
            <dt>Sumber</dt>
            <dd className="detail-sheet__source">
              {tx.source === 'whatsapp' && <PixelIcon name="whatsapp" size={13} />}
              <span>{sourceLabel}</span>
            </dd>
          </div>
        </dl>

        <div className="detail-sheet__actions">
          <button type="button" className="button button--primary" onClick={() => onEdit?.(tx)}>
            <PixelIcon name="edit" size={14} /> Ubah
          </button>
          <button type="button" className="button button--outline" onClick={() => onDuplicate?.(tx)}>
            Duplikat
          </button>
          <button type="button" className="button button--danger" onClick={() => setConfirming(true)}>
            <PixelIcon name="trash" size={14} /> Hapus
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={confirming}
        title="Hapus catatan ini?"
        description={`${category.label} sebesar ${formatRupiah(tx.amount)} akan dihapus. Kamu masih bisa membatalkannya lewat tombol Batalkan setelah dihapus.`}
        confirmLabel="Hapus catatan"
        busy={deleting}
        onCancel={() => { if (!deleting) setConfirming(false) }}
        onConfirm={handleDelete}
      />
    </div>,
    document.body,
  )
}
