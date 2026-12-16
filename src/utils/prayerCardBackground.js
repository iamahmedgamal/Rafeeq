// The prayer card's background: chosen from the dashboard, read by the app.
//
// The card stays the flat nile surface until something is set here. A background is an image laid behind the card's
// own content; it never changes the card's shape, height, padding or words. Two ways to name one: a preset that
// ships inside the APK, so it is on the device before any network call, or an image the owner uploaded, carried as a
// data URL inside the same settings document the app already reads (profile assets travel this way too).
//
// A date range is what lets a Ramadan background arrive on its own and leave after Eid without anyone remembering to
// change it back. A dated row beats the standing one, and when two dated rows are live at once the one that started
// later takes the card, so a newer occasion does not need a list reordered.
import { hasArabicIndicDigits, isValidIsoDate } from './dataValidation.js'

export const PRAYER_CARD_WIDTH = 1200
export const PRAYER_CARD_HEIGHT = 498
// The weight budget. People open this app every day on Egyptian mobile data, so a background is 50 KB of WebP at
// most, and the dashboard refuses anything heavier before it can be published.
export const PRAYER_CARD_MAX_BYTES = 50 * 1024
// base64 spends four characters on every three bytes, and the data URL prefix is 23 of them.
export const PRAYER_CARD_MAX_DATA_URL = 23 + Math.ceil(PRAYER_CARD_MAX_BYTES / 3) * 4
export const PRAYER_CARD_SCHEDULED_LIMIT = 12
export const PRAYER_CARD_NAME_LIMIT = 60

// The presets the app can show. Ids are the contract between the dashboard and the APK: the dashboard picks one by id
// and the device resolves it to a bundled file, so a preset costs no network at all.
//
// One ships today. The photograph is Al-Azhar's minarets at night, 1170x450 (the card is 390x150 at 3x), licensed from
// Pexels and recorded with its source and photographer in public/prayer-cards/SOURCES.md. The other three are slots:
// they keep their ids so a second preset can be added later without code, and they stay `ready: false` until a picture
// and its licence arrive together. A slot with no picture cannot be published, and the card keeps drawing its flat
// surface.
//
// Nothing generated or borrowed goes in these slots. An image ships inside a commercial app only with a licence behind
// it, and that licence is recorded with the file.
export const PRAYER_CARD_PRESETS = Object.freeze([
  // The owner's four photographs, already cropped to the card's real ratio by Muse from his originals at 1344x756: each
  // one gave up a different amount of top or bottom, so none of them is a stretched copy of another. The card measures
  // 361x150dp = 2.41:1 on the device, and 1200x498 is that ratio; the old 1170x450 was 2.60:1 and wrong.
  { id: 'al-azhar-night', name: 'الأزهر ليلاً', nameEn: 'Al-Azhar at night', src: '/prayer-cards/azhar-night.jpg', ready: true },
  { id: 'muhammad-ali', name: 'محمد علي — القلعة', nameEn: 'Muhammad Ali Mosque', src: '/prayer-cards/muhammad-ali.jpg', ready: true },
  { id: 'sultan-rifai', name: 'السلطان حسن والرفاعي', nameEn: 'Sultan Hassan and Al-Rifai', src: '/prayer-cards/sultan-rifai.jpg', ready: true },
  { id: 'qaitbay', name: 'قايتباي — الإسكندرية', nameEn: 'Qaitbay, Alexandria', src: '/prayer-cards/qaitbay.jpg', ready: true }
])

export const presetById = id => PRAYER_CARD_PRESETS.find(row => row.id === id) || null
export const presetReady = id => Boolean(presetById(id)?.ready)

// The Cairo day, not the device's: a background scheduled for Ramadan must turn on at the same moment for a user in
// Kuwait, and the rest of the app already keeps its dates on this clock.
export const todayInCairo = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/
const DATA_PREFIX = 'data:image/webp;base64,'
const u32 = (bytes, at) => (bytes.charCodeAt(at) | (bytes.charCodeAt(at + 1) << 8) | (bytes.charCodeAt(at + 2) << 16) | (bytes.charCodeAt(at + 3) << 24)) >>> 0
const u24 = (bytes, at) => bytes.charCodeAt(at) | (bytes.charCodeAt(at + 1) << 8) | (bytes.charCodeAt(at + 2) << 16)
const u16 = (bytes, at) => bytes.charCodeAt(at) | (bytes.charCodeAt(at + 1) << 8)

// The size a WebP actually declares, read from its own header. Three container shapes carry a still image and each
// keeps the numbers in a different place: extended (VP8X), lossy (VP8) and lossless (VP8L).
export function webpSize(bytes) {
  if (typeof bytes !== 'string' || bytes.length < 30) return null
  if (bytes.slice(0, 4) !== 'RIFF' || bytes.slice(8, 12) !== 'WEBP') return null
  const chunk = bytes.slice(12, 16)
  if (chunk === 'VP8X') return { width: u24(bytes, 24) + 1, height: u24(bytes, 27) + 1 }
  if (chunk === 'VP8 ') {
    if (bytes.charCodeAt(23) !== 0x9d || bytes.charCodeAt(24) !== 0x01 || bytes.charCodeAt(25) !== 0x2a) return null
    return { width: u16(bytes, 26) & 0x3fff, height: u16(bytes, 28) & 0x3fff }
  }
  if (chunk === 'VP8L') {
    if (bytes.charCodeAt(20) !== 0x2f) return null
    const bits = u32(bytes, 21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 }
  }
  return null
}

