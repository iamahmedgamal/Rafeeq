// Parses the free-text fee strings used in the services catalog ("100-150", "45 إلى 50",
// "1,200", "مجاناً", "٧٠") into numeric ranges, and formats totals without ever gluing two
// numbers together (the old code turned "100-150" into 100150).

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

export function toLatinDigits(s = '') {
  return String(s ?? '')
    .replace(/[٠-٩]/g, d => String(AR_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, d => String(FA_DIGITS.indexOf(d)))
    .replace(/٫/g, '.')
    .replace(/٬/g, ',')
}

// Returns { min, max } in EGP, or null when the text has no usable number.
export function parseFeeRange(price) {
  if (price === null || price === undefined) return null
  if (typeof price === 'number') return Number.isFinite(price) ? { min: price, max: price } : null
  const raw = toLatinDigits(price).trim()
  if (!raw) return null
  if (/مجان|free/i.test(raw) && !/\d/.test(raw)) return { min: 0, max: 0 }
  // thousands separators: "1,200" → 1200 (a comma between digit groups of 3)
  const cleaned = raw.replace(/(\d),(?=\d{3}\b)/g, '$1')
  const nums = (cleaned.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(Number.isFinite)
  if (!nums.length) return null
  const openEnded = /\d\s*\+\s*$/.test(cleaned) || /(?:يبدأ من|من\s+\d+\s*$|starting)/i.test(cleaned)
  const isRange = nums.length >= 2 && /(\d)\s*(?:-|–|—|إلى|الى|لـ|ل\s|to|~)\s*\d/i.test(cleaned)
  // "50 جنيه + 10 طوابع" → the parts add up
  const isSum = !isRange && nums.length >= 2 && /\d[^\d+]*\+\s*\d/.test(cleaned)
  let out
  if (isRange) out = { min: Math.min(nums[0], nums[1]), max: Math.max(nums[0], nums[1]) }
  else if (isSum) { const s = nums.reduce((a, b) => a + b, 0); out = { min: s, max: s } }
  else out = { min: nums[0], max: nums[0] }
  if (openEnded) out.openEnded = true
  return out
}

export function addRanges(...ranges) {
  return ranges.filter(Boolean).reduce((acc, r) => ({ min: acc.min + r.min, max: acc.max + r.max, ...((acc.openEnded || r.openEnded) ? { openEnded: true } : {}) }), { min: 0, max: 0 })
}

const fmt = n => Math.round(n).toLocaleString('en-US')

// "150 ج" or "100–150 ج"; lang 'en' → "EGP 100–150"
export function formatFeeRange(range, lang = 'ar') {
  if (!range) return lang === 'en' ? 'Varies' : 'متغيرة'
  if (range.max === 0) return lang === 'en' ? 'Free' : 'مجاناً'
  const body = (range.min === range.max ? fmt(range.min) : `${fmt(range.min)}–${fmt(range.max)}`) + (range.openEnded ? '+' : '')
  return lang === 'en' ? `EGP ${body}` : `${body} ج`
}
