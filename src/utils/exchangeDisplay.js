export function exchangeUpdatedLabel(value, locale = 'ar-EG-u-nu-latn') {
  const time = Date.parse(value)
  if (!Number.isFinite(time)) return 'وقت المصدر غير متاح'
  return new Date(time).toLocaleString(locale, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }) + ' (القاهرة)'
}

export function exchangeRateLabel(rate) {
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate.toFixed(2) : '—'
}
