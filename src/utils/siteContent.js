import { isValidHttpsUrl, isValidIsoDate } from './dataValidation.js'

// Public, content-only overrides for the website feature cards and short notes on train cards.
// Anything missing or invalid falls back to the built-in text. Validation here runs in the browser,
// so it is a content guard, not server enforcement.
export const SITE_FEATURE_IDS = ['services', 'transit', 'worship', 'family', 'cards', 'products', 'ai']
export const SITE_LIMITS = { title: 60, body: 280, note: 240, trains: 60 }

const text = (value, max) => {
  if (typeof value !== 'string') return ''
  const plain = value.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  return plain.length > max ? '' : plain
}
const isDate = isValidIsoDate

export function normalizeSiteContent(raw) {
  const out = { features: {}, trainNotes: {} }
  if (!raw || typeof raw !== 'object') return out
  const features = raw.features && typeof raw.features === 'object' ? raw.features : {}
  for (const id of SITE_FEATURE_IDS) {
    const row = features[id]
    if (!row || typeof row !== 'object') continue
    const next = {
      title: text(row.title, SITE_LIMITS.title), body: text(row.body, SITE_LIMITS.body),
      titleEn: text(row.titleEn, SITE_LIMITS.title), bodyEn: text(row.bodyEn, SITE_LIMITS.body)
    }
    if (Object.values(next).some(Boolean)) out.features[id] = next
  }
  const notes = raw.trainNotes && typeof raw.trainNotes === 'object' ? raw.trainNotes : {}
  for (const [no, row] of Object.entries(notes).slice(0, SITE_LIMITS.trains)) {
    if (!/^[0-9A-Za-z-]{1,8}$/.test(no) || !row || typeof row !== 'object') continue
    const note = text(row.note, SITE_LIMITS.note)
    if (!note || !isDate(row.reviewedAt)) continue
    out.trainNotes[no] = { note, reviewedAt: row.reviewedAt, source: isValidHttpsUrl(row.source) ? row.source : '' }
  }
  return out
}

export function featureCopy(content, id, lang, base) {
  const row = content?.features?.[id]
  if (!row) return base
  const en = lang === 'en'
  return { title: (en ? row.titleEn : row.title) || base.title, body: (en ? row.bodyEn : row.body) || base.body }
}

// Draft-only issues that must not be silently discarded by object-key normalization.
export function siteTrainDraftIssues(rows = []) {
  const issues = [], seen = new Set()
  for (const [index, row] of rows.entries()) {
    const no = typeof row?.no === 'string' ? row.no.trim() : ''
    if (!no) {
      if ([row?.note, row?.reviewedAt, row?.source].some(value => typeof value === 'string' && value.trim())) issues.push({ index, code: 'missing-number' })
      continue
    }
    if (seen.has(no)) issues.push({ index, code: 'duplicate-number' })
    seen.add(no)
    if (typeof row.source === 'string' && row.source.trim() && !isValidHttpsUrl(row.source.trim())) issues.push({ index, code: 'invalid-source' })
  }
  return issues
}
