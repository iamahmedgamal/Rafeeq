// One queue for what people suggest or report about Rafeeq's data, and the rules that make a decision on it mean
// something. Shared by the app (what it may send), the API (what a decision may contain) and the dashboard (what it
// may ask for), so the three cannot drift apart.
//
// The four kinds are the ones the product asked for: a missing product, a correction to something that exists
// (a bus line, a service), a wrong piece of information, and a general suggestion. The target is what the reviewer
// needs to judge the row: a suggestion about «خط ٩٥٤» that does not name the line is a message, not a correction.

export const SUGGESTION_TYPES = Object.freeze({
  product: 'منتج ناقص',
  edit: 'تعديل على بيانات موجودة',
  error: 'معلومة غلط',
  general: 'اقتراح عام'
})
export const SUGGESTION_TYPE_KEYS = Object.freeze(Object.keys(SUGGESTION_TYPES))

export const TARGET_KINDS = Object.freeze(['product', 'route', 'service', 'school', 'app'])
export const TARGET_KIND_LABELS = Object.freeze({
  product: 'منتج', route: 'خط مواصلات', service: 'خدمة', school: 'مدرسة', app: 'التطبيق'
})

export const SUGGESTION_STATUSES = Object.freeze({ pending: 'مستني المراجعة', accepted: 'مقبول', rejected: 'مرفوض', discarded: 'مشطوب' })

export const REJECT_REASONS = Object.freeze({
  duplicate: 'مكرر',
  no_source: 'مفيش مصدر',
  wrong: 'غير صحيح',
  out_of_scope: 'خارج نطاق رفيق',
  other: 'سبب تاني'
})

export const SUGGESTION_LIMITS = Object.freeze({
  textMin: 5,
  textMax: 1000,
  nameMax: 80,
  targetIdMax: 120,
  targetLabelMax: 120,
  sourceMin: 10,
  sourceMax: 300,
  noteMax: 300,
  payloadValueMax: 120
})

// What one accepted suggestion is worth when settings/app does not name a value. The reviewer sees this number
// before pressing accept, so the award is never a surprise after the fact.
export const SUGGESTION_DEFAULT_POINTS = 20
export const SUGGESTION_MAX_POINTS = 100

// FNV-1a, 32 bits, as six base36 characters. Short, stable, synchronous: the same suggestion sent twice on the
// same day has to land on the same document, and a hash that needs crypto.subtle would make the id a promise.
export function shortHash(text) {
  let hash = 0x811c9dc5
  const value = String(text || '')
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(36).padStart(6, '0').slice(-6)
}

// The UTC day, the same unit the tickets collection uses for its one-report-a-day id.
export const suggestionDay = (now = Date.now()) => Math.floor(Number(now) / 86400000)

const segment = (value, max) => String(value || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, max)

