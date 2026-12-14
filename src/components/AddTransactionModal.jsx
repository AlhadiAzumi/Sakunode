import { useEffect, useRef, useState } from 'react'
import CategoryIcon from './CategoryIcon'
import PixelIcon from './PixelIcon'
import { getCategories } from '../lib/categories'
import { formatNumber, formatRupiahCompact, parseAmount, todayKey } from '../lib/format'

const emptyForm = () => ({
  type: 'expense',
  amount: '',
  category: 'makanan',
  date: todayKey(),
  note: '',
})

const QUICK_AMOUNTS = {
  expense: [10000, 25000, 50000, 100000],
  income: [500000, 1000000, 2000000, 5000000],
  savings: [50000, 100000, 250000, 500000],
}

const FOCUSABLE = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export default function AddTransactionModal({ open, initial, onClose, onSave }) {
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const modalRef = useRef(null)
  const amountRef = useRef(null)
  const previousFocus = useRef(null)
  const lastCategory = useRef({})
  const closeHandler = useRef(onClose)

  closeHandler.current = onClose

  const isEdit = Boolean(initial?.id)

  useEffect(() => {
    if (!open) return
    const base = initial
      ? {
          type: initial.category === 'tabungan' && initial.type === 'expense'
            ? 'savings'
            : initial.type || 'expense',
          amount: String(initial.amount || ''),
          category: initial.category || 'lainnya',
          date: initial.date || todayKey(),
          note: initial.note || '',
        }
      : emptyForm()
    setForm(base)
    // Ingat kategori terakhir per jenis supaya catat berulang lebih cepat.
    lastCategory.current[base.type] = base.category
    setError('')
    setSaving(false)
  }, [open, initial])

  useEffect(() => {
    if (!open) return undefined
    previousFocus.current = document.activeElement
    const frame = requestAnimationFrame(() => amountRef.current?.focus())

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeHandler.current()
        return
      }
      if (event.key !== 'Tab') return
      const items = Array.from(modalRef.current?.querySelectorAll(FOCUSABLE) || [])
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
  }, [open])

  if (!open) return null

  const categories = getCategories(form.type)

  const setType = (type) => {
    setForm((prev) => ({
      ...prev,
      type,
      category: lastCategory.current[type] || getCategories(type)[0].id,
    }))
    setError('')
  }

  const pickCategory = (categoryId) => {
    lastCategory.current[form.type] = categoryId
    setForm((prev) => ({ ...prev, category: categoryId }))
  }

  const addQuickAmount = (value) => {
    setForm((prev) => ({ ...prev, amount: String(parseAmount(prev.amount) + value) }))
    setError('')
    amountRef.current?.focus()
  }

  const submit = async (keepOpen = false) => {
    const amount = parseAmount(form.amount)
    if (amount <= 0) {
      setError('Masukkan nominal lebih dari nol.')
      return
    }
    if (!form.date) {
      setError('Pilih tanggal dulu, ya.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const record = form.type === 'savings'
        ? { ...form, amount, type: 'expense', category: 'tabungan' }
        : { ...form, amount }
      await onSave(record, { keepOpen })
      if (keepOpen) {
        // Jenis, kategori, dan tanggal dipertahankan supaya catat berikutnya cepat.
        setForm((prev) => ({ ...prev, amount: '', note: '' }))
        requestAnimationFrame(() => amountRef.current?.focus())
      }
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan catatan. Coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div ref={modalRef} className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal__header">
          <div>
            <h2 id="modal-title">{isEdit ? 'Ubah catatan' : 'Uangmu kemana?'}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Tutup"><PixelIcon name="close" size={14} /></button>
        </div>

        <form onSubmit={(event) => { event.preventDefault(); submit(false) }} className="modal__form">
          <div className="segmented">
            <button type="button" className={form.type === 'expense' ? 'is-active is-active--out' : ''} onClick={() => setType('expense')}>
              <PixelIcon name="arrow-up-right" size={15} /> Uang keluar
            </button>
            <button type="button" className={form.type === 'income' ? 'is-active is-active--in' : ''} onClick={() => setType('income')}>
              <PixelIcon name="arrow-down-left" size={15} /> Uang masuk
            </button>
            <button type="button" className={form.type === 'savings' ? 'is-active is-active--savings' : ''} onClick={() => setType('savings')}>
              <PixelIcon name="piggy" size={15} /> Tabungan
            </button>
          </div>

          <label className="field">
            <span className="field__label">Nominal</span>
            <div className="amount-input">
              <span>Rp</span>
              <input
                ref={amountRef}
                type="text"
                inputMode="numeric"
                value={form.amount ? formatNumber(parseAmount(form.amount)) : ''}
                onChange={(event) => setForm((prev) => ({ ...prev, amount: event.target.value }))}
                placeholder="0"
                aria-label="Nominal dalam rupiah"
              />
            </div>
          </label>

          <div className="quick-amounts" role="group" aria-label="Nominal cepat">
            <span className="quick-amounts__hint">Tambah cepat</span>
            {(QUICK_AMOUNTS[form.type] || QUICK_AMOUNTS.expense).map((value) => (
              <button
                type="button"
                key={value}
                className="quick-amounts__chip"
                onClick={() => addQuickAmount(value)}
              >
                +{formatRupiahCompact(value)}
              </button>
            ))}
          </div>

          <div className="field">
            <span className="field__label">Kategori</span>
            <div className="category-grid">
              {categories.map((category) => (
                <button
                  type="button"
                  key={category.id}
                  className={`category-chip ${form.category === category.id ? 'is-active' : ''}`}
                  style={form.category === category.id ? { borderColor: category.color, background: `${category.color}14` } : undefined}
                  onClick={() => pickCategory(category.id)}
                >
                  <span className="category-chip__icon"><CategoryIcon category={category} size={15} /></span>
                  <small>{category.label}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="field-row">
            <label className="field">
              <span className="field__label">Tanggal</span>
              <input
                type="date"
                value={form.date}
                max={todayKey()}
                onChange={(event) => setForm((prev) => ({ ...prev, date: event.target.value }))}
              />
            </label>
            <label className="field">
              <span className="field__label">Catatan <em>(opsional)</em></span>
              <input
                type="text"
                value={form.note}
                maxLength={80}
                placeholder={form.type === 'savings' ? 'Mis. dana liburan' : 'Mis. kopi sama teman'}
                onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
              />
            </label>
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="modal__actions">
            <button type="button" className="button button--ghost" onClick={onClose}>Batal</button>
            {!isEdit && (
              <button type="button" className="button button--soft" onClick={() => submit(true)} disabled={saving}>
                Simpan & catat lagi
              </button>
            )}
            <button type="submit" className="button button--primary" disabled={saving}>
              {saving ? 'Menyimpan…' : isEdit ? 'Simpan ubahan' : 'Simpan catatan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
