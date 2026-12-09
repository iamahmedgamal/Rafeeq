// 9 Dec: the hint hung below the button and landed on the hero card's top edge (17dp of a 169dp card at 360dp, and
// more at a larger font), so it moved into the header row. 9 Dec, the 17:11 video: the entry itself is a fixed mark
// at the bottom of the screen now, so the hint is anchored to that mark - above it, in its own box - and there is no
// header row left to anchor to.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/AiAssistant.jsx', import.meta.url), 'utf8')
const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')

test('the hint is no longer hung under the button', () => {
  assert.doesNotMatch(src, /top-\[calc\(100%\+6px\)\]/)
})

test('it is drawn with the entry, not into the app bar', () => {
  assert.match(src, /\{hint&&<span role="status" data-testid="assistant-entry-hint" className="rf-ask-entry-hint">/)
  assert.equal(src.includes("document.querySelector('.rf-appbar')"), false, 'the hint still looks for the header row')
  assert.equal(/createPortal\(<span role="status" data-testid="assistant-entry-hint"/.test(src), false, 'the hint is still portalled into another box')
})

test('it is anchored to the entry it points at', () => {
  assert.match(css, /\.rf-ask-entry-hint \{[^}]*bottom: calc\(100% \+ 8px\)/, 'the hint sits directly above the entry')
  assert.match(css, /\.rf-ask-entry-hint \{[^}]*inset-inline-end: 0/, 'and on the entry\u2019s own edge, not in the middle of the screen')
  assert.match(css, /\.rf-ask-entry-hint \{[^}]*width: max-content/, 'one line, never a wrapped block over the content')
})

test('it still cannot eat a tap', () => {
  assert.match(css, /\.rf-ask-entry-hint \{[^}]*pointer-events: none/)
})
