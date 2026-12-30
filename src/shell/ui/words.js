// Words every page of the dashboard shares: a counted noun said the way it is spoken, and how long ago something was.
const digits = 'ar-EG-u-nu-latn'
export const number = n => Number(n || 0).toLocaleString(digits)

// Egyptian Arabic counts in four shapes: طلب واحد، طلبين، 3 طلبات، 15 طلب.
export function counted(n, [one, two, few, many]) {
  if (n === 1) return one
  if (n === 2) return two
  const tail = n % 100
  return `${number(n)} ${tail >= 3 && tail <= 10 ? few : many}`
}

const relative = new Intl.RelativeTimeFormat(digits, { numeric: 'auto' })
export function since(time, now = Date.now()) {
  const minutes = Math.round((time - now) / 60000)
  if (!Number.isFinite(minutes)) return ''
  if (minutes > -60) return relative.format(Math.min(minutes, 0), 'minute')
  if (minutes > -60 * 24) return relative.format(Math.round(minutes / 60), 'hour')
  if (minutes > -60 * 24 * 30) return relative.format(Math.round(minutes / 1440), 'day')
  return relative.format(Math.round(minutes / 43200), 'month')
}
export const today = (now = new Date()) => new Intl.DateTimeFormat(digits, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' }).format(now)
