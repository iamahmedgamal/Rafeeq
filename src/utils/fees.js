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
// The Arabic article is optional in front of each unit word, because a label says «(المتر المكعب)» where a price
// line says «متر مكعب». That is the same word, not a fourth list.
const PER_UNIT = /ك\.?\s*و\.?\s*س|كيلو\s*وات|كيلووات|للمتر|(?:ال)?متر\s*(?:ال)?مكعب|م\s*[³3](?![0-9])|(?:^|[\s(،])(?:ال)?(?:متر|أمتار|لتر|أسطوانة)(?=$|[\s،,.)])|للأسطوانة|للتر|كجم|للكيلو(?:متر|وات)?|لكل\s+(?:متر|كيلو|وحدة|نسخة|لتر|شهر)|per\s*(?:kwh|kilowatt|cubic|litre|liter|cylinder|unit)/i
// Period markers: a standing charge per month or year is not a one-off fee for the service.
const PER_PERIOD = /في\s*الشهر|شهري[اًا]|لكل\s*شهر|سنوي[اًا]|(?:^|[\s(،])(?:شهري|سنوي)(?=$|[\s،,.)])|annually|annual|monthly|per\s*month/i

// A label states the unit once and the price stays bare: «بنزين 95 (لتر)» / «24 جنيهًا». Only a parenthetical
// that holds a unit and nothing else is read that way, so a descriptive label never turns an amount into a rate.
const UNIT_TAIL = /\(\s*(?:ال)?(?:لتر|متر(?:\s*(?:ال)?مكعب)?|كجم|كيلو(?:جرام|وات)?|ك\.?\s*و\.?\s*س|أسطوانة|طن)\s*\)\s*$/i

export function isRateNotAmount(price) {
  if (price === null || price === undefined || typeof price === 'number') return false
  const t = toLatinDigits(price)
  return RATE_NOT_AMOUNT.test(t) || PIASTRE.test(t) || PER_UNIT.test(t) || PER_PERIOD.test(t)
}

