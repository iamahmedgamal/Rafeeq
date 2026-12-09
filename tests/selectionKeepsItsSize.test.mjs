import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 9 Dec: picking a chip changed its size, not only its colour, because the border existed on the
// unselected branch only. Rule: the border is always there, transparent when unselected; selection changes colour.
test('a selectable chip keeps its box when it is picked', () => {
  const schools = readFileSync('src/components/Schools.jsx', 'utf8')
  const line = schools.split('\n').find(l => l.includes('flowId === f.id')) || ''
  assert.ok(line, 'the school flow chips disappeared')
  assert.match(line, /rounded-2xl border px-3/, 'the chip does not always carry a border')
  assert.match(line, /'border-brand bg-brand text-white'/, 'the selected chip does not keep the border')
  assert.ok(!/\? 'bg-brand text-white'/.test(line), 'the selected branch still drops the border')

  const products = readFileSync('src/components/ProductsDirectory.jsx', 'utf8')
  const row = products.split('\n').find(l => l.includes("tx('products-categories')") && l.includes('<div')) || ''
  assert.ok(row, 'the category row disappeared')
  assert.match(row, /flex-wrap/, 'the category row still clips its last chip instead of wrapping')
  assert.ok(!/overflow-x-auto/.test(row), 'the category row still hides the cut behind a scroll with no cue')
})
