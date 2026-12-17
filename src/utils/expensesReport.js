import { escapeHtml } from './vaultCrypto.js'
import { catOf, inPeriod } from './expensesStore.js'
import { et } from './expensesI18n.js'
import { getSavedLang } from './i18nData.js'

// Printable (save as PDF) monthly expenses report, Pro. Built on the device from the user's own rows; every value is escaped
// and numbers use Latin digits. `period` is {start,end} (end exclusive) as periodFor() returns, `previous` is the period before it.
const money = n => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const clean = rows => (rows || []).filter(r => r && Number.isFinite(Number(r.amount)))
const sum = rows => rows.reduce((t, r) => t + Number(r.amount), 0)
export function previousPeriod(period) {
  if (!period) return null
  const [y, m, d] = period.start.split('-').map(Number)
  const pm = m === 1 ? 12 : m - 1, py = m === 1 ? y - 1 : y
  const p = n => String(n).padStart(2, '0')
  return { start: `${py}-${p(pm)}-${p(d)}`, end: period.start }
}
export function expensesReportData(rows, period) {
  const all = clean(rows)
  const now = all.filter(r => inPeriod(r.date, period))
  const prev = all.filter(r => inPeriod(r.date, previousPeriod(period)))
  const byCat = new Map()
  for (const r of now) { const c = catOf(r.category); byCat.set(c.id, { label: c.label, total: (byCat.get(c.id)?.total || 0) + Number(r.amount) }) }
  const cats = [...byCat.values()].sort((a, b) => b.total - a.total)
  const top = [...now].sort((a, b) => Number(b.amount) - Number(a.amount)).slice(0, 5)
  return { count: now.length, total: sum(now), previousTotal: sum(prev), previousCount: prev.length, cats, top }
}
export function expensesReportHtml(rows, period) {
  const d = expensesReportData(rows, period)
  const en = getSavedLang() === 'en'
  const th = (a, b) => `<tr><td>${escapeHtml(a)}</td><td>${escapeHtml(b)}</td></tr>`
  const diff = d.previousCount
    ? et(d.total >= d.previousTotal ? 'أعلى من الفترة السابقة بـ {diff} جنيه (السابقة: {prev})' : 'أقل من الفترة السابقة بـ {diff} جنيه (السابقة: {prev})',
        { diff: money(Math.abs(d.total - d.previousTotal)), prev: money(d.previousTotal) })
    : et('مفيش مصروفات مسجلة في الفترة السابقة للمقارنة')
  return `<!doctype html><html dir="${en ? 'ltr' : 'rtl'}" lang="${en ? 'en' : 'ar'}"><head><meta charset="utf-8"/><title>${escapeHtml(et('تقرير مصروفات رفيق'))}</title>
<style>body{font-family:Arial,sans-serif;padding:24px}table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #c4d6d2;padding:6px 8px;text-align:start}th{background:#eff4f2}</style></head>
<body><h2>${escapeHtml(et('تقرير مصروفاتي'))}</h2><p>${escapeHtml(et('الفترة: {start} إلى {end} (النهاية غير شاملة)', { start: period?.start || '', end: period?.end || '' }))}</p>
<p>${escapeHtml(et('عدد المصروفات: {count} · الإجمالي: {total} جنيه', { count: d.count, total: money(d.total) }))}</p><p>${escapeHtml(diff)}</p>
<h3>${escapeHtml(et('حسب الفئة'))}</h3><table><tr><th>${escapeHtml(et('الفئة'))}</th><th>${escapeHtml(et('الإجمالي (جنيه)'))}</th></tr>${d.cats.map(c => th(et(c.label), money(c.total))).join('')}</table>
<h3>${escapeHtml(et('أكبر المصروفات'))}</h3><table><tr><th>${escapeHtml(et('التاريخ والفئة'))}</th><th>${escapeHtml(et('المبلغ (جنيه)'))}</th></tr>${d.top.map(r => th(`${r.date} · ${et(catOf(r.category).label)}${r.note ? ' · ' + r.note : ''}`, money(r.amount))).join('')}</table>
<p style="color:#5e787d;font-size:12px">${escapeHtml(et('البيانات من موبايلك بس. التقرير اتجهز على جهازك ومفيش حاجة اترفعت.'))}</p>
<button onclick="window.print()" style="padding:10px 24px;font-size:16px">${escapeHtml(et('طباعة / حفظ كـ PDF'))}</button></body></html>`
}
