import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 9 Dec: on «بطاقة اليوم» the open-card button sat at the far left while every line under it started at the
// right, and a lone pill («بطاقة النهارده») floated between the description and the chips - neither a title nor a
// button. One axis, and the pill is a real heading. Measured at 360: button, heading and chips all end at 344.
test('the cards screen runs on one axis and its today label is a heading', () => {
  const home = readFileSync('src/components/DailyCardHome.jsx', 'utf8')
  const wrap = home.split('\n').find(l => l.includes('const wrap = titleHidden')) || ''
  assert.match(wrap, /justify-start/, 'the open-card row is not on the screen axis')
  const gallery = readFileSync('src/components/CardsGallery.jsx', 'utf8')
  const line = gallery.split('\n').find(l => l.includes("tx('cards-today')")) || ''
  assert.ok(line, 'the today label disappeared')
  assert.match(line, /<h2/, 'the today label is not a heading')
  assert.ok(!/rounded-full/.test(line), 'the today label is still a pill')
})
