import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 9 Dec: two rows in one filter block showed «selected» in two different colours (nile and brand), and the
// hidden-items counter was styled as the loudest thing on the screen while it is not a primary action.
test('one selected colour in the products filter block, and the counter is quiet', () => {
  const src = readFileSync('src/components/ProductsDirectory.jsx', 'utf8')
  assert.ok(!/aria-pressed:bg-nile/.test(src), 'a filter chip still selects in a second colour')
  assert.match(src, /aria-pressed=\{!filters\.classification&&!filters\.alternatives\}[^>]*aria-pressed:bg-brand/, 'the All chip is not on the same selected tone')
  const counter = src.split('\n').find(l => l.includes('معندناش معلومات عن موقفه')) || ''
  assert.ok(counter, 'the hidden-items counter disappeared')
  assert.ok(!/className=\{link\}/.test(counter), 'the counter is still styled as a link')
  assert.match(counter, /text-xs font-normal/, 'the counter is not small plain text')
})
