// 9 Dec: the hint hung below the button and landed on the hero card's top edge (17dp of a 169dp card at 360dp, and
// more at a larger font). It now lives in the header row, anchored to the row's own start edge, so its position
// depends on nothing that grows with the title or the button.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/AiAssistant.jsx', import.meta.url), 'utf8')

test('the hint is no longer hung under the button', () => {
  assert.doesNotMatch(src, /top-\[calc\(100%\+6px\)\]/)
})

test('it is rendered into the header row itself', () => {
  assert.match(src, /createPortal\(<span role="status" data-testid="assistant-entry-hint"/)
  assert.match(src, /document\.querySelector\('\.rf-appbar'\)/)
})

test('it is anchored to the row start, not to the button', () => {
  assert.match(src, /insetInlineEnd:'4\.25rem'/)
  assert.match(src, /absolute top-1\/2/)
})

test('it still cannot eat a tap', () => {
  assert.match(src, /pointer-events-none absolute top-1\/2/)
})
