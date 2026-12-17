import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: every favourite button names its own row and the row is at least 44px tall to tap.
test('the favourite button names the service it belongs to', () => {
  const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.ok(!src.includes('aria-label="تثبيت في المفضلة"'), 'all favourite buttons still share one label')
  assert.match(src, /aria-label=\{isFav\?ts\('شيل \{name\} من المفضلة', \{name: s\.name\}\):ts\('ثبّت \{name\} في المفضلة', \{name: s\.name\}\)\}/)
  assert.match(src, /aria-pressed=\{isFav\}/)
})

test('the row and its favourite button reach the 44px minimum', () => {
  const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  // 9 Dec: the name is the row's only action now, drawn as a filled button, so the class changed. The 44px
  // minimum and the press answer are still required, and this pins them on the button itself.
  assert.match(src, /className="rf-tap flex min-h-11[^"]*">\{s\.name\}/)
  // 9 Dec 3:38: he moved the star out of the row into the card's end corner so the name gets the full card
  // width. The rule this pins is the 44px target, not where the button sits, so h-11 w-11 stays pinned and the
  // position classes are free. A star smaller than 44px, or one squeezed into the corner, still fails here.
  assert.match(src, /'[^']*\bh-11 w-11\b[^']*place-items-center rounded-lg '/)
})
