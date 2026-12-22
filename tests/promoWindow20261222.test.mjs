// Two ways a promo code's window lied about itself (independent review, W4-2 and W4-3).
//
// 1. A date the mint could not parse became '' - stored as an empty expiresAt, which means a code that never expires,
//    with no error shown to the person who minted it. The redeem side failed open on the same input, because
//    `new Date('bad') < now` is false.
// 2. A date-only value («2026-06-30», what <input type="date"> sends) parsed as midnight UTC, which is 02:00 or 03:00
//    in Cairo: a campaign valid through 30 June ended 21 hours early.
import assert from 'node:assert/strict'
import test from 'node:test'

import { endOfCairoDay, promoWindowProblem } from '../api/promo.js'

const at = iso => Date.parse(iso)

test('a date-only expiry runs to the end of that day in Cairo', () => {
  const end = endOfCairoDay('2026-06-30')
  assert.equal(end, '2026-06-30T21:59:59.000Z')
  // 22:00 UTC on the 30th is already the 31st in Cairo, so the code has expired by then.
  assert.equal(promoWindowProblem({ expiresAt: end }, at('2026-06-30T21:00:00Z')), '')
  assert.equal(promoWindowProblem({ expiresAt: end }, at('2026-06-30T22:30:00Z')), 'expired')
})

test('a full timestamp is left exactly as it is', () => {
  assert.equal(endOfCairoDay('2026-06-30T12:00:00Z'), '2026-06-30T12:00:00Z')
})

test('a stored date that cannot be parsed is refused, not skipped', () => {
  assert.equal(promoWindowProblem({ expiresAt: 'bad' }, at('2026-06-30T10:00:00Z')), 'expired')
  assert.equal(promoWindowProblem({ startsAt: '٣٠/٠٦/٢٠٢٦' }, at('2026-06-30T10:00:00Z')), 'not-started')
})

test('a window with no dates is always open, and a normal window opens and closes', () => {
  const now = at('2026-06-30T10:00:00Z')
  assert.equal(promoWindowProblem({}, now), '')
  assert.equal(promoWindowProblem({ startsAt: '2026-06-01T00:00:00Z', expiresAt: '2026-07-01T00:00:00Z' }, now), '')
  assert.equal(promoWindowProblem({ startsAt: '2026-07-01T00:00:00Z' }, now), 'not-started')
  assert.equal(promoWindowProblem({ expiresAt: '2026-06-01T00:00:00Z' }, now), 'expired')
})
