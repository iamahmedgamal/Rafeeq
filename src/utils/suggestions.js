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
  general: 'اقتراح عام',
  // «اسأل رفيق» answered a question the data could not answer. The question itself is the value: the assistant does
  // not invent one, it records what the person asked and what it looked in (Ahmed, 20 Dec 2026).
  missing: 'ناقص في الداتا'
})
// The kinds a person may pick in the app. «ناقص في الداتا» is not one of them: that row is written by the server when
// «اسأل رفيق» looked and found nothing, and a person choosing it by hand would be a complaint, not a missing fact.
export const APP_SUGGESTION_TYPE_KEYS = Object.freeze(['product', 'edit', 'error', 'general'])
export const SUGGESTION_TYPE_KEYS = APP_SUGGESTION_TYPE_KEYS

export const TARGET_KINDS = Object.freeze(['product', 'route', 'station', 'fare', 'company', 'service', 'school', 'app'])
export const TARGET_KIND_LABELS = Object.freeze({
  product: 'منتج', route: 'خط مواصلات', station: 'محطة', fare: 'أجرة', company: 'شركة', service: 'خدمة', school: 'مدرسة', app: 'التطبيق'
})

// ---- what «اسأل رفيق» files when the data has no answer ---------------------------------------------------------
//
// The model ends its answer with one machine line, and only when it actually looked and did not find: the value the
// question asked about, and which kind of data it belongs to. The line never reaches the person reading the answer;
// the endpoint strips it and files the suggestion instead.
export const MISSING_KINDS = Object.freeze(['route', 'station', 'fare', 'company', 'service'])
const MISSING_LINE = /\[\[missing:(route|station|fare|company|service)\]\]([\s\S]{2,160}?)\[\[\/missing\]\]/i

// The answer the person sees, and the suggestion the queue gets, from one model answer.
export function splitMissingMarker(answer) {
  const text = String(answer || '')
  const match = text.match(MISSING_LINE)
  if (!match) return { answer: text.trim(), missing: null }
  const value = match[2].replace(/\s+/g, ' ').trim()
  return {
    answer: text.replace(MISSING_LINE, '').replace(/\n{3,}/g, '\n\n').trim(),
    missing: value ? { kind: match[1].toLowerCase(), value: value.slice(0, SUGGESTION_LIMITS.targetLabelMax) } : null,
  }
}

// The document the queue receives. `searched` is what the assistant actually consulted, because a row that says
// «missing» without saying where it looked is a complaint, not a lead.
export const SEARCHED_KINDS = Object.freeze(['no-match', 'matched-no-answer'])

export function missingSuggestion({ uid = '', question = '', answer = '', searched = '', searchedKind = '', missing = null, conversationId = '', source = '', now = Date.now() } = {}) {
  if (!missing?.value || !MISSING_KINDS.includes(missing.kind)) return null
  const asked = String(question || '').trim().slice(0, SUGGESTION_LIMITS.textMax)
  if (asked.length < SUGGESTION_LIMITS.textMin) return null
  const payload = { question: asked, answer: String(answer || '').trim().slice(0, 600), searched: String(searched || '').trim().slice(0, SUGGESTION_LIMITS.noteMax) }
  // The sentence above is written in one language; the kind is what a screen can translate. Rows filed before this
  // existed carry only the sentence, so the screen keeps falling back to it.
  if (SEARCHED_KINDS.includes(searchedKind)) payload.searchedKind = searchedKind
  const target = { kind: missing.kind, label: missing.value }
  return {
    id: suggestionDocId({ uid, type: 'missing', target, payload, text: asked, now }),
    doc: {
      uid: String(uid || ''),
      type: 'missing',
      status: 'pending',
      via: 'ai',
      target,
      payload,
      text: asked,
      source: String(source || '').slice(0, SUGGESTION_LIMITS.sourceMax),
      conversationId: String(conversationId || ''),
      // No client clock: the write stamps createdAt as a server transform. A row written with an ISO string
      // sits in a different Firestore type bucket from the app's Timestamp rows, and the queue that sorts by
      // createdAt then shows it in the wrong place (25 Dec 2026).
      // A station is filed as a name with no point on the map. It becomes a place only when a reviewer types the
      // coordinates at acceptance; until then it says «مرشّح» and nothing downstream may treat it as located.
      ...(missing.kind === 'station' ? { station: { state: 'مرشّح' } } : {}),
    },
  }
}

