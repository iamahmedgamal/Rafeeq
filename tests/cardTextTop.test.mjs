import test from 'node:test'
import assert from 'node:assert/strict'
import { CARD_TEXT_TOP, CARD_FOOTER_RESERVE, MAX_TYPE_FILL, cardTextBox, cardTextTop, cardTypeFill } from '../src/utils/cardLayout.js'
import { CARD_FORMATS } from '../src/utils/cardsStudio.js'

// العيب اللي بنصلحه: النص كان بيتوزّع بالنص في مساحة أكبر من الكارت، فالفراغ فوق ما كانش قد اللي تحت.
// المطلوب: النص يتوسّط بين الحد العلوي وسطر المصدر، والخط يكبر لحد ما ياخد نسبة من المساحة (fit-to-fill بسقف).
const formats = ['square', 'portrait', 'story']
const SOURCE_LINE = 134 // سطر المصدر بيترسم على h-134

test('الفراغ فوق وتحت النص متساوي، ومش أكتر من خُمس الكارت على التلات مقاسات', () => {
  for (const format of formats) {
    const h = CARD_FORMATS[format][1]
    const { available, target } = cardTextBox(h)
    const natural = Math.round(target * 0.62)
    const fill = cardTypeFill({ natural, target })
    const height = Math.min(target, Math.round(natural * fill))
    assert.equal(height, target, `${format}: الخط ما وصلش للمقاس المطلوب`)
    const top = cardTextTop({ available, height })
    const regionBottom = h - CARD_FOOTER_RESERVE
    const above = top - CARD_TEXT_TOP, below = regionBottom - (top + height)
    assert.ok(Math.abs(above - below) <= 2, `${format}: الفراغ فوق (${above}) مش قد اللي تحت (${below})`)
    const topPct = 100 * top / h
    const bottomPct = 100 * ((h - SOURCE_LINE) - (top + height)) / h
    assert.ok(topPct <= 20, `${format}: فوق النص ${topPct.toFixed(1)}% فاضي`)
    assert.ok(bottomPct <= 20, `${format}: تحت النص ${bottomPct.toFixed(1)}% فاضي`)
  }
})

test('مقياس الخط بيتحسب من النص نفسه، وبيسقف عند حد', () => {
  const target = 800
  assert.equal(cardTypeFill({ natural: 400, target }), 2, 'نص نص المساحة بيتكبّر مرتين')
  assert.equal(cardTypeFill({ natural: 800, target }), 1, 'نص مالّي المساحة ما بيتكبّرش')
  assert.equal(cardTypeFill({ natural: 1600, target }), 1, 'نص أكبر من المساحة ما بيصغّرش هنا (block هيصغّره)')
  assert.equal(cardTypeFill({ natural: 10, target: 4000 }), MAX_TYPE_FILL, 'سقف التكبير')
  assert.equal(cardTypeFill({ natural: 400, target, devotional: true }), 1, 'بطاقة الآيات ما بتتكبرش')
})

test('النص ما بينزلش على سطر المصدر ولا على الفوتر', () => {
  for (const format of formats) {
    const h = CARD_FORMATS[format][1]
    const { available, target } = cardTextBox(h)
    const top = cardTextTop({ available, height: target })
    assert.ok(top + target <= h - SOURCE_LINE, `${format}: النص بيلمس سطر المصدر`)
    assert.ok(top >= CARD_TEXT_TOP, `${format}: النص طلع فوق الحد`)
  }
})
