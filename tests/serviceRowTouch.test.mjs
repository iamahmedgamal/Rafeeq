import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: every favourite button names its own row and the row is at least 44px tall to tap.
test('the favourite button names the service it belongs to', () => {
  const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.ok(!src.includes('aria-label="تثبيت في المفضلة"'), 'all favourite buttons still share one label')
  assert.match(src, /aria-label=\{isFav\?`شيل \$\{s\.name\} من المفضلة`:`ثبّت \$\{s\.name\} في المفضلة`\}/)
  assert.match(src, /aria-pressed=\{isFav\}/)
})

test('the row and its favourite button reach the 44px minimum', () => {
  const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.match(src, /className="flex min-h-11 flex-1 items-center text-right font-bold">\{s\.name\}/)
  assert.match(src, /'grid h-11 w-11 shrink-0 place-items-center rounded-lg '/)
})
