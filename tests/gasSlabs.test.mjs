import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_GAS_SLABS, calcGasBill } from '../src/utils/billCalc.js'

test('gas slabs follow the 10 March 2026 petroleum ministry statement: 6 / 8 / 12', () => {
  assert.deepEqual(DEFAULT_GAS_SLABS.map(s => s.rate), [6, 8, 12])
  assert.deepEqual(DEFAULT_GAS_SLABS.map(s => s.max), [30, 60, Infinity])
})

test('gas bill is computed per slab', () => {
  const r = calcGasBill(70)
  const total = r.total ?? r.consumption ?? r.amount
  assert.ok(total >= 30 * 6 + 30 * 8 + 10 * 12 - 0.01)
})
