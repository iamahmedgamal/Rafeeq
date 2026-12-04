// Launch night, Dec 2 2026, 21:43 Cairo (19:43Z). Source: Ahmed, public launch decision.
// Dashboard counters count real data from this moment on. Older records are hidden from
// counters only; nothing is deleted by this file.
export const LAUNCH_CUTOFF_ISO = '2026-12-02T19:43:00.000Z'
export const LAUNCH_CUTOFF_MS = Date.parse(LAUNCH_CUTOFF_ISO)
export const LAUNCH_CUTOFF_DATE = new Date(LAUNCH_CUTOFF_MS)
export const LAUNCH_LABEL = 'من الإطلاق'
export function sinceLaunch(value) {
  let ms = null
  if (typeof value === 'string') ms = Date.parse(value)
  else if (typeof value === 'number') ms = value
  else if (value && typeof value.toMillis === 'function') ms = value.toMillis()
  else if (value instanceof Date) ms = value.getTime()
  return Number.isFinite(ms) && ms >= LAUNCH_CUTOFF_MS
}
