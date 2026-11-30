// Service page template helpers: options, channel, docs, steps with graceful fallback to today's fee rows.
const CHANNEL_LABEL = { online: 'أونلاين', office: 'في المكتب', both: 'أونلاين أو مكتب' }
export const channelBadge = c => CHANNEL_LABEL[c] || ''
const AR_DIGITS = /[٠-٩]/g
const latin = s => String(s || '').replace(AR_DIGITS, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
export function shortSpeedLabel(label) {
  const t = String(label || '')
  if (/vip/i.test(t) || /مميز/.test(t)) return 'VIP'
  if (/عاجل|مستعجل/.test(t)) return 'مستعجل'
  if (/(3|ثلاث)\s*(أيام|ايام)/.test(latin(t))) return 'في 3 أيام'
  if (/^\s*(عادي|عادية)/.test(t)) return 'عادي'
  return t.length > 44 ? t.slice(0, 43) + '…' : t
}
// Clear duration only: digits plus unit, or explicit range. Never guessed.
export function durationFromLabel(label) {
  const m = latin(label).match(/(?:خلال|في|بعد)\s*(\d+)(?:\s*(?:-|–|إلى|الى)\s*(\d+))?\s*(ساعة|ساعات|يوم|أيام|ايام)/)
  if (!m) return ''
  const unit = /ساع/.test(m[3]) ? 'ساعة' : 'يوم'
  return m[2] ? `${m[1]} إلى ${m[2]} ${unit}` : `${m[1]} ${unit}`
}
export function durationText(o) {
  if (!o || o.durationMin == null) return ''
  const unit = o.durationUnit || 'يوم'
  return o.durationMax != null && o.durationMax !== o.durationMin ? `${o.durationMin} إلى ${o.durationMax} ${unit}` : `${o.durationMin} ${unit}`
}
// Returns [{idx,label,fee,feeTag,duration,channel}] from options[] (new data) or today's fee rows.
export function normalizeOptions(rec, v, fees) {
  const raw = (v && Array.isArray(v.options) && v.options) || (Array.isArray(rec?.options) && rec.options) || null
  if (raw) return raw.map((o, idx) => {
    const fee = Number.isFinite(Number(o.feeEgp)) && o.feeEgp !== null && o.feeEgp !== '' && o.feeState !== 'unconfirmed' ? Number(o.feeEgp) : null
    return { idx, label: shortSpeedLabel(o.label), fee: fee == null ? '' : `${fee} جنيه`, feeTag: o.feeState === 'estimate' ? 'تقدير' : '', duration: durationText(o), channel: o.channel || 'unknown' }
  })
  return (fees || []).map((f, idx) => {
    const unconfirmed = f.state === 'unconfirmed' || /غير مؤكد/.test(String(f.price || ''))
    return { idx, label: shortSpeedLabel(f.label), fee: unconfirmed ? '' : String(f.price || ''), feeTag: f.state === 'estimate' ? 'تقدير' : '', duration: durationFromLabel(f.label), channel: /أونلاين/.test(`${f.label} ${f.price}`) ? 'online' : 'unknown' }
  })
}
export const docText = d => (d && typeof d === 'object' ? String(d.text || '') : String(d || ''))
export const docCondition = d => (d && typeof d === 'object' && d.condition ? String(d.condition).slice(0, 20) : '')
