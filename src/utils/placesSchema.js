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
    hoursStatus: raw.hoursStatus || defaults.hoursStatus || null,
    hoursSource: String(raw.hoursSource || defaults.hoursSource || '').trim(),
    hoursCheckedAt: raw.hoursCheckedAt || defaults.hoursCheckedAt || null,
    hoursOmissionNote: String(raw.hoursOmissionNote || defaults.hoursOmissionNote || '').trim(),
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
    return { status: 'stale', label: `يحتاج مراجعة (${daysOld} يوم)`, daysOld, tone: 'coral' }
  }
  if (daysOld > 90) {
    return { status: 'aging', label: `مراجعة قريبة (${daysOld} يوم)`, daysOld, tone: 'gold' }
  }
  return { status: 'fresh', label: 'محدّث وموثق', daysOld, tone: 'emerald' }
}

function normalizeArabicText(s = '') {
  return String(s || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function detectDuplicatePlaces(places = [], distanceThresholdKm = 0.12) {
  const normalized = places.map(p => normalizePlace(p))
  const duplicates = []
  for (let i = 0; i < normalized.length; i++) {
    for (let j = i + 1; j < normalized.length; j++) {
      const a = normalized[i]
      const b = normalized[j]
      if (!a.name || !b.name) continue
      const sameCategory = a.category === b.category
      const nameA = normalizeArabicText(a.name)
      const nameB = normalizeArabicText(b.name)
      const nameOverlap = nameA === nameB || (nameA.length > 6 && nameB.length > 6 && (nameA.includes(nameB) || nameB.includes(nameA)))
      const dist = haversineKm(a.latitude, a.longitude, b.latitude, b.longitude)
      const closeCoords = dist !== null && dist <= distanceThresholdKm
      if ((sameCategory && nameOverlap) || (sameCategory && closeCoords && nameA.split(' ')[0] === nameB.split(' ')[0])) {
        duplicates.push({ primaryId: a.id, duplicateId: b.id, distanceKm: dist, reason: nameOverlap ? 'name_match' : 'proximity' })
      }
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
