import { hasArabicIndicDigits, isValidHttpsUrl, isValidIsoDate } from './dataValidation.js'
import { siteTextForLang, isSiteMarketingSafe } from './siteMarketingGuard.js'

// Public, content-only overrides for the website feature cards and short notes on train cards.
// Anything missing or invalid falls back to the built-in text. Validation here runs in the browser,
// so it is a content guard, not server enforcement.
export const SITE_FEATURE_IDS = ['services', 'transit', 'worship', 'cards', 'products', 'ai']
export const SITE_LIMITS = { title: 60, body: 280, note: 240, trains: 60 }

const text = (value, max) => {
  if (typeof value !== 'string' || hasArabicIndicDigits(value)) return ''
  const plain = value.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  return plain.length > max ? '' : plain
}
const isDate = isValidIsoDate

// Our own copy needs no authority, but a sentence that could be wrong about the world does: a figure, a date,
// a price, or a claim about a government body. The test is the question a reviewer can answer in one second.
const FACTUAL = /\d|حكوم|وزار|جهة رسمية|قانون|رسمي|بموجب|يجب|ممنوع|مسموح|جنيه|%/
// An English field that holds Arabic is not a translation, it is the Arabic copy pasted into the wrong box, and the
// public page prints it to an English reader as if it were English (found 17 Dec 2026). The same rule already runs on
// the live-settings screen (AdminLiveSettings rejects Arabic in banner/card En fields); this is the site-content
// equivalent, kept here so every writer passes through it, not only the screen.
const ARABIC_LETTERS = /[\u0600-\u06FF]/
export const siteEnglishFields = ['titleEn', 'bodyEn']
export const arabicInEnglishField = (row, fields = siteEnglishFields) => fields.find(key => ARABIC_LETTERS.test(String(row?.[key] ?? ''))) || ''

export const featureNeedsSource = row => [row?.title, row?.body, row?.titleEn, row?.bodyEn].some(value => typeof value === 'string' && FACTUAL.test(value))
const STAFF_EMAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })

// Who last said this and when, taken from the session rather than typed. No URL is invented for our own copy.
export function stampSiteReview(value, { email = '', at = today() } = {}) {
  const features = value?.features && typeof value.features === 'object' ? value.features : {}
  const stamped = Object.fromEntries(Object.entries(features).map(([id, row]) => [id, { ...row, reviewedAt: at, reviewedBy: email }]))
  return { ...value, features: stamped }
}

