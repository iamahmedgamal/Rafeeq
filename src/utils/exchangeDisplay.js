import { arDateTime } from './dateFormat.js'
export function exchangeUpdatedLabel(value, locale = 'ar-EG-u-nu-latn') {
  const time = typeof value === 'number' ? value : Date.parse(value)
  if (!Number.isFinite(time)) return 'مش مسجل عندنا'
  return arDateTime(time,{time:false}) + ' ' + new Date(time).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }) + ' (القاهرة)'
}

// The rate the screen prints is the rate the calculator multiplies. The stored rate carries four decimals
// (54.0863) and the row prints two (54.09), so multiplying the stored one answered 5,408.63 for 100 دولار
// beside a row that said 5,409.00 — the same gap on all six currencies, and 37 pounds out on 10,000 dollars
// (Ahmed, 8 Dec). One value, rounded once, is what the row and the calculator both use.
export function exchangeRateValue(rate) {
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? Math.round(rate * 100) / 100 : null
}

export function exchangeRateLabel(rate) {
  const value = exchangeRateValue(rate)
  return value === null ? '—' : value.toFixed(2)
}
