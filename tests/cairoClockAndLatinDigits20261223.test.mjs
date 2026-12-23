// Muse review 4b7d7d66, items 4-7. Four numbers that were computed on the device instead of in Cairo, or printed in
// Arabic-Indic digits against the owner's ruling: the read line on a live bus row, the seats read time, the Al-Kahf
// (Friday) line, and the document-expiry counter.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const root = new URL('../', import.meta.url)
const read = p => fs.readFileSync(new URL(p, root), 'utf8')

test('the read line keeps Latin digits', () => {
  const src = read('src/components/BusLiveTrips.jsx')
  assert.match(src, /Intl\.DateTimeFormat\('ar-EG-u-nu-latn'/)
  assert.doesNotMatch(src, /DateTimeFormat\('ar-EG', \{ hour: '2-digit'/)
  // The check the review ran by hand: the pinned locale answers in Latin digits.
  const out = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }).format(new Date('2026-12-23T14:05:00Z'))
  assert.match(out, /[0-9]/, `expected Latin digits, got ${out}`)
  assert.doesNotMatch(out, /[\u0660-\u0669]/, `Arabic-Indic digits leaked: ${out}`)
})

test('the seats read time is Cairo time, not the device clock', () => {
  const src = read('src/components/EnrDayBoard.jsx')
  assert.match(src, /const readAt = answer\.readAt \? clockCairo\(new Date\(answer\.readAt\)\) : ''/)
  assert.doesNotMatch(src, /toLocaleTimeString\('en-GB', \{ hour: '2-digit', minute: '2-digit' \}\)/)
})

test('the Friday line is read in the prayer zone', () => {
  const src = read('src/components/HomeHub.jsx')
  assert.doesNotMatch(src, /weekdayAr\(new Date\(\)\)\.includes\('جمعة'\)/)
  assert.match(src, /weekday:'long',timeZone:'Africa\/Cairo'/)
})

test('the expiry counter counts Cairo calendar days', () => {
  const src = read('src/components/LifeTimeline.jsx')
  assert.match(src, /const cairoDayKey = \(\) => new Date\(\)\.toLocaleDateString\('en-CA', \{ timeZone: 'Africa\/Cairo' \}\)/)
  assert.match(src, /Date\.parse\(String\(d\.expiry\)\.slice\(0, 10\) \+ 'T00:00:00Z'\) - Date\.parse\(cairoDayKey\(\) \+ 'T00:00:00Z'\)/)
  assert.doesNotMatch(src, /Math\.ceil\(\(new Date\(d\.expiry\)\.getTime\(\) - now\)/)
})
