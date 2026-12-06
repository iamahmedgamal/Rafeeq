// A stored phone field is not automatically dialable: rows carry placeholders
// like "-" or free text, and href={'tel:'+value} turns those into a button that
// does nothing when tapped. A dead button teaches the user the app is broken;
// a missing number should look missing.
export function telHref(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  // "19723 - 19724" and "19 / 19724" are ranges: dialling them concatenates
  // two numbers, so a spaced separator means no single target.
  if (/\d\s*[-\/,]\s*\d/.test(raw) && /\s[-\/,]\s/.test(raw)) return ''
  const compact = raw.replace(/[\s\-().]/g, '')
  if (!/^\+?\d{3,}$/.test(compact)) return ''
  return 'tel:' + compact
}
