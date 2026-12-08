import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed's fourth annex, items 51 and 64: a chip strip that runs past the edge looked cut, with no sign there was
// more of it. The shared strip class now fades both edges, so every screen that uses it shows the cut and the way on.
const src = readFileSync(new URL('../src/components/ui/StateViews.jsx', import.meta.url), 'utf8')

test('the shared chip strip fades both edges', () => {
  const row = src.match(/export const CHIP_ROW_CLS = '([^']*)'/)[1]
  assert.match(row, /\[mask-image:linear-gradient\(to_right,transparent,black_24px,black_calc\(100%-24px\),transparent\)\]/)
  assert.match(row, /overflow-x-auto/)
})

test('the scrolling section switch still uses that class', () => {
  assert.match(src, /scroll \? CHIP_ROW_CLS/)
})
