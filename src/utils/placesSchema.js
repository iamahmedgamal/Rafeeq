import { getGovernorate } from './placeStatus.js'

export const PLACE_VERIFICATION_STATES = ['unverified', 'needs_verification', 'verified', 'stale']
export const PLACE_SOURCE_TYPES = ['official', 'osm', 'community', 'curated']

function slugifyId(text = '') {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48)
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  if([lat1,lng1,lat2,lng2].some(value=>value===null||value===undefined||typeof value==='string'&&!value.trim()))return null
  const a1 = Number(lat1), o1 = Number(lng1), a2 = Number(lat2), o2 = Number(lng2)
  if (![a1, o1, a2, o2].every(Number.isFinite)) return null
  const r = x => (x * Math.PI) / 180
  const dLat = r(a2 - a1)
  const dLng = r(o2 - o1)
  const k = Math.sin(dLat / 2) ** 2 + Math.cos(r(a1)) * Math.cos(r(a2)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(k), Math.sqrt(1 - k))
}

export function normalizePlace(raw = {}, defaults = {}) {
  const name = String(raw.name || defaults.name || '').trim()
  const coordinate=value=>value===null||value===undefined||typeof value==='string'&&!value.trim()?null:Number(value)
  const lat = coordinate(raw.latitude ?? raw.lat)
  const lng = coordinate(raw.longitude ?? raw.lng)
  const category = String(raw.category || defaults.category || 'general').trim()
  const governorate = String(raw.governorate || defaults.governorate || getGovernorate(name)).trim()

  const id = String(
    raw.id ||
    defaults.id ||
    `${category}_${slugifyId(name)}_${Number.isFinite(lat) ? lat.toFixed(3) : '0'}`
  )

  const verificationStatus = PLACE_VERIFICATION_STATES.includes(raw.verificationStatus)
    ? raw.verificationStatus
    : ((raw.verifiedAt || defaults.verifiedAt) ? 'verified' : (defaults.verificationStatus || 'unverified'))

  const sourceType = PLACE_SOURCE_TYPES.includes(raw.sourceType)
    ? raw.sourceType
    : (defaults.sourceType || 'curated')

  const confidenceRaw = Number(raw.confidence ?? defaults.confidence ?? (verificationStatus === 'verified' ? 0.9 : 0.6))
  const confidence = Number.isFinite(confidenceRaw) ? Math.min(1, Math.max(0, confidenceRaw)) : 0.6

  return {
    id,
    name,
    category,
    governorate,
    address: String(raw.address || defaults.address || '').trim(),
    latitude: Number.isFinite(lat) ? lat : null,
    longitude: Number.isFinite(lng) ? lng : null,
    phone: String(raw.phone || defaults.phone || '').trim(),
    website: String(raw.website || raw.url || defaults.website || '').trim(),
    openingHours: String(raw.openingHours || raw.hours || defaults.openingHours || '').trim(),
    source: String(raw.source || defaults.source || 'دليل رفيق المحلي').trim(),
    sourceUrl: String(raw.sourceUrl || raw.url || defaults.sourceUrl || '').trim(),
    sourceType,
    verificationStatus,
    verifiedAt: raw.verifiedAt || defaults.verifiedAt || null,
    lastUpdatedAt: raw.lastUpdatedAt || defaults.lastUpdatedAt || null,
    confidence,
    metadata: raw.metadata && typeof raw.metadata === 'object' ? raw.metadata : {}
  }
}

export function getPlaceFreshness(place = {}, now = new Date()) {
  const refDateStr = place.verifiedAt || place.lastUpdatedAt
  if (!refDateStr) {
    return { status: 'unverified', label: 'غير موثق بعد', daysOld: null, tone: 'neutral' }
  }
  const refMs = Date.parse(refDateStr)
  if (!Number.isFinite(refMs)) {
    return { status: 'unverified', label: 'تاريخ غير صالح', daysOld: null, tone: 'neutral' }
  }
  const daysOld = Math.max(0, Math.floor((now.getTime() - refMs) / 86400000))
  if (place.verificationStatus === 'stale' || daysOld > 180) {
    return { status: 'stale', label: `محتاج مراجعة (${daysOld} يوم)`, daysOld, tone: 'coral' }
  }
  if (daysOld > 90) {
    return { status: 'aging', label: `اتراجع من قريب (${daysOld} يوم)`, daysOld, tone: 'gold' }
  }
  return { status: 'fresh', label: 'محدّث وموثق', daysOld, tone: 'emerald' }
}

