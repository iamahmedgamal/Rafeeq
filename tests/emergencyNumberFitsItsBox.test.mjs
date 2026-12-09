// 9 Dec: the hotline number sat in an 18dp line box while the glyph was 20dp, so the ink printed outside its own
// box at 320, 360 and 390. leading-none on a text-lg/black number is 18dp; the box now follows the glyph.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('the hotline number is not set in a line box shorter than its glyph', () => {
  assert.doesNotMatch(app, /font-black leading-none text-brand/)
})

test('it has a line box that fits the glyph', () => {
  assert.match(app, /font-black leading-tight text-brand dark:text-mint/)
})
