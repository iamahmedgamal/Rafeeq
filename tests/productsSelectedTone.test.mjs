import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 9 Dec: two rows in one filter block showed «selected» in two different colours (nile and brand), and the
// hidden-items counter was styled as the loudest thing on the screen while it is not a primary action.
//
// Ahmed, 15 Dec: the counter and the shelf behind it are gone. A record with no verdict is still a product in the
// catalogue and lists with the rest, so there is no «اعرض N منتج معندناش معلومات عن موقفه» button, no
// showUnconfirmed state and no filtered shelf. The colour rule below still holds and is still enforced.
test('one selected colour in the products filter block, and no hidden shelf for records with no verdict', () => {
  const src = readFileSync('src/components/ProductsDirectory.jsx', 'utf8')
  assert.ok(!/aria-pressed:bg-nile/.test(src), 'a filter chip still selects in a second colour')
  assert.match(src, /aria-pressed=\{!filters\.classification&&!filters\.alternatives\}[^>]*aria-pressed:bg-brand/, 'the All chip is not on the same selected tone')
  assert.ok(!/معندناش معلومات عن موقفه/.test(src), 'the hidden-items counter came back')
  assert.ok(!/showUnconfirmed/.test(src), 'the hidden shelf for records with no verdict came back')
  assert.match(src, /const allVisible = exact \? \(match \? \[match\] : \[\]\) : records/, 'records with no verdict are filtered out of the catalogue again')
})
