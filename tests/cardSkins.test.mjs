import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { CARD_SKINS, skinColors } from '../src/utils/cardsStudio.js'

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
