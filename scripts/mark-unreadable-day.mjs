// A day whose missing origins can never be read: the source does not answer for a travel date that has passed.
//
// Measured 29 Dec 2026, one pair asked by hand on three dates: 8->1 answered 2 bytes (`[]`) for 28/12, 6,774 bytes of
// trips for 29/12, and 24,038 for 30/12. So a day not finished before Cairo midnight is not "late", it is gone - and
// nothing in the index said so, which is how a person ends up chasing the same 23 origins for a week and believing the
// gap is ours.
//
// `meta.unreadableDays` is that record: written once, with the count, the reason and the measurement, and kept beside the
// days the file still serves. It is a statement about the source, not a permission to stop reading: a day that is still
// today is repairable and is not written here.
//
// Run: node scripts/mark-unreadable-day.mjs --day 2026-12-27 --missing 23 [--why "..."] [--write]
import fs from 'node:fs'

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}
const file = arg('file', 'public/data/transport-prices.index.json')
const day = String(arg('day', ''))
const missing = Number(arg('missing', '0'))
const why = String(arg('why', 'the source answers an empty list for a travel date that has passed, so these origins cannot be read again'))
const write = process.argv.includes('--write')

if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
  console.error('--day YYYY-MM-DD is required')
  process.exit(1)
}
if (!(missing > 0)) {
  console.error('--missing <n> is required and must be positive')
  process.exit(1)
}

const index = JSON.parse(fs.readFileSync(file, 'utf8'))
const meta = index.meta || (index.meta = {})
const current = meta.unreadableDays && typeof meta.unreadableDays === 'object' ? meta.unreadableDays : {}
const before = current[day] || null
const next = {
  ...current,
  [day]: {
    // The first measurement is kept: a later run that counted a different number was reading a different file, and
    // rewriting the number would quietly change what the record says about the source.
    missing: before?.missing ?? missing,
    why: before?.why || why,
    measuredAt: before?.measuredAt || new Date().toISOString(),
    ...(before ? { seenAgainAt: new Date().toISOString() } : {}),
  },
}
console.log(JSON.stringify({ day, before, after: next[day], written: write }))
if (write) {
  meta.unreadableDays = next
  fs.writeFileSync(file, JSON.stringify(index, null, 1) + '\n', 'utf8')
}
