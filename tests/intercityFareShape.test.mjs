import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { splitPrintedFare } from '../src/utils/fareDisplay.js'

// The intercity card prints the amount on its own line and the provenance under it in grey, because a fare
// that prints as one long sentence puts the number and its caveat in the same weight and the eye cannot find
// the number. That split only works when the catalog value is two parts: an amount, then the note that
// explains it in parentheses. This test is the shape rule, so a future row cannot quietly go back to a
// sentence that hides the number.
const src = readFileSync('src/data/transit.js', 'utf8')
const start = src.indexOf('export const INTERCITY_BUSES = [')
const open = src.indexOf('[', start)
let depth = 0
let end = -1
for (let i = open; i < src.length; i += 1) {
  if (src[i] === '[') depth += 1
  else if (src[i] === ']') { depth -= 1; if (depth === 0) { end = i; break } }
}
const rows = JSON.parse(src.slice(open, end + 1))

// A printed amount is digits, separators and the currency, nothing else. «من 601 ج إلى 1,047 ج» and
// «283 ج و337 ج و391 ج» are ranges the reader has to assemble; «601-1,047 ج.م» and «283 / 337 / 391 ج.م»
// are the same facts in the form a price is read in.
const AMOUNT = /^[\d,./\s-]+ج\.م$/

test('every documented fare splits into an amount and the note that explains it', () => {
  const documented = rows.filter(r => r.fareVerifiedAt && /\d/.test(String(r.fare || '')))
  assert.ok(documented.length > 0, 'the catalog must still carry documented fares')
  for (const row of documented) {
    const { amount, note } = splitPrintedFare(row.fare)
    assert.match(amount, AMOUNT, `${row.id}: the amount must be a number in ج.م, not a sentence`)
    assert.ok(note.startsWith('(') && note.endsWith(')'), `${row.id}: the note must travel in parentheses`)
    // The card prints this line under the number, so it has to stay a line: the class breakdown belongs in
    // the row's own details, not in the sentence beside the price.
    assert.ok(note.length <= 48, `${row.id}: the note is ${note.length} characters, too long for the card line`)
    assert.ok(!/سوبر جو|بيزنس|إيليت|أيرو فيرست|رويال|جو ميني/.test(note), `${row.id}: the class breakdown belongs in fareDetail`)
  }
})

test('a fare with a class breakdown keeps it in fareDetail, not on the card line', () => {
  const withGrades = rows.filter(r => r.fareDetail)
  assert.ok(withGrades.length > 0, 'the catalog must still carry the breakdown it removed from the card')
  for (const row of withGrades) {
    assert.ok(String(row.fareDetail).length > 8, `${row.id}: an empty fareDetail`)
    assert.ok(!String(row.fare).includes(String(row.fareDetail)), `${row.id}: the detail must not repeat on the card`)
  }
})

// One currency on the screen. «ج» beside a number in one card and «ج.م» in the next reads as two units.
test('no intercity fare prints the currency as a bare ج', () => {
  const bad = rows.filter(r => /(^|[\s\d])ج(\s|$)/.test(String(r.fare || '')))
  assert.deepEqual(bad.map(r => r.id), [], 'a fare still prints «ج» instead of «ج.م»')
})

// The link under the card names the operator. «موقع الشركة المذكور» says nothing the card has not already
// said, and the company name is what a person looks for on a booking page.
test('the operator link is labelled with the company name', () => {
  const ui = readFileSync('src/components/Transit.jsx', 'utf8')
  assert.ok(ui.includes('siteLabel(item.company)'), 'the link must print the company name')
  // A comment may quote the old label to explain why it went; only code counts. Whole comment lines are
  // stripped first, so the explanation stays and a resurrected label still fails.
  const code = ui.split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')
  assert.ok(!code.includes('موقع الشركة المذكور'), 'the old label is gone from the screen')
  assert.match(ui, /const siteLabel = name =>/, 'the label is built in one place')
})