// Returns { min, max } in EGP, or null when the text has no usable number.
export function parseFeeRange(price, label = '') {
  if (price === null || price === undefined) return null
  if (typeof price === 'number') return Number.isFinite(price) ? { min: price, max: price } : null
  const raw = toLatinDigits(price).trim()
  if (!raw) return null
  // A zero the authority states in words is a zero here too, so a free service never totals as «متغيرة».
  if (/مجان|بدون رسوم|free/i.test(raw) && !/\d/.test(raw)) return { min: 0, max: 0 }
  // A percentage or a thousands/millions quantity is a rate, not a price: it never becomes a total.
  // The unit can also live in the label and nowhere in the price: «بنزين 95 (لتر)» with a bare «24 جنيهًا» is a
  // litre price, and read as an amount it would enter a trip total as a 24 pound service fee. Only a label that
  // ends in a unit and nothing else counts as stating the unit. Running the whole word lists over the label
  // instead swallowed eight genuine amounts: five «رخصة ملاكي بنزين 1000 سم³ أو أقل…» fees (225 to 673.79) and
  // three dg licences whose labels carry «م²» or «آلاف طن سنويًا» (300, 1000, 2000). A label is not a price line.
  if (isRateNotAmount(raw) || UNIT_TAIL.test(toLatinDigits(label || ''))) return null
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

// One shape for a published amount on screen: a whole pound stays whole, a fraction keeps one decimal.
// The tariff page prints 225, 523.6 and 673.79 for the same licence, and a list that mixes «225» with
// «673.79» reads as three different kinds of number. The stored figure never changes; this is only what
// the row prints, and a number that is already whole is returned untouched.
export function formatAmountText(text) {
  return String(text ?? '').replace(/\d+(?:\.\d+)?/g, (m) => {
    const n = Number(m)
    if (!Number.isFinite(n)) return m
    if (Number.isInteger(n)) return m.includes('.') ? String(n) : m
    return String(Math.round(n * 10) / 10)
  })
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
// source service (undefined when the document has none). Every input has to state an amount for a total to
// exist, and a fee states an amount by the same predicate the trips total uses: 'current' is the authority's
// own dated tariff and 'reported' is a dated published figure. A fee that says nothing about its amount still
// withholds the total, because there is no number to add.
export function feeEstimate(baseFee, depFees = []) {
  const unconfirmed = !feeStatesAmount(baseFee) || depFees.some(f => f && !feeStatesAmount(f))
  const base = parseFeeRange(baseFee?.price, baseFee?.label)
  const extra = depFees.reduce((acc, f) => {
    const r = f ? parseFeeRange(f.price, f.label) : null
    return r ? addRanges(acc, r) : acc
  }, { min: 0, max: 0 })
  return { unconfirmed, base, extra, total: !unconfirmed && base ? addRanges(base, extra) : null }
}

// The states that state an amount. 'current' is the authority's own dated tariff; 'reported' is a dated figure
// a published report carries, which the service screen already prints with its source and its date. Both are
// numbers the reader is shown, so both are numbers the total adds: one predicate decides the row and the total,
// and a screen can no longer state a fee in one line and call the same fee unannounced in the next.
// A state that says the amount is unknown, undated or contradictory ('not_published', 'undated', 'conflict',
// 'unconfirmed', or no state at all) states no amount and stays out, because there is no number to add.
const STATED_AMOUNT_STATES = new Set(['current', 'reported'])
export function feeStatesAmount(fee) {
  return !!fee && STATED_AMOUNT_STATES.has(fee.state)
}

// "My trips" total: every fee that states an amount is added; the rest are counted as unspecified.
export function tripFeeTotals(fees = [], toNumber) {
  let total = 0, unknown = 0
  for (const f of fees) {
    const n = feeStatesAmount(f) && !isRateNotAmount(f.price) && !UNIT_TAIL.test(toLatinDigits(f.label || '')) ? toNumber(f.price) : null
    if (n === null || n === undefined) unknown++
    else total += n
  }
  return { total, unknown }
}

// The fee fragment on a trip entry row, built from the same predicate as the total above so the two cannot part.
// A stated amount is printed with its state when the state is not the authority's own current tariff; a fee that
// states no amount is printed as unannounced rather than as a currency sign with nothing in front of it. When the
// reader never picked a category the row says the one in force is the default, so the note under the total is not
// describing a choice that was never made.
export function tripFeeLine(fee, isDefault = false) {
  if (!fee) return ''
  const label = String(fee.label || '').trim()
  const price = String(fee.price ?? '').trim()
  const tag = feeStateTag(fee)
  const stated = feeStatesAmount(fee) && price !== ''
  const body = [label, price].filter(Boolean).join(' ') + (stated ? ' ج' : '')
  const dflt = isDefault ? ' · الفئة الافتراضية' : ''
  if (!body) return ' · الرسوم: غير معلنة'
  return ` · الرسوم: ${body}${dflt}${tag ? ` · ${tag}` : ''}`
}

// The trips row prints the amount and the category on two lines instead of one run of four facts, and it prints
// one currency unit: a price that already names a currency word keeps its number and takes «ج.م».
const CURRENCY_WORD = /(جنيهًا|جنيه|جنيها|ج\.م\.?|ج)(?=$|\s)/
export function withCurrencyUnit(price) {
  const text = String(price ?? '').trim()
  if (!text) return ''
  return CURRENCY_WORD.test(text) ? text.replace(CURRENCY_WORD, 'ج.م') : text
}
export function tripFeeRows(fee, isDefault = false) {
  if (!fee) return null
  const label = String(fee.label || '').trim()
  const price = String(fee.price ?? '').trim()
  const stated = feeStatesAmount(fee) && price !== ''
  return { amount: stated ? withCurrencyUnit(price) : '', tag: feeStateTag(fee), variant: label, defaultVariant: !!isDefault }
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
