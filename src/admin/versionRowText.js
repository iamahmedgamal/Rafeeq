import { arDateTime } from '../utils/dateFormat.js'

// lang reaches the formatter: the same list is drawn in both languages, and an Arabic month name in the English
// panel is the bug this parameter exists for (measured 2026-12-17: «9 ديسمبر 2026» on the Plans & limits screen).
// The published-versions list is shared by the live-control, entitlements, card-template and profile-asset screens.
// It printed the stored publish timestamp exactly as the database holds it, and the version id with no label, so the
// first thing a person saw on every row was a machine value.
export const versionStamp = (value, missing = 'الوقت مش مسجّل', lang = 'ar') => {
  const date = typeof value?.toDate === 'function' ? value.toDate() : value ? new Date(value) : null
  return date && Number.isFinite(date.getTime()) ? arDateTime(date, { time: true, timeZone: 'Africa/Cairo', lang }) : missing
}

export const versionPublishedAt = (value, lang = 'ar') => versionStamp(value, 'تاريخ النشر مش مسجّل', lang)

export const versionIdText = id => (id ? String(id) : 'معرّف النسخة مش مسجّل')
