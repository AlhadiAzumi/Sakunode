import { formatMonthLabel, formatRupiah, formatRupiahCompact, formatShortMonthLabel } from '../lib/format'

export default function TrendChart({ trend, selectedMonth, onSelectMonth }) {
  const max = Math.max(1, ...trend.flatMap((item) => [item.income, item.expense]))
  const active = trend.find((item) => item.key === selectedMonth) || trend[trend.length - 1]

  return (
    <div className="trend">
      <div className="trend__legend">
        <span><i className="trend__dot trend__dot--in" />Uang masuk</span>
        <span><i className="trend__dot trend__dot--out" />Uang keluar</span>
        <span className="trend__legend-note">Ketuk bulan untuk membukanya</span>
      </div>
      {active && (
        <p className="trend__detail" aria-live="polite">
          <strong>{formatMonthLabel(active.key)}</strong>
          <span className="trend__detail-in">Masuk {formatRupiah(active.income)}</span>
          <span className="trend__detail-out">Keluar {formatRupiah(active.expense)}</span>
        </p>
      )}
      <div className="trend__chart">
        {trend.map((item) => {
          const selected = item.key === selectedMonth
          return (
            <button
              type="button"
              className={`trend__group ${selected ? 'is-active' : ''}`}
              key={item.key}
              onClick={() => onSelectMonth?.(item.key)}
              aria-pressed={selected}
              aria-label={`Lihat ${formatMonthLabel(item.key)}`}
              title={`${formatMonthLabel(item.key)}: masuk ${formatRupiahCompact(item.income)}, keluar ${formatRupiahCompact(item.expense)}`}
            >
              <div className="trend__bars">
                <div className="trend__bar trend__bar--in" style={{ height: `${Math.max(2, (item.income / max) * 100)}%` }} />
                <div className="trend__bar trend__bar--out" style={{ height: `${Math.max(2, (item.expense / max) * 100)}%` }} />
              </div>
              <span className="trend__label">{formatShortMonthLabel(item.key)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
