// 10 ديسمبر 2026: على 390px شاشتين «أسعار الكهرباء للمنازل» و«أسعار المياه للمنازل» كانوا بيتكسروا.
// السطر اللي كان بيكسرهم: الشيب بيحط السعر في span عليه whitespace-nowrap وshrink-0، فالسعر الطويل
// (مثال: «68 قرشًا للك.و.س (50 ك.و.س = 34 جنيهًا قبل الرسوم)») بيفرض عرض أدنى أكبر من الشريحة،
// والـlabel بيتزنق في عمود بعرض حرف والكونتينر يبقى فيه محتوى مقصوص (scrollWidth 647 مقابل clientWidth 343).
// الحل: الشيب يلفّ جزئينه (flex-wrap + max-w-full) والسعر يلفّ كلامه (min-w-0 break-words).
// الاختبار ده بيحرس الشكل اللي بيمنع الرجوع للعيب، على التلات عائلات شيب في شاشة الخدمة.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const CHIPS = ['service-options', 'service-tariff-chips', 'service-options-labels']

const chipMarkup = id => {
  const at = app.indexOf('data-testid="' + id + '"')
  assert.ok(at > 0, id + ' should be on the service screen')
  const end = app.indexOf('</button>', at)
  assert.ok(end > at, id + ' should render a button')
  return app.slice(at, end)
}

test('a service chip can wrap its label and its price onto two lines', () => {
  for (const id of CHIPS) {
    const src = chipMarkup(id)
    assert.match(src, /flex-wrap/, id + ' lets the chip wrap')
    assert.match(src, /max-w-full/, id + ' never grows past the column')
  }
})

test('a price inside a chip wraps its words instead of forcing a nowrap min-width', () => {
  for (const id of CHIPS) {
    const src = chipMarkup(id)
    assert.ok(!/whitespace-nowrap/.test(src), id + ' has no nowrap text inside the chip')
    assert.ok(!/shrink-0 whitespace-nowrap/.test(src), id + ' has no non-shrinking price')
    assert.match(src, /min-w-0 break-words/, id + ' keeps the wrapping span')
  }
})

test('the label is the part that wraps, so the price never takes the whole line', () => {
  for (const id of CHIPS) {
    const src = chipMarkup(id)
    assert.match(src, /min-w-0 break-words font-extrabold/, id + ' label wraps')
  }
})
