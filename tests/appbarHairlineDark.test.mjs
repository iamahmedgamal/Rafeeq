import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed's fifth annex, item 58: in the black theme the app bar sat on a black page with no line between them.
// It now carries a hairline in the dark themes, and stays transparent in the light ones.
const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('the app bar draws a hairline in dark themes', () => {
  assert.match(src, /rf-appbar sticky top-0 z-30 mb-2 flex items-center justify-between gap-2 border-b border-transparent pb-2 pt-\[calc\(env\(safe-area-inset-top,0px\)\+8px\)\] dark:border-white\/10 /)
})
