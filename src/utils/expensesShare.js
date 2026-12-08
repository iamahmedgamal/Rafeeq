import { catOf, fmtMoney, fmtDay } from './expensesStore.js'

// Spec for the مصروفاتك share card. Pure: the screen passes the summarize() output it already shows,
// so the card can never show numbers different from the screen. Rendered by generateServiceSummaryCardPng.
export function expensesShareCardSpec({ sum, period, lastDay } = {}) {
  if (!sum || !period || !Number.isFinite(sum.spent)) return null
  const docs = (sum.cats || [])
    .filter(c => c && Number(c.total) > 0)
    .map(c => `${catOf(c.id).label}: ${fmtMoney(c.total)} ج.م`)
  if (!docs.length) return null
  const steps = [`النهارده: ${fmtMoney(sum.today || 0)} ج.م`, `${sum.count || docs.length} عملية في الفترة دي`]
  return {
    badge: 'مصروفاتك · رفيق',
    name: 'ملخص مصروفاتك',
    subtitle: `من ${fmtDay(period.start)} لحد ${fmtDay(lastDay || period.end)} · الإجمالي ${fmtMoney(sum.spent)} ج.م`,
    detailsTitle: 'راحت فين؟',
    docs,
    stepsTitle: 'تفاصيل سريعة',
    steps
  }
}
