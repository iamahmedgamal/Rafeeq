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

// A rate is not an amount. A page that publishes «10% من وعاء الضريبة» or «حتى 8 ملايين جنيه» has stated a
// figure, but reading it as pounds would print 10 جنيه for a flat and 85 for a discount, and the row is
// state current so nothing on screen marks it unconfirmed. A price that states a percentage, or a quantity
// in thousands or millions, therefore yields no total anywhere; the page's own wording still shows as it is.
const RATE_NOT_AMOUNT = /[%٪]|(?:^|[\s\d،,.:(])(?:ألف|الف|آلاف|الاف|مليون|ملايين|مليار|مليارات)(?=$|[\s،,.:)])/

// The same rule, for the words that make a figure a rate in a different way. Kept as three explicit lists so the
// vocabulary can be read rather than trusted.
// Piastres: «78 قرشًا للك.و.س» is 78 piastres, not 78 pounds. Read as pounds it was the worst line in the tree,
// because the same string carries the tier boundary, so the app invented a range (51 إلى 78 جنيه) out of a rate
// that has one value — the same failure as a percentage read as a price, one step worse because a range looks
// deliberate.
const PIASTRE = /(?:^|[\s(،])(?:قرش|قروش|قرشًا|قروشًا|pt|piastre|piaster)(?=$|[\s،,.)])/i
// Per-unit markers: the figure is the price of one kilowatt-hour, one cubic metre, one litre, one cylinder.
// It is not a bill and must never be added to one as if it were.
const PER_UNIT = /ك\.?\s*و\.?\s*س|كيلو\s*وات|كيلووات|للمتر|متر\s*مكعب|م\s*[³3](?![0-9])|(?:^|[\s(،])(?:متر|أمتار|لتر|أسطوانة)(?=$|[\s،,.)])|للأسطوانة|للتر|كجم|للكيلو(?:متر|وات)?|لكل\s+(?:متر|كيلو|وحدة|نسخة|لتر|شهر)|per\s*(?:kwh|kilowatt|cubic|litre|liter|cylinder|unit)/i
// Period markers: a standing charge per month or year is not a one-off fee for the service.
const PER_PERIOD = /في\s*الشهر|شهري[اًا]|لكل\s*شهر|سنوي[اًا]|(?:^|[\s(،])(?:شهري|سنوي)(?=$|[\s،,.)])|annually|annual|monthly|per\s*month/i

export function isRateNotAmount(price) {
  if (price === null || price === undefined || typeof price === 'number') return false
  const t = toLatinDigits(price)
  return RATE_NOT_AMOUNT.test(t) || PIASTRE.test(t) || PER_UNIT.test(t) || PER_PERIOD.test(t)
}

// Returns { min, max } in EGP, or null when the text has no usable number.
export function parseFeeRange(price) {
  if (price === null || price === undefined) return null
  if (typeof price === 'number') return Number.isFinite(price) ? { min: price, max: price } : null
  const raw = toLatinDigits(price).trim()
  if (!raw) return null
  // A zero the authority states in words is a zero here too, so a free service never totals as «متغيرة».
  if (/مجان|بدون رسوم|free/i.test(raw) && !/\d/.test(raw)) return { min: 0, max: 0 }
  // A percentage or a thousands/millions quantity is a rate, not a price: it never becomes a total.
  if (isRateNotAmount(raw)) return null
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

// Structured fee verification state. A fee entry carries `state`: 'current' means an official, dated
// figure. Anything else, INCLUDING a missing state, is treated as unconfirmed (legacy unknown), so a bare
// number is never promoted to a current price just because its text has no uncertainty words.
// The tag a fee row carries on screen. One label per stored state, and a state with no label would print
// its raw key, so every state the validator accepts has a line here and a test that says so.
export function feeStateTag(fee) {
  if (!feeIsUnconfirmed(fee) || /غير مؤكد|بدون تاريخ|لم نحسم|تعارض|مصدر صحفي|مش ناشرة/.test(`${fee.label} ${fee.price}`)) return ''
  if (fee.state === 'undated') return 'بدون تاريخ'
  if (fee.state === 'conflict') return 'تعارض'
  if (fee.state === 'reported') return 'مصدر صحفي'
  if (fee.state === 'not_published') return 'الجهة مش ناشرة تعريفة'
  return 'غير مؤكد'
}

export function feeIsUnconfirmed(fee) {
  if (!fee) return true
  return fee.state !== 'current'
}

// Wizard estimate. baseFee: the selected fee entry. depFees: first fee entry of each missing document's
// source service (undefined when the document has none). Any unconfirmed input means no total at all.
export function feeEstimate(baseFee, depFees = []) {
  const unconfirmed = feeIsUnconfirmed(baseFee) || depFees.some(f => f && feeIsUnconfirmed(f))
  const base = parseFeeRange(baseFee?.price)
  const extra = depFees.reduce((acc, f) => {
    const r = f ? parseFeeRange(f.price) : null
    return r ? addRanges(acc, r) : acc
  }, { min: 0, max: 0 })
  return { unconfirmed, base, extra, total: !unconfirmed && base ? addRanges(base, extra) : null }
}

// "My trips" total: only current fees with a numeric price are added; the rest are counted as unspecified.
export function tripFeeTotals(fees = [], toNumber) {
  let total = 0, unknown = 0
  for (const f of fees) {
    const n = f && !feeIsUnconfirmed(f) && !isRateNotAmount(f.price) ? toNumber(f.price) : null
    if (n === null || n === undefined) unknown++
    else total += n
  }
  return { total, unknown }
}

// One readable line per fee for share text. Fees are objects ({label, price, ...}); never print them raw.
export function feeShareLine(fee) {
  if (fee == null) return ''
  if (typeof fee !== 'object') return String(fee)
  const label = fee.label || fee.name || fee.title || ''
  const price = fee.price ?? fee.amount ?? fee.value
  const priceText = price === undefined || price === null || price === '' ? '' : (typeof price === 'number' ? `${price} ج` : (/[^\d.\s]/.test(String(price)) ? String(price) : `${price} ج`))
  return [label, priceText].filter(Boolean).join(' ').trim()
}
