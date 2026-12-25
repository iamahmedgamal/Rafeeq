import { arDateTime } from './dateFormat.js'
// The label prints a date, a clock and the city the clock is in. It used to print all three in Arabic whatever the
// screen's language, so an English dashboard showed «16 ديسمبر 2026 03:19 م (القاهرة)» in the audit log (25 Dec 2026).
// lang defaults to 'ar' so every existing caller keeps its words.
export function exchangeUpdatedLabel(value, lang = 'ar') {
  const time = typeof value === 'number' ? value : Date.parse(value)
  const en = lang === 'en'
  if (!Number.isFinite(time)) return en ? 'Not recorded' : 'مش مسجل عندنا'
  const date = arDateTime(time, { time: false, lang })
  const clock = new Date(time).toLocaleTimeString(en ? 'en-GB' : 'ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })
  return date + ' ' + clock + (en ? ' (Cairo)' : ' (القاهرة)')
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
