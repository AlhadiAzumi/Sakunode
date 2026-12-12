import PixelIcon from './PixelIcon'
import { formatRupiah } from '../lib/format'

export default function InsightCard({ insight }) {
  const monthly = insight.mode === 'month'

  return (
    <article className="insight-card">
      <div className="insight-card__badge">
        <PixelIcon name="sparkles" size={12} /> {monthly ? 'Insight bulanan' : 'Insight minggu ini'}
      </div>
      <p className="insight-card__headline">{insight.headline}</p>
      <p className="insight-card__detail">{insight.detail}</p>
      <div className="insight-card__stats">
        <div>
          <span>{insight.currentLabel}</span>
          <strong>{formatRupiah(insight.thisWeek)}</strong>
        </div>
        <div>
          <span>{insight.previousLabel}</span>
          <strong>{formatRupiah(insight.lastWeek)}</strong>
        </div>
      </div>
    </article>
  )
}
