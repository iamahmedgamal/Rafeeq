// Validates only user input, not medical suitability. Never supplies treatment defaults.
export function manualMedicationSchedule({interval, days, ongoing, start}) {
  if (!String(interval ?? '').trim() || !String(start ?? '').trim()) return null
  const hrs = Number(interval)
  const courseDays = Number(days)
  const at = new Date(start)
  if (!Number.isFinite(hrs) || hrs < 1 || !Number.isFinite(at.getTime())) return null
  if (!ongoing && (!String(days ?? '').trim() || !Number.isInteger(courseDays) || courseDays < 1 || courseDays > 90)) return null
  // 365 is an existing internal scheduling horizon, not a suggested treatment duration.
  const storedDays = ongoing ? 365 : courseDays
  return {hrs, days:storedDays, total:Math.max(1,Math.round(storedDays*24/hrs)), startAt:at.toISOString()}
}