// Why an uploaded image cannot be published, or null when it can. The header is read rather than trusted: a 4000px
// photograph renamed to .webp passes a prefix test and then costs a phone forty times the bytes it agreed to.
export function prayerCardImageProblem(value) {
  if (typeof value !== 'string' || !value.startsWith(DATA_PREFIX)) return 'webp'
  if (value.length > PRAYER_CARD_MAX_DATA_URL) return 'weight'
  const encoded = value.slice(DATA_PREFIX.length)
  if (!BASE64.test(encoded)) return 'base64'
  let bytes
  try { bytes = atob(encoded) } catch { return 'base64' }
  if (bytes.length > PRAYER_CARD_MAX_BYTES) return 'weight'
  const size = webpSize(bytes)
  if (!size) return 'webp'
  if (size.width !== PRAYER_CARD_WIDTH || size.height !== PRAYER_CARD_HEIGHT) return 'size'
  return null
}

// The bytes behind a data URL, for the dashboard to show the weight it is about to publish.
export function dataUrlByteSize(value) {
  if (typeof value !== 'string') return 0
  const comma = value.indexOf(',')
  if (comma < 0) return 0
  const encoded = value.slice(comma + 1)
  const padding = encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0
  return Math.max(0, Math.floor(encoded.length * 3 / 4) - padding)
}

const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : ''
const ID = /^[a-z0-9_-]{1,40}$/
const date = value => (value === '' || value === undefined || value === null) ? '' : (isValidIsoDate(value) ? value : null)

// One row: a preset id or an uploaded image, never both and never neither, because a row that names no image would
// publish as a background that shows nothing while the dashboard says one is set.
function cleanBackground(raw, { named }) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const preset = raw.preset === undefined || raw.preset === '' ? '' : String(raw.preset)
  const image = raw.image === undefined || raw.image === '' ? '' : raw.image
  if (preset && image) return null
  if (!preset && !image) return null
  if (preset && !presetReady(preset)) return null
  if (image && prayerCardImageProblem(image)) return null
  const row = { ...(preset ? { preset } : { image }) }
  if (!named) return row
  const name = text(raw.name, PRAYER_CARD_NAME_LIMIT)
  if (!name || hasArabicIndicDigits(name) || !ID.test(String(raw.id || ''))) return null
  const from = date(raw.from), to = date(raw.to)
  if (from === null || to === null) return null
  // A scheduled row with no day never applies to anything, which is a row that lies about being scheduled.
  if (!from && !to) return null
  if (from && to && from > to) return null
  return { id: String(raw.id), name, ...row, ...(from ? { from } : {}), ...(to ? { to } : {}) }
}

// The whole document, or null when any part of it is wrong: a dashboard that publishes half a list publishes a
// background nobody chose. An empty document is valid and means the flat card.
export function prayerCardBackgrounds(value) {
  if (value?.schemaVersion !== 1) return null
  // The published head document carries the version it was saved as and when, beside the value itself. Those are the
  // publisher's own fields, not a part of the choice, and they are dropped here rather than refused: the app reads the
  // head document, so refusing them would make every published background unreadable on the device.
  const extra = Object.keys(value).find(key => !['schemaVersion', 'default', 'scheduled', 'version', 'publishedAt'].includes(key))
  if (extra) return null
  const scheduledRaw = value.scheduled === undefined || value.scheduled === null ? [] : value.scheduled
  if (!Array.isArray(scheduledRaw) || scheduledRaw.length > PRAYER_CARD_SCHEDULED_LIMIT) return null
  const seen = new Set()
  const scheduled = []
  for (const raw of scheduledRaw) {
    const row = cleanBackground(raw, { named: true })
    if (!row || seen.has(row.id)) return null
    seen.add(row.id)
    scheduled.push(row)
  }
  let fallback = null
  if (value.default !== undefined && value.default !== null) {
    fallback = cleanBackground(value.default, { named: false })
    if (!fallback) return null
  }
  return { schemaVersion: 1, default: fallback, scheduled }
}

export function backgroundApplies(row, day) {
  if (!row || (!row.from && !row.to)) return false
  return (!row.from || day >= row.from) && (!row.to || day <= row.to)
}

// What the card shows on a given Cairo day: the newest live dated row, else the standing one, else nothing at all
// (which draws the flat card the app has always drawn).
export function activePrayerCardBackground(config, day = todayInCairo()) {
  if (!config) return null
  const live = (config.scheduled || []).filter(row => backgroundApplies(row, day))
  live.sort((a, b) => String(b.from || '').localeCompare(String(a.from || '')))
  const chosen = live[0] || (config.default ? { ...config.default, id: 'default', name: '' } : null)
  if (!chosen) return null
  const preset = presetReady(chosen.preset) ? presetById(chosen.preset) : null
  const src = preset ? preset.src : chosen.image
  if (!src) return null
  return { id: chosen.id, name: preset ? preset.name : chosen.name, src, source: preset ? 'preset' : 'upload' }
}

