import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// 9 Dec, measured at 360 in the light theme: the home rate line «= 54.09 ج.م» drew #5C6C66 on the page floor
// #D4DCD7 - 3.96:1, under AA. Text that sits on the page floor takes brand ink (13 101 95, 4.63:1 on the same
// floor); the card secondary ink stays for text inside a white card, where it measures fine.
test('the home rate line uses brand ink, not the card secondary tone', () => {
  const src = readFileSync('src/components/HomeHub.jsx', 'utf8')
  const line = src.split('\n').find(l => l.includes('{homeRate}')) || ''
  assert.ok(line, 'the home rate line disappeared')
  assert.ok(!line.includes('--rf-card-2nd-ink'), 'the rate line still uses the card secondary ink on the page floor')
  assert.match(line, /c-brand-ink/, 'the rate line does not use brand ink')
})
