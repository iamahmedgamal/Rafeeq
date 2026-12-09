// Ahmed, 9 Dec, item 12: «مفيش مصدر جوه الكارت».
// The card screen printed a small «المصدر» link under the card image, so the card carried a source of its own
// while every other source in the app lives on «مصادر المعلومات». The link is gone; the card shows the card.
// The template's own source line stays inside the generated image, where it is part of the card's text and not a
// row of the app, so nothing was removed from the card itself.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const gallery = fs.readFileSync(new URL('../src/components/CardsGallery.jsx', import.meta.url), 'utf8')
const ui = fs.readFileSync(new URL('../src/utils/uiText.js', import.meta.url), 'utf8')

test('the card screen has no source link of its own', () => {
  assert.ok(!gallery.includes("tx('cards-source')"), 'the «المصدر» label is not used on the card')
  assert.ok(!/href=\{template\.source\}/.test(gallery), 'and the card no longer links to the template source')
  assert.ok(!ui.includes("'cards-source'"), 'the label that only that link read is gone from the text map too')
})

test('the card is still the image, with its own heading kept for screen readers', () => {
  assert.match(gallery, /<h2 dir="auto" className="sr-only">\{template\.title\}<\/h2>/, 'the accessible title stays')
  assert.match(gallery, /<img src=\{image\} alt=\{template\.body\}/, 'the image is still what the card shows')
})
