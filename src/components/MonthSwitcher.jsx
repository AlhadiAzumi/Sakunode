import PixelIcon from './PixelIcon'
import { currentMonthKey, formatMonthLabel, shiftMonth } from '../lib/format'

export default function MonthSwitcher({ month, onChange }) {
  const current = currentMonthKey()
  const isCurrent = month === current

  return (
    <div className="month-switcher" role="group" aria-label="Pilih periode catatan">
      <button
        type="button"
        className="month-switcher__button"
        onClick={() => onChange(shiftMonth(month, -1))}
        aria-label="Bulan sebelumnya"
      >
        <PixelIcon name="chevron-left" size={16} />
      </button>
      <span className="month-switcher__label" aria-live="polite">{formatMonthLabel(month)}</span>
      <button
        type="button"
        className="month-switcher__button"
        onClick={() => onChange(shiftMonth(month, 1))}
        disabled={month >= current}
        aria-label="Bulan berikutnya"
      >
        <PixelIcon name="chevron-right" size={16} />
      </button>
      {!isCurrent && (
        <button
          type="button"
          className="month-switcher__today"
          onClick={() => onChange(current)}
        >
          Bulan ini
        </button>
      )}
    </div>
  )
}
