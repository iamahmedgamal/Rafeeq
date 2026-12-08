import { escapeHtml } from './vaultCrypto.js'

// Printable (save as PDF) vaccination and growth report for one family member. Built on the device.
// Every value is escaped; dates and numbers are shown with Latin digits.
const cell = v => `<td>${escapeHtml(String(v ?? ''))}</td>`
export function familyReportHtml({ member = {}, vaccineStages = [], growth = [] } = {}) {
  const done = new Set(member.vaccines || [])
  const meta = member.vacMeta || {}
  const vacRows = vaccineStages.flatMap(stage => [...(stage.mandatory || []), ...(stage.optional || [])].map(v => {
    const m = meta[v.id] || {}
    return `<tr>${cell(stage.label || stage.name || '')}${cell(v.name)}${cell(done.has(v.id) ? 'تم' : 'لسه')}${cell(done.has(v.id) ? (m.date || '') : '')}</tr>`
  })).join('')
  const grRows = [...growth].filter(g => g && g.memberId === member.id).sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map(g => `<tr>${cell(g.date)}${cell(g.w || '')}${cell(g.h || '')}${cell(g.head || '')}</tr>`).join('')
  return `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"/><title>${escapeHtml(member.name || 'تقرير')}</title>
<style>body{font-family:Arial,sans-serif;padding:24px}table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #cbd5e1;padding:6px 8px;text-align:right;font-size:13px}th{background:#e6f4ef}@media print{button{display:none}}</style></head>
<body><h2>${escapeHtml(member.name || '')}</h2>${member.birthDate ? `<p>تاريخ الميلاد: ${escapeHtml(member.birthDate)}</p>` : ''}
<h3>التطعيمات</h3><table><tr><th>المرحلة</th><th>التطعيم</th><th>الحالة</th><th>التاريخ</th></tr>${vacRows}</table>
<h3>النمو</h3><table><tr><th>التاريخ</th><th>الوزن (كجم)</th><th>الطول (سم)</th><th>محيط الرأس (سم)</th></tr>${grRows}</table>
<button onclick="window.print()" style="padding:10px 24px;font-size:16px">طباعة / حفظ كـ PDF</button></body></html>`
}
