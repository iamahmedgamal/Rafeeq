import test from 'node:test'
import assert from 'node:assert/strict'
import { SUPERJET_SAMPLE as S } from '../src/data/superjetSample.js'

test('Super Jet sample is dated, directional, and has no availability field', () => {
  assert.equal(S.meta.travelDate, '2026-11-22')
  assert.equal(S.meta.currency, 'EGP')
  assert.match(S.meta.direction, /Cairo outbound only/)
  assert.equal(S.routes.reduce((n, r) => n + r.trips, 0), S.meta.rowCount)
  for (const r of S.routes) {
    assert.equal(r.from, 'Cairo')
    assert.ok(r.priceMinEgp > 0 && r.priceMaxEgp >= r.priceMinEgp)
    assert.ok(!('seatsLeft' in r))
  }
})
