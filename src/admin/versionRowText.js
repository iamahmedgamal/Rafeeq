import { arDateTime } from '../utils/dateFormat.js'

// The published-versions list is shared by the live-control, entitlements, card-template and profile-asset screens.
// It printed the stored publish timestamp exactly as the database holds it, and the version id with no label, so the
// first thing a person saw on every row was a machine value.
export const versionStamp = (value, missing = 'الوقت مش مسجّل') => {
  const date = typeof value?.toDate === 'function' ? value.toDate() : value ? new Date(value) : null
  return date && Number.isFinite(date.getTime()) ? arDateTime(date, { time: true, timeZone: 'Africa/Cairo' }) : missing
}

export const versionPublishedAt = value => versionStamp(value, 'تاريخ النشر مش مسجّل')

export const versionIdText = id => (id ? String(id) : 'معرّف النسخة مش مسجّل')
