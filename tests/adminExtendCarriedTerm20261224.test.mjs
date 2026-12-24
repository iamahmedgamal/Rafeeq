// An extension the owner grants survives the next refund.
//
// A Play subscription keeps the receipt term it carried in `carriedOverExpiresAt`, and a refund falls back to it
// (termAfterRevoke). The extend path moved only `expiresAt`, so the next refund put the account back on the old carried
// term and the owner's days vanished without a trace (money path review, item 5, 24 December 2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { extendedCarriedTerm, termAfterRevoke } from '../server/_playVerify.js'

const now = Date.parse('2026-12-24T10:00:00.000Z')
const plus = days => new Date(now + days * 86400000).toISOString()

test('a running carried term moves by the same days the extension added', () => {
  const cur = { tier: 'pro', status: 'active', expiresAt: plus(10), carriedOverExpiresAt: plus(40), carriedOverSource: 'receipt' }
  const out = extendedCarriedTerm(cur, plus(20), 10, now)
  assert.equal(out.carriedOverExpiresAt, plus(50))
  assert.equal(out.carriedOverSource, 'receipt', 'the source of the carried term is kept, not renamed')
})

test('with nothing to carry, the extended term becomes the carried one', () => {
  const cur = { tier: 'pro', status: 'active', source: 'google_play', expiresAt: plus(5) }
  const out = extendedCarriedTerm(cur, plus(35), 30, now)
  assert.equal(out.carriedOverExpiresAt, plus(35))
  assert.equal(out.carriedOverSource, 'admin_extend')
})

test('an expired carried term is replaced rather than extended', () => {
  const cur = { carriedOverExpiresAt: plus(-3), carriedOverSource: 'receipt' }
  const out = extendedCarriedTerm(cur, plus(30), 30, now)
  assert.equal(out.carriedOverExpiresAt, plus(30))
  assert.equal(out.carriedOverSource, 'admin_extend')
})

test('a refund after the extension keeps the extended days instead of dropping them', () => {
  const cur = { tier: 'pro', status: 'active', source: 'google_play', expiresAt: plus(10), carriedOverExpiresAt: plus(10), carriedOverSource: 'receipt' }
  const extended = { ...cur, expiresAt: plus(40), ...extendedCarriedTerm(cur, plus(40), 30, now) }
  const after = termAfterRevoke(extended, now)
  assert.equal(after.tier, 'pro', 'the refund took the whole plan away from an account the owner had extended')
  assert.equal(after.expiresAt, plus(40))
})
