import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminRewards.jsx', import.meta.url), 'utf8')
test('a reward with no recorded redemption count does not print zero', () => {
  assert.doesNotMatch(src, /row\.redeemed\|\|0/)
  assert.match(src, /Number\.isFinite\(row\.redeemed\)/)
  assert.match(src, /عدد الاستبدال مش مسجّل/)
})
