import { dmyTime } from './dateFormat.js'
export function exchangeUpdatedLabel(value, locale = 'ar-EG-u-nu-latn') {
  const time = typeof value === 'number' ? value : Date.parse(value)
  if (!Number.isFinite(time)) return 'وقت المصدر غير متاح'
  return dmyTime(time,{time:false}) + ' ' + new Date(time).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }) + ' (القاهرة)'
}

export function exchangeRateLabel(rate) {
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate.toFixed(2) : '—'
}