// The comparable form of a place name: one spelling of alef, ta marbuta and ya, no punctuation, one space
// between words. The duplicate rules compare these, and the build-time audit names a pair as a copy of one row
// only when two records agree on this form.
export function normalizePlaceName(s = '') {
  return String(s || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// Two names are compared for containment only when both are longer than six characters: a short name is a
// common word («مرور», «سجل») and would match half the corpus. A seven-character window is therefore the
// shortest string that can prove one name sits inside another, so the index below is keyed on those windows.
const CONTAINMENT_MIN_LENGTH = 7
const CONTAINMENT_WINDOW = 7
// 0.002° of latitude is about 222 m, so two points 120 m apart always fall in the same grid cell or a
// touching one, and three-by-three neighbours cover the whole threshold.
const PROXIMITY_CELL_DEGREES = 0.002

// Two rows are the same entity only when the entity's own name matches, word for word, once the words every
// office name shares are set aside. A containment test was matching on any word the longer name happened to hold:
// «6 اكتوبر» sat inside «وحدة تراخيص مرور الدقي (مجمع مرور الجيزة - طريق الواحات، 6 أكتوبر)» and the audit called a
// Doki licensing unit and a 6 October office the same place 28 km apart. Everything the name says stays in the
// comparison, including the parenthesis, because «جوازات الإسكندرية (العطارين)» and «إدارة جوازات الإسكندرية
// (محطة الرمل)» are two offices and only that parenthesis tells them apart.
const GENERIC_NAME_WORDS = new Set(['وحدة', 'وحدات', 'مرور', 'تراخيص', 'ادارة', 'إدارة', 'اداره', 'مكتب', 'مجمع', 'فرع', 'قسم', 'نيابة'])

export function entityNameKey(name) {
  const words = normalizePlaceName(name).split(/\s+/).filter(Boolean)
  const entityWords = words
    .filter(word => !GENERIC_NAME_WORDS.has(word))
    .filter(word => !(word.startsWith('و') && GENERIC_NAME_WORDS.has(word.slice(1))))
  return entityWords.sort().join(' ')
}

export function detectDuplicatePlaces(places = [], distanceThresholdKm = 0.12) {
  const normalized = places.map(p => normalizePlace(p))
  const names = normalized.map(p => normalizePlaceName(p.name))
  const entityKeys = normalized.map(p => entityNameKey(p.name))
  const firstWords = names.map(name => name.split(' ')[0] || '')

  // Candidate pairs come from three indexes instead of every row against every row. The 1,104-place corpus
  // made the old double loop 2.5 s of CPU inside the request that called it; the indexes make it
  // milliseconds. The pair rules after the loop still decide every candidate, so the list is unchanged.
  const candidates = new Set()
  const pairKey = (i, j) => (i < j ? `${i}|${j}` : `${j}|${i}`)
  const byName = new Map()
  const byWindow = new Map()
  const byCell = new Map()

  for (let i = 0; i < normalized.length; i++) {
    const place = normalized[i]
    const name = names[i]
    if (!name) continue

    const nameKey = `${place.category}\u0000${name}`
    let sameName = byName.get(nameKey)
    if (!sameName) byName.set(nameKey, (sameName = []))
    for (const j of sameName) candidates.add(pairKey(i, j))
    sameName.push(i)

    if (name.length >= CONTAINMENT_MIN_LENGTH) {
      const overlapping = new Set()
      for (let at = 0; at + CONTAINMENT_WINDOW <= name.length; at++) {
        const held = byWindow.get(`${place.category}\u0000${name.slice(at, at + CONTAINMENT_WINDOW)}`)
        if (!held) continue
        for (const j of held) if (j !== i) overlapping.add(j)
      }
      for (const j of overlapping) candidates.add(pairKey(i, j))
      for (let at = 0; at + CONTAINMENT_WINDOW <= name.length; at++) {
        const key = `${place.category}\u0000${name.slice(at, at + CONTAINMENT_WINDOW)}`
        const held = byWindow.get(key)
        if (held) held.push(i)
        else byWindow.set(key, [i])
      }
    }

    if (Number.isFinite(place.latitude) && Number.isFinite(place.longitude)) {
      const row = Math.round(place.latitude / PROXIMITY_CELL_DEGREES)
      const column = Math.round(place.longitude / PROXIMITY_CELL_DEGREES)
      for (let dRow = -1; dRow <= 1; dRow++) {
        for (let dColumn = -1; dColumn <= 1; dColumn++) {
          const held = byCell.get(`${place.category}\u0000${firstWords[i]}\u0000${row + dRow}\u0000${column + dColumn}`)
          if (held) for (const j of held) candidates.add(pairKey(i, j))
        }
      }
      const key = `${place.category}\u0000${firstWords[i]}\u0000${row}\u0000${column}`
      const held = byCell.get(key)
      if (held) held.push(i)
      else byCell.set(key, [i])
    }
  }

  const ordered = [...candidates].map(key => key.split('|').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const duplicates = []
  for (const [i, j] of ordered) {
    const a = normalized[i]
    const b = normalized[j]
    if (!a.name || !b.name || a.category !== b.category) continue
    const nameA = names[i]
    const nameB = names[j]
    const keyA = entityKeys[i]
    const keyB = entityKeys[j]
    const nameOverlap = nameA === nameB || (keyA !== '' && keyA === keyB)
    // The distance is only read when a pair is reported, so a pair that cannot match on either rule is dropped
    // before the trigonometry: on the insurance list that is most of the candidates.
    if (!nameOverlap && firstWords[i] !== firstWords[j]) continue
    const dist = haversineKm(a.latitude, a.longitude, b.latitude, b.longitude)
    const closeCoords = dist !== null && dist <= distanceThresholdKm
    if (nameOverlap || closeCoords) {
      duplicates.push({ primaryId: a.id, duplicateId: b.id, distanceKm: dist, reason: nameOverlap ? 'name_match' : 'proximity' })
    }
  }
  return duplicates
}

export function validatePlaceRecord(p = {}) {
  const lat=p.latitude??p.lat,lng=p.longitude??p.lng
  const validLat = typeof lat === 'number' && Number.isFinite(lat) && lat >= 21.5 && lat <= 32.0
  const validLng = typeof lng === 'number' && Number.isFinite(lng) && lng >= 24.5 && lng <= 37.2
  const validName = typeof p.name === 'string' && p.name.trim().length >= 2
  return { valid: Boolean(validName && validLat && validLng), validName, validLat, validLng }
}

// A phone number is only as good as the page it was read from. The office sheet dials whatever is
// stored, so the sentence that tells a user the number is unconfirmed has to read the recorded
// source rather than being a blanket string: the day a row gains a sourced phone, the sentence
// disappears for that row alone and every other row keeps it.
export function placePhoneIsSourced(record) {
  return Array.isArray(record?.placeTextSource?.fields) && record.placeTextSource.fields.includes('phone')
}