export function normalizeSiteContent(raw) {
  const out = { features: {}, trainNotes: {} }
  if (!raw || typeof raw !== 'object') return out
  const features = raw.features && typeof raw.features === 'object' ? raw.features : {}
  for (const id of SITE_FEATURE_IDS) {
    const row = features[id]
    if (!row || typeof row !== 'object') continue
    const copy = {
      title: text(row.title, SITE_LIMITS.title), body: text(row.body, SITE_LIMITS.body),
      titleEn: text(row.titleEn, SITE_LIMITS.title), bodyEn: text(row.bodyEn, SITE_LIMITS.body)
    }
    // Arabic in an English field is dropped rather than stored: the page would print it to an English reader as
    // English. The screen refuses the save outright; this is the second line of defence for any other writer.
    for (const key of siteEnglishFields) if (arabicInEnglishField(copy, [key])) copy[key] = ''
    // An empty feature is dropped, as before. Provenance rides along only with real copy.
    if (!Object.values(copy).some(Boolean)) continue
    out.features[id] = {
      ...copy,
      ...(isDate(row.reviewedAt) ? { reviewedAt: row.reviewedAt } : {}),
      ...(typeof row.reviewedBy === 'string' && STAFF_EMAIL.test(row.reviewedBy) ? { reviewedBy: row.reviewedBy } : {}),
      ...(isValidHttpsUrl(row.source) ? { source: row.source } : {})
    }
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

// A published train note, or nothing. The dashboard has edited these since the site content screen shipped and no
// screen rendered them: the note was validated, stored, published, and never shown. Only a note with words in it
// comes back, so an empty row cannot print an empty line or a lone heading on the card.
export function trainNoteFor(content, no) {
  const key = String(no || '').trim()
  if (!key) return null
  const row = content?.trainNotes?.[key]
  const note = typeof row?.note === 'string' ? row.note.trim() : ''
  if (!note) return null
  return { note, source: typeof row?.source === 'string' ? row.source.trim() : '', reviewedAt: row?.reviewedAt || '' }
}

export function featureCopy(content, id, lang, base) {
  const row = content?.features?.[id]
  if (!row) return base
  const en = lang === 'en'
  // Muse 17 Dec: dashboard copy reaches the public site, so it passes the marketing guard on the way out — a plan
  // price or a Pro pitch stored in a feature card would otherwise print on a page that must carry neither.
  return { title: siteTextForLang(en ? row.titleEn : row.title, lang) || base.title, body: siteTextForLang(en ? row.bodyEn : row.body, lang) || base.body }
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

// Strict replacement publication. Legacy reads may omit empty maps/schema only;
// malformed rows and unknown fields are never silently discarded by the editor.
export function validateSiteContentPublication(input, legacy = false) {
  const plain = value => value && typeof value === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(value)) && !Array.isArray(value)
  if (!plain(input) || Object.keys(input).some(key => !['schemaVersion', 'features', 'trainNotes'].includes(key)) || (input.schemaVersion !== 1 && !(legacy && input.schemaVersion === undefined))) return null
  if (!legacy && (!Object.hasOwn(input, 'features') || !Object.hasOwn(input, 'trainNotes'))) return null
  const features = Object.hasOwn(input, 'features') ? input.features : legacy ? {} : null, trainNotes = Object.hasOwn(input, 'trainNotes') ? input.trainNotes : legacy ? {} : null
  if (!plain(features) || !plain(trainNotes) || Object.keys(trainNotes).length > SITE_LIMITS.trains) return null
  const limits = { title: SITE_LIMITS.title, body: SITE_LIMITS.body, titleEn: SITE_LIMITS.title, bodyEn: SITE_LIMITS.body }
  const validText = (value, max, allowEmpty = true) => typeof value === 'string' && value.length <= max && !hasArabicIndicDigits(value) && !/<[^>]*>|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value) && (allowEmpty || !!value.trim())
  const allowedFeatureKeys = [...Object.keys(limits), 'reviewedAt', 'reviewedBy', 'source']
  for (const [id, row] of Object.entries(features)) {
    if (!SITE_FEATURE_IDS.includes(id) || !plain(row) || Object.keys(row).some(key => !allowedFeatureKeys.includes(key))) return null
    if (Object.keys(row).some(key => Object.hasOwn(limits, key) && !validText(row[key], limits[key]))) return null
    if (arabicInEnglishField(row)) return null
    if (Object.keys(limits).some(key => !isSiteMarketingSafe(row[key]))) return null
    // Provenance is required on every new publication. Legacy reads keep working, which is why this sits in the !legacy branch.
    if (!legacy) {
      if (!isDate(row.reviewedAt) || row.reviewedAt > today()) return null
      if (typeof row.reviewedBy !== 'string' || !STAFF_EMAIL.test(row.reviewedBy)) return null
      if (featureNeedsSource(row) && !isValidHttpsUrl(row.source)) return null
    }
    if (row.source !== undefined && typeof row.source !== 'string') return null
    if (row.source && (row.source.length > 2048 || !isValidHttpsUrl(row.source))) return null
  }
  for (const [no, row] of Object.entries(trainNotes)) {
    if (!/^[0-9A-Za-z-]{1,8}$/.test(no) || !plain(row) || Object.keys(row).some(key => !['note', 'reviewedAt', 'source'].includes(key)) || !Object.hasOwn(row, 'note') || !Object.hasOwn(row, 'reviewedAt') || (!legacy && !Object.hasOwn(row, 'source')) || !validText(row.note, SITE_LIMITS.note, false) || !isDate(row.reviewedAt)) return null
    if ((!legacy || row.source !== undefined) && typeof row.source !== 'string') return null
    const source = row.source?.trim() || ''
    if (source) {
      if (source.length > 2048 || !isValidHttpsUrl(source)) return null
      const url = new URL(source)
      if (url.username || url.password) return null
    }
  }
  const normalized = normalizeSiteContent({ features, trainNotes: Object.fromEntries(Object.entries(trainNotes).map(([no, row]) => [no, { ...row, source: row.source?.trim() || '' }])) })
  if (Object.keys(normalized.trainNotes).length !== Object.keys(trainNotes).length) return null
  return { schemaVersion: 1, ...normalized }
}