// The subject of a suggestion, normalised: the barcode when there is one, then the product name, then the row the
// suggestion is about. The words a person typed are not part of it — a retry with one word changed is the same
// request, and the reviewer should not get two rows for it.
export function suggestionSubject({ target = {}, payload = {} } = {}) {
  const code = String(payload?.gtin || '').replace(/\D/g, '')
  if (code) return 'g' + code
  const name = String(payload?.name || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
  if (name) return 'n' + name.slice(0, 40)
  const id = String(target?.id || '').trim()
  if (id) return 't' + segment(id, 40)
  return ''
}

// The document id for one suggestion: who sent it, what it is about, on one UTC day. Nothing that changes between
// two attempts goes in — a double tap, a retry, or the same product suggested twice in a day lands on the row that
// is already there. Only a suggestion with no subject at all (a general idea about the app) falls back to its
// words, because otherwise every general idea that day would collide with the first one.
export function suggestionDocId({ uid, type, target = {}, payload = {}, text = '', now = Date.now() } = {}) {
  const parts = [
    segment(uid, 40),
    suggestionDay(now),
    segment(type, 12),
    segment(target.kind, 10),
    suggestionSubject({ target, payload }) || shortHash(text)
  ].filter(Boolean)
  return parts.join('_').slice(0, 128)
}

// Everything the app may put in a suggestion, as one bounded object. The app calls this before writing; the rules
// bound the same fields, so a client that skips this function still cannot widen the document.
export function suggestionProblem(input = {}) {
  const type = String(input.type || '')
  if (!SUGGESTION_TYPES[type]) return 'اختار نوع الاقتراح الأول'
  const text = String(input.text || '').replace(/\s+/g, ' ').trim()
  if (text.length < SUGGESTION_LIMITS.textMin) return 'اكتب الاقتراح في سطر واضح'
  if (text.length > SUGGESTION_LIMITS.textMax) return `الاقتراح أطول من ${SUGGESTION_LIMITS.textMax} حرف`
  const target = input.target || {}
  if (!TARGET_KINDS.includes(String(target.kind || ''))) return 'حدّد الاقتراح عن إيه'
  const id = String(target.id || '').trim()
  if ((type === 'edit' || type === 'error') && !id) return 'اختار الحاجة اللي عايز تعدّلها'
  if (id.length > SUGGESTION_LIMITS.targetIdMax) return 'مرجع الحاجة اللي بتتكلم عنها طويل'
  if (String(target.label || '').length > SUGGESTION_LIMITS.targetLabelMax) return 'اسم الحاجة اللي بتتكلم عنها طويل'
  if (String(input.name || '').length > SUGGESTION_LIMITS.nameMax) return 'الاسم أطول من الحد'
  if (input.payload !== undefined && input.payload !== null) {
    if (typeof input.payload !== 'object' || Array.isArray(input.payload)) return 'بيانات الاقتراح غير صالحة'
    for (const value of Object.values(input.payload)) {
      if (value !== null && value !== undefined && String(value).length > SUGGESTION_LIMITS.payloadValueMax) {
        return 'فيه قيمة في الاقتراح طويلة عن الحد'
      }
    }
  }
  return ''
}

// What a reviewer may decide. Accepting is what awards points, so it carries the source that justified the change;
// a rejection carries a reason code from the closed set and no source is required to say no.
export function reviewProblem({ decision, source = '', reasonCode = '', note = '' } = {}) {
  const value = String(decision || '')
  if (value !== 'accepted' && value !== 'rejected') return 'القرار لازم يكون قبول أو رفض'
  const text = String(source || '').trim()
  if (text.length > SUGGESTION_LIMITS.sourceMax) return `المصدر أطول من ${SUGGESTION_LIMITS.sourceMax} حرف`
  if (String(note || '').length > SUGGESTION_LIMITS.noteMax) return `الملاحظة أطول من ${SUGGESTION_LIMITS.noteMax} حرف`
  if (value === 'accepted') {
    if (text.length < SUGGESTION_LIMITS.sourceMin) return 'اكتب مصدر القبول (رابط أو وثيقة) قبل ما تقبل'
    return ''
  }
  if (!Object.prototype.hasOwnProperty.call(REJECT_REASONS, String(reasonCode || ''))) return 'اختار سبب الرفض'
  if (String(reasonCode) === 'other' && !String(note || '').trim()) return 'اكتب سبب الرفض'
  return ''
}

// The points one accepted suggestion is worth, from the same settings row the community rewards use. A value that is
// not a whole number between 0 and 100 is not a policy: the caller is told instead of the award being guessed.
export function suggestionPoints(settings = {}) {
  const raw = settings?.communityPointsRules?.suggestionApprove
  if (raw === undefined || raw === null || raw === '') return { ok: true, points: SUGGESTION_DEFAULT_POINTS }
  const value = Number(raw)
  if (!Number.isInteger(value) || value < 0 || value > SUGGESTION_MAX_POINTS) {
    return { ok: false, points: 0, error: 'راجع قيمة مكافأة الاقتراح في إعدادات النقاط (رقم صحيح من 0 لـ100)' }
  }
  return { ok: true, points: value }
}

// «اتبلّغ عنه ٧ مرات» — a count of one reads as a statement, not a tally.
export function barcodeReportCountLabel(count) {
  const value = Number(count) || 0
  if (value <= 0) return ''
  if (value === 1) return 'بلاغ واحد'
  if (value === 2) return 'بلاغين'
  return `${value} بلاغات`
}

// The reviewer's line for a row: the type, then what it is about.
export function suggestionHeading(row = {}) {
  const type = SUGGESTION_TYPES[row.type] || 'اقتراح'
  const label = String(row?.target?.label || '').trim()
  return label ? `${type} · ${label}` : type
}
