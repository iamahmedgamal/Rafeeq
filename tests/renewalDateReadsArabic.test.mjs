// 9 Dec: «حسابي» printed the Pro renewal as «18/12/2026» in the middle of an Arabic screen. The day is still the
// Cairo day of the expiry instant, said the way every other date in the app is said.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { arDate } from '../src/utils/dateFormat.js'

const card = fs.readFileSync(new URL('../src/components/SubscriptionCard.jsx', import.meta.url), 'utf8')

test('the renewal date goes through arDate, not en-GB', () => {
  assert.doesNotMatch(card, /toLocaleDateString\('en-GB'/)
  // The day goes through arDate with the screen's language: Arabic words on the Arabic card, English ones on the
  // English card, never a raw en-GB string (22 Dec 2026).
  assert.match(card, /return arDate\(day, lang\)/)
})

test('the day is still the Cairo day of the expiry instant', () => {
  assert.match(card, /toLocaleDateString\('en-CA', \{ timeZone: 'Africa\/Cairo' \}\)/)
})

test('the shape is the one the rest of the app uses', () => {
  assert.equal(arDate('2026-12-18'), '18 ديسمبر 2026')
})
