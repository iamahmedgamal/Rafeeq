import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 9 Dec: on a 318px brand row the logo plate was 112×64 and the name column measured 70px, so
// «منتج واحد مسجّل» wrapped to two lines under a name that had no room. Measured after: plate 48×40, name 146px,
// counter on one line. The text is what the person came to read.
test('the brand row gives its text the space, and the plate stays small there only', () => {
  const mark = readFileSync('src/components/BrandMark.jsx', 'utf8')
  assert.match(mark, /size = 'h-16 w-28'/, 'the shared default changed, so the brand reference screen moved too')
  const dir = readFileSync('src/components/ProductsDirectory.jsx', 'utf8')
  assert.match(dir, /<BrandMark brand=\{group\.brand\} size="h-10 w-12"\/>/, 'the products brand row lost its smaller plate')
  const summary = dir.split('\n').find(l => l.includes('list-none items-center gap-2') && l.includes('<summary')) || ''
  assert.ok(summary, 'the brand row summary lost the tighter gap')
})
