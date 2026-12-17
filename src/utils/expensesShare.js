import { catOf, fmtMoney, fmtDay } from './expensesStore.js'
import { et } from './expensesI18n.js'

// Spec for the مصروفاتك share card. Pure: the screen passes the summarize() output it already shows,
// so the card can never show numbers different from the screen. Rendered by generateServiceSummaryCardPng.
export function expensesShareCardSpec({ sum, period, lastDay } = {}) {
  if (!sum || !period || !Number.isFinite(sum.spent)) return null
  const docs = (sum.cats || [])
    .filter(c => c && Number(c.total) > 0)
    .map(c => et('{label}: {total} ج.م', { label: et(catOf(c.id).label), total: fmtMoney(c.total) }))
  if (!docs.length) return null
  const steps = [et('النهارده: {amount} ج.م', { amount: fmtMoney(sum.today || 0) }), et('{count} عملية في الفترة دي', { count: sum.count || docs.length })]
  return {
    badge: et('مصروفاتك · رفيق'),
    name: et('ملخص مصروفاتك'),
    subtitle: et('من {start} لحد {end} · الإجمالي {total} ج.م', { start: fmtDay(period.start), end: fmtDay(lastDay || period.end), total: fmtMoney(sum.spent) }),
    detailsTitle: et('راحت فين؟'),
    docs,
    stepsTitle: et('تفاصيل سريعة'),
    steps
  }
}
