import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// 0069, re-cut on b7913638: the selected chip used to gain its border only when off, so picking a chip made it
// 2px narrower than its neighbours and the row shuffled. The border is in the base now, and the selected chip
// swaps the colour instead of the width.
test('a train filter chip keeps its border when selected', () => {
  const src = readFileSync('src/components/TrainsFilters.jsx', 'utf8')
  const line = src.split('\n').find(l => l.includes('const chip = on =>')) || ''
  assert.ok(line, 'the chip template disappeared')
  assert.match(line, /rounded-full border px-3/, 'the border is not in the chip base')
  assert.match(line, /on \? 'border-brand bg-brand/, 'the selected chip does not keep a brand border')
})
