import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { CARD_FREE_SKINS, CARD_PALETTES, CARD_SKINS, skinColors } from '../src/utils/cardsStudio.js'
import { contrast, parseHex } from '../src/utils/nameColor.js'

test('card skins are Pro only and return four valid colours', () => {
  for (const id of Object.keys(CARD_SKINS)) {
    assert.equal(skinColors(id, false), null)
    const c = skinColors(id, true)
    assert.equal(c.length, 4)
    for (const v of c) assert.match(v, /^#[0-9A-F]{6}$/i)
  }
  assert.equal(skinColors('unknown', true), null)
  assert.equal(skinColors('', true), null)
})
test('gallery keeps the classic look free and shows free users an inline note instead of jumping to Pro', () => {
  const ui = fs.readFileSync('src/components/CardsGallery.jsx', 'utf8')
  assert.ok(ui.includes("setSkin('')") && !ui.includes("rfq_open_pro") && ui.includes('setSkinNote(') && !ui.includes("' (برو)'") && ui.includes('{skin,isPro}'))
  const img = fs.readFileSync('src/utils/studioCardImage.js', 'utf8')
  assert.ok(img.includes('skinColors(skin,isPro)||kindColors[kind]'))
})

test('the dark look and the dark palette are free for everyone', () => {
  assert.deepEqual(skinColors('dark', false), CARD_FREE_SKINS.dark.colors, 'dark mode must not need a subscription')
  assert.equal(skinColors('dark', true).length, 4)
  assert.equal(CARD_PALETTES.night.dark, true, 'the night palette is marked as a dark surface')
  assert.equal(CARD_PALETTES.night.background, '#0F172A')
})
test('the gallery opens on the dark look when the app is in dark mode', () => {
  const ui = fs.readFileSync('src/components/CardsGallery.jsx', 'utf8')
  assert.ok(ui.includes("contains('dark')") && ui.includes("'dark':''"), 'the first skin follows the app theme')
  assert.ok(ui.includes('CARD_FREE_SKINS'), 'the free dark look is offered next to the classic one')
})
test('the free dark card keeps its text readable on its own surface', () => {
  const [start, end, ink] = CARD_FREE_SKINS.dark.colors
  for (const surface of [start, end]) assert.ok(contrast(parseHex(ink), parseHex(surface)) >= 7, `${ink} on ${surface}`)
  assert.ok(contrast(parseHex(CARD_PALETTES.night.accent), parseHex(CARD_PALETTES.night.background)) >= 7)
})
