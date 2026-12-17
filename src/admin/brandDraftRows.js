// Rows for the brand-reference editor. The editor used to be one JSON textarea: a missing source or a
// mistyped date came back as "الصف 3 غير صالح", and the person had to find which field by eye.
// These helpers keep the row shape the publisher already validates, and name the row and the field.
import { BOYCOTT_TIERS } from '../data/boycottBrandReference.js'
import { CLEAR_TIERS, brandOverlayRow } from '../utils/brandOverlay.js'

// The three verdicts an editor picks by name, then the narrower rulings underneath them.
// The three verdicts an editor picks by name; the narrower rulings live behind a collapsed group so a
// published row never loses its verdict, but the everyday choice stays three lines long.
export const PRIMARY_VERDICTS = [
  ['israeli-registered-subsidiary', 'شركة إسرائيلية / فرع مسجل'],
  ['owner-ruling', 'مقاطعة بقرار جهة'],
  ['not-boycotted-verified', 'مش مشمول (اتأكد)'],
]
export const WIDER_VERDICTS = [
  ['parent-company-rule', 'قاعدة الشركة الأم المقاطعة'],
  ['us-parent-rule', 'قاعدة الشركة الأم الأمريكية'],
  ['albadeel-boycott-list', 'قائمة البديل'],
  ['community-boycott-list', 'قائمة مقاطعة مجتمعية'],
  ['egypt-boycott-americana', 'مقاطعة أمريكانا (مصر)'],
  ['egypt-local-verified', 'مش مشمول (تحقق محلي)'],
  ['egypt-press-documented', 'صحافة مصرية موثقة'],
  ['egypt-press-reported-list', 'قوائم صحافة مصرية'],
  ['bds-priority', 'BDS: أولوية'],
  ['bds-grassroots', 'BDS: قواعد شعبية'],
  ['bds-pressure', 'BDS: ضغط'],
  ['rafeeq-verified-family-policy', 'سياسة العيلة (رفيق)'],
]
const PRIMARY_TIERS = PRIMARY_VERDICTS.map(([tier]) => tier)
export const tierLabel = tier => [...PRIMARY_VERDICTS, ...WIDER_VERDICTS].find(([t]) => t === tier)?.[1] || ''
export const isPrimaryTier = tier => PRIMARY_TIERS.includes(tier)

export const emptyBrandDraftRow = () => ({ brand: '', company: '', tier: '', source: '', checkedAt: '', note: '' })

const FIELDS = ['brand', 'company', 'tier', 'source', 'checkedAt', 'note']
const val = (row, key) => String(row?.[key] ?? '').trim()
export const isBlankDraftRow = row => FIELDS.every(key => !val(row, key))

// The screen reads and writes day/month/year. 05/12 means 5 December to this reader, never 12 May.
const DISPLAY_DAY = /^(\d{2})\/(\d{2})\/(\d{4})$/
export function parseDisplayDay(value) {
  const match = DISPLAY_DAY.exec(String(value || '').trim())
  if (!match) return ''
  const [, d, m, y] = match
  const iso = `${y}-${m}-${d}`
  const parsed = new Date(iso + 'T00:00:00Z')
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === iso ? iso : ''
}
export const formatDisplayDay = value => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''))
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(value || '')
}
const today = () => new Date().toISOString().slice(0, 10)

// Errors read as "الصف 2 · المصدر: …" so the row and the field are both on screen.
export function validateBrandDraftRows(rows, now = today(), includeBlank = false) {
  const errors = [], seen = new Map()
  rows.forEach((row, index) => {
    if (!includeBlank && isBlankDraftRow(row)) return
    const n = index + 1, add = (field, message) => errors.push(`الصف ${n} · ${field}: ${message}`)
    if (!val(row, 'brand')) add('العلامة', 'مطلوبة')
    if (!val(row, 'company')) add('الشركة', 'مطلوبة')
    if (!val(row, 'tier')) add('الحكم', 'اختر حكم من القايمة')
    else if (!Object.hasOwn(BOYCOTT_TIERS, val(row, 'tier'))) add('الحكم', 'الحكم مش معروف')
    const source = val(row, 'source')
    if (!source) add('المصدر', 'مطلوب، ورابط https بس')
    else { try { const u = new URL(source); if (u.protocol !== 'https:') add('المصدر', 'لازم يبدأ بـ https') } catch { add('المصدر', 'مش رابط صحيح') } }
    const date = val(row, 'checkedAt'), iso = parseDisplayDay(date)
    if (!date) add('تاريخ المراجعة', 'مطلوب بصيغة يوم/شهر/سنة')
    else if (!iso) add('تاريخ المراجعة', 'تاريخ غير صالح، اكتبه يوم/شهر/سنة زي 05/12/2026')
    else if (iso > now) add('تاريخ المراجعة', 'تاريخ في المستقبل')
    if (CLEAR_TIERS.includes(val(row, 'tier')) && val(row, 'note').length < 30) add('ملاحظة', 'الحكم الأخضر محتاج ملاحظة 30 حرف على الأقل توضح أساسه')
    // Anything the row builder still refuses (Arabic-Indic digits, angle brackets) gets one plain sentence.
    if (!errors.some(e => e.startsWith(`الصف ${n} ·`)) && !brandOverlayRow({ ...row, brand: val(row, 'brand'), company: val(row, 'company'), tier: val(row, 'tier'), source: val(row, 'source'), checkedAt: iso, note: val(row, 'note') }, now)) add('البيانات', 'فيها حروف مش مسموحة أو أرقام عربية-هندية')
    const key = val(row, 'brand').toLowerCase()
    if (key) { if (seen.has(key)) add('العلامة', `مكررة، نفس العلامة في الصف ${seen.get(key)}`); else seen.set(key, n) }
  })
  return errors
}

export const draftRowsJson = rows => JSON.stringify(rows
  .filter(row => !isBlankDraftRow(row))
  .map(row => ({ ...row, checkedAt: parseDisplayDay(row.checkedAt) || row.checkedAt })))

// What the disabled publish button is waiting for, in the reader's words, in field order.
export const missingFields = (rows, now = today()) => {
  const order = ['العلامة', 'الشركة', 'الحكم', 'المصدر', 'تاريخ المراجعة', 'ملاحظة']
  const missing = new Set()
  // An untouched editor still says what the first row needs, so the disabled button is never a silent wall.
  const filled = rows.filter(row => !isBlankDraftRow(row))
  const probe = filled.length ? filled : rows.slice(0, 1)
  for (const row of probe) {
    for (const error of validateBrandDraftRows([row], now, !filled.length)) missing.add(error.split(' \u00b7 ')[1]?.split(':')[0]?.trim())
  }
  return order.filter(field => missing.has(field))
}
