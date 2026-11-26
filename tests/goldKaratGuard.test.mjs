import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareLocalGold } from '../src/utils/localGoldPreparation.js'
const now = Date.parse('2026-11-26T12:00:00Z')
const asset = (slug, sell) => ({ slug, category: 'metals', kind: 'metal', market: 'competitive', unit: 'EGP/g', observedAt: '2026-11-26T11:00:00Z', freshness: { state: 'fresh', stale: false }, sellers: [{ seller: 'A', buy: sell - 10, sell }] })
const build = (k24, k21, k18) => ({ schemaVersion: 1, generatedAt: '2026-11-26T11:30:00Z', assets: [asset('gold-24k', k24), asset('gold-21k', k21), asset('gold-18k', k18)] })
test('karat ratios stay physical or the snapshot is rejected', () => {
  assert.ok(prepareLocalGold(build(8000, 7000, 6000), now))
  assert.equal(prepareLocalGold(build(8000, 8000, 6000), now), null)
  assert.equal(prepareLocalGold(build(8000, 7000, 3000), now), null)
})
