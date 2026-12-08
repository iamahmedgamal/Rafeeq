import { arCount } from './arPlural.js'
import { countForms } from './arabicCount.js'
export const FX_ORDER = ['USD', 'EUR', 'SAR', 'AED', 'KWD', 'GBP']
export const orderedRates = rates => Object.entries(rates || {}).sort((a, b) => {
  const ia = FX_ORDER.indexOf(a[0]), ib = FX_ORDER.indexOf(b[0])
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
})
// The age line reads as speech («من يوم واحد», «من 4 أيام»), so its one-form keeps the word واحد rather than
// dropping the digit the way a bare dual does. The tables still come from countForms so the grammar stays in one place.
const DAYS = countForms({ one: 'يوم واحد', two: 'يومين', few: 'أيام', many: 'يومًا' })
const HOURS = countForms({ one: 'ساعة واحدة', two: 'ساعتين', few: 'ساعات', many: 'ساعة' })
// "آخر تحديث من 4 أيام": how old the saved rate is, in plain words. Empty when the time is unknown.
export function fxAgeLabel(updatedAt, now = Date.now()) {
  const ms = typeof updatedAt === 'number' ? updatedAt : Date.parse(updatedAt)
  if (!Number.isFinite(ms) || ms > now + 60000) return ''
  const hours = Math.floor((now - ms) / 3600000)
  if (hours < 2) return 'آخر تحديث من أقل من ساعتين'
  if (hours < 24) return 'آخر تحديث من ' + arCount(hours, HOURS)
  return 'آخر تحديث من ' + arCount(Math.floor(hours / 24), DAYS)
}
