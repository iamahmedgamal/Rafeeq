// Launch night, Dec 2 2026, 21:43 Cairo (19:43Z). Source: Ahmed, public launch decision.
// Dashboard counters count real data from this moment on. Older records are hidden from
// counters only; nothing is deleted by this file.
export const LAUNCH_CUTOFF_ISO = '2026-12-02T19:43:00.000Z'
export const LAUNCH_CUTOFF_MS = Date.parse(LAUNCH_CUTOFF_ISO)
export const LAUNCH_CUTOFF_DATE = new Date(LAUNCH_CUTOFF_MS)
// The label carries the date on purpose: a number under it has to state its range in the same line,
// and «من الإطلاق» alone left the reader to guess which day. Date comes from LAUNCH_CUTOFF_ISO above.
export const LAUNCH_LABEL = 'من الإطلاق (2 ديسمبر 2026)'
// Downloads are counted per release file, and GitHub cannot split downloads of one
// file before and after launch night. The launch-night build is v2.10.50, published
// 2026-12-02T17:11:06Z, so downloads count from that release onward.
export const LAUNCH_BUILD_TAG = 'v2.10.50'
export const LAUNCH_DOWNLOAD_CUTOFF_ISO = '2026-12-02T17:11:06Z'
export const LAUNCH_DOWNLOAD_CUTOFF_MS = Date.parse(LAUNCH_DOWNLOAD_CUTOFF_ISO)
export function sinceLaunch(value) {
  let ms = null
  if (typeof value === 'string') ms = Date.parse(value)
  else if (typeof value === 'number') ms = value
  else if (value && typeof value.toMillis === 'function') ms = value.toMillis()
  else if (value instanceof Date) ms = value.getTime()
  return Number.isFinite(ms) && ms >= LAUNCH_CUTOFF_MS
}