export function suggestionCreatedAtMs(row) {
  const value = row?.createdAt
  if (value?.toDate) return value.toDate().getTime()
  // Rows written before the server transform carry an ISO string; a few carry epoch milliseconds. A defence, not a
  // second source of truth: the write path stamps a server timestamp, and the four old rows still need moving.
  if (typeof value === 'string') { const at = Date.parse(value); return Number.isFinite(at) ? at : 0 }
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  if (value?.seconds) return value.seconds * 1000
  return 0
}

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
  if (!APP_SUGGESTION_TYPE_KEYS.includes(type)) return 'اختار نوع الاقتراح الأول'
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

// A station the data is missing enters the queue as a candidate and stays one until a reviewer enters its
// coordinates at acceptance. Nothing computes a coordinate and nothing guesses one: a station without a point on the
// map is a name, and a name placed by arithmetic is a wrong place on a map.
export const STATION_STATES = Object.freeze({ candidate: 'مرشّح', established: 'مثبت' })

// Coordinates a reviewer typed, or the reason they are not usable yet. Accepts the numbers a person types; refuses a
// string that is not a number, an empty field, and anything outside the range of a real point on earth.
export function stationCoordinateProblem({ lat, lng } = {}) {
  const read = value => {
    if (value === null || value === undefined || String(value).trim() === '') return null
    const n = Number(value)
    return Number.isFinite(n) ? n : NaN
  }
  const la = read(lat)
  const ln = read(lng)
  if (la === null || ln === null) return 'المحطة بتفضل «مرشّح» لحد ما تدخل إحداثياتها'
  if (Number.isNaN(la) || Number.isNaN(ln)) return 'الإحداثيات لازم تكون أرقام'
  if (la < -90 || la > 90) return 'خط العرض لازم يكون بين -90 و90'
  if (ln < -180 || ln > 180) return 'خط الطول لازم يكون بين -180 و180'
  return ''
}

// What a reviewer may decide. Accepting is what awards points, so it carries the source that justified the change;
// a rejection carries a reason code from the closed set and no source is required to say no.
export function reviewProblem({ decision, source = '', reasonCode = '', note = '', targetKind = '', coords = null } = {}) {
  const value = String(decision || '')
  if (value !== 'accepted' && value !== 'rejected') return 'القرار لازم يكون قبول أو رفض'
  const text = String(source || '').trim()
  if (text.length > SUGGESTION_LIMITS.sourceMax) return `المصدر أطول من ${SUGGESTION_LIMITS.sourceMax} حرف`
  if (String(note || '').length > SUGGESTION_LIMITS.noteMax) return `الملاحظة أطول من ${SUGGESTION_LIMITS.noteMax} حرف`
  if (value === 'accepted') {
    if (text.length < SUGGESTION_LIMITS.sourceMin) return 'اكتب مصدر القبول (رابط أو وثيقة) قبل ما تقبل'
    // A station is accepted with the point a person put on it, not with a point derived from its neighbours.
    if (String(targetKind || '') === 'station') {
      const problem = stationCoordinateProblem(coords || {})
      if (problem) return problem
    }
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
  return `عدد البلاغات: ${value}`
}

// The reviewer's line for a row: the type, then what it is about.
export function suggestionHeading(row = {}) {
  const type = SUGGESTION_TYPES[row.type] || 'اقتراح'
  const label = String(row?.target?.label || '').trim()
  return label ? `${type} · ${label}` : type
}
