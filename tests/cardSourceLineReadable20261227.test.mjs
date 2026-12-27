// 27 Dec 2026 (Ahmed, through main): the source under a verse was 22px on a 1080px card and read as a smudge on a
// phone. The line that says where the words come from has to be readable: its size follows the verse's own size, and
// its ink is picked by measured contrast against the colour it sits on, not by taste.
import test from 'node:test'
import assert from 'node:assert/strict'
import { contrastRatio, readableSourceInk, cardSourceSize } from '../src/utils/studioCardImage.js'

test('the source line is at least 60% of the verse size, and never a smudge', () => {
  assert.equal(cardSourceSize(86, true), 52, 'a full-size verse gets a 52px source')
  assert.equal(cardSourceSize(50, true), 36, 'a verse that had to shrink keeps a readable 36px source')
  assert.ok(cardSourceSize(86, true) >= 86 * 0.6 - 1, 'the source fell under 60% of the verse size')
  assert.equal(cardSourceSize(86, false), 24, 'a data card keeps its footer line as it was')
})

test('the source ink clears 4.5:1 on every theme a card can be drawn on', () => {
  // The devotional surface is the kind gradient (dark teal to teal); the night palette replaces it. A cream line is
  // the candidate ink, and these are the backgrounds it can land on.
  const backgrounds = ['#092E2D', '#176457', '#0F172A']
  for (const bg of backgrounds) {
    const ink = readableSourceInk(bg, ['#FFF9E9', '#F4E4BC', '#FFFFFF'])
    const ratio = contrastRatio(ink, bg)
    assert.ok(ratio >= 4.5, `source ink ${ink} on ${bg} is ${ratio.toFixed(2)}:1, under the 4.5 floor`)
  }
})

test('the contrast measure is the real one: black on white is 21, a colour on itself is 1', () => {
  assert.equal(Math.round(contrastRatio('#000000', '#FFFFFF')), 21)
  assert.equal(contrastRatio('#176457', '#176457'), 1)
})
