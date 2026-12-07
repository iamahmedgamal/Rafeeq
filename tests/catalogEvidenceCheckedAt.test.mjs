// The review line reads the field the corpus actually writes. Intercity rows carry checkedAt - the date somebody
// last looked at the row - and never carried verifiedAt, so before this the line could not show a date at all.
// The fare and schedule stamps are gates on what may be printed as verified; they are not review dates.
import test from 'node:test'
import assert from 'node:assert/strict'
import { catalogEvidence } from '../src/utils/catalogEvidence.js'

const now = Date.parse('2026-12-07')
const url = 'https://go-bus.com/en'

test('a row that carries checkedAt has a review date, and that date is the one it carries', () => {
  assert.deepEqual(catalogEvidence({ url, checkedAt: '2026-12-03' }, now), { state: 'recorded', date: '2026-12-03', source: url })
  assert.equal(catalogEvidence({ url, checkedAt: '2026-01-06' }, now).state, 'stale')
})

test('checkedAt is the review date even when a row also carries a verified stamp', () => {
  assert.equal(catalogEvidence({ url, checkedAt: '2026-12-03', verifiedAt: '2026-11-01' }, now).date, '2026-12-03')
})

test('a row with only the fare and schedule gates shows no review date rather than borrowing one', () => {
  assert.deepEqual(catalogEvidence({ url, fareVerifiedAt: '2026-12-03', scheduleVerifiedAt: '2026-12-03' }, now), { state: 'unknown', date: '', source: url })
})

test('a checkedAt date without an https source is still unconfirmed', () => {
  assert.equal(catalogEvidence({ checkedAt: '2026-12-03' }, now).state, 'unknown')
  assert.equal(catalogEvidence({ url, checkedAt: '2026-13-01' }, now).state, 'unknown')
  assert.equal(catalogEvidence({ url, checkedAt: '2027-01-01' }, now).state, 'unknown')
})
