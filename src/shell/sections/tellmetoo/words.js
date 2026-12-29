export const REASONS = {
  minor: 'خطر على طفل',
  threat: 'تهديد أو ابتزاز',
  sexual: 'كلام أو طلب جنسي',
  harassment: 'إهانة أو تنمر',
  spam: 'إعلانات أو نصب',
  other: 'سبب تاني',
}

export const count = n => Number(n || 0).toLocaleString('ar-EG-u-nu-latn')

const relative = new Intl.RelativeTimeFormat('ar-EG-u-nu-latn', { numeric: 'auto' })
const day = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' })

// `at` is unix seconds, which is what TellMeToo's server stores.
export function ago(at, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now / 1000 - at) / 60))
  if (minutes < 1) return 'دلوقتي'
  if (minutes < 60) return relative.format(-minutes, 'minute')
  if (minutes < 60 * 24) return relative.format(-Math.round(minutes / 60), 'hour')
  if (minutes < 60 * 24 * 14) return relative.format(-Math.round(minutes / 1440), 'day')
  return day.format(at * 1000)
}

// A child at risk is read first, whatever arrived after it. Everything else keeps the server's order.
export const urgentFirst = items => [...items.filter(r => r.reason === 'minor'), ...items.filter(r => r.reason !== 'minor')]

export const merge = (items, extra = []) => [...items, ...extra.filter(item => !items.some(old => old.id === item.id))]
