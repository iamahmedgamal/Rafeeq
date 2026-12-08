// Static consumer-rights checklist shown on the product card. Source: the Consumer Protection
// Agency complaint page (checked 2026-11-28). No rulings, no deadlines, nothing per product.
export const CPA_COMPLAINT_URL = 'https://cpa.gov.eg/ar-eg/%D9%83%D9%8A%D9%81-%D8%AA%D8%AA%D9%82%D8%AF%D9%85-%D8%A8%D8%B4%D9%83%D9%88%D9%89'
export const CPA_HOTLINE = '19588'

export function rightsChecklist(en = false) {
  return en ? [
    'Keep the purchase invoice.',
    'Try to settle it with the shop first.',
    'If that fails, contact your nearest consumer protection association.',
    `Then complain to the Consumer Protection Agency (hotline ${CPA_HOTLINE}) and attach a copy of the invoice.`
  ] : [
    'احتفظ بفاتورة الشراء.',
    'حاول تحل المشكلة وديًا مع مكان الشراء الأول.',
    'لو ما اتحلتش، روح لأقرب جمعية لحماية المستهلك.',
    `بعدها قدّم شكوى لجهاز حماية المستهلك (الخط الساخن ${CPA_HOTLINE}) وارفق صورة من الفاتورة.`
  ]
}

// Product "info changed?" report: only the barcode goes to the existing review queue.
export function changeReportCode(row) {
  const code = String(row?.gtin || '').replace(/\D/g, '')
  return /^\d{8,14}$/.test(code) ? code : ''
}

// Device-side cap so the review queue cannot be flooded from one phone: 5 change reports a day.
export const CHANGE_REPORT_DAILY_MAX = 5
export function takeChangeReportSlot(storage = typeof localStorage === 'undefined' ? null : localStorage, now = Date.now()) {
  const day = new Date(now).toISOString().slice(0, 10)
  let state = { day, n: 0 }
  try { const v = JSON.parse(storage?.getItem('rfq_chg_rep') || 'null'); if (v && v.day === day && Number.isInteger(v.n)) state = v } catch {}
  if (state.n >= CHANGE_REPORT_DAILY_MAX) return false
  try { storage?.setItem('rfq_chg_rep', JSON.stringify({ day, n: state.n + 1 })) } catch {}
  return true
}
