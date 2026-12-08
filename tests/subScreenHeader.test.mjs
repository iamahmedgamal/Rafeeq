import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: on a sub-screen the brand is the mark, not a word glued to the title.
test('the sub-screen header does not print the brand word next to the title', () => {
  const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.ok(!src.includes("رجوع للرئيسية'}><Logo s={22}/><span className=\"text-sm font-bold"), 'the brand word still sits beside the title')
  assert.match(src, /<Logo s=\{22\}\/><\/button>\n\s+<span aria-hidden="true" className="mx-0\.5 h-4 w-px shrink-0/)
})
