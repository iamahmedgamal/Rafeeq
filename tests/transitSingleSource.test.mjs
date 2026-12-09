import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../src/components/${p}`, import.meta.url), 'utf8')

test('the transport screen prints no source line: the sources page is the only place a citation lives', () => {
  const t = read('Transit.jsx')
  assert.equal(t.includes('transit-source-line'), false, 'no source line is printed on the screen')
  assert.equal(t.includes('transit-source-date'), false, 'no source date is printed on the screen')
  assert.equal((t.match(/مصادر البيانات:/g) || []).length, 0, 'not one «مصادر البيانات» line is left')
  assert.equal((t.match(/المصدر والتفاصيل/g) || []).length, 0, 'no per-tab «المصدر والتفاصيل» block is left')
  assert.match(t, /onOpenSources/, 'the screen carries the one «المصادر» control that opens the sources page')
})

test('the trains tab is not one collapsed block with an internal heading', () => {
  const t = read('Transit.jsx')
  assert.equal(t.includes('الدليل السابق ومحطاته'), false, 'the internal guide heading is gone')
  assert.equal(/<details className="space-y-3 rounded-3xl border border-line p-3/.test(t), false, 'the whole tab is not wrapped in one collapsed details')
})

test('sample block headings are plain, not internal jargon', () => {
  const s = read('EnrDatedSamples.jsx')
  assert.equal(s.includes('عينة أسعار قطارات'), false, 'the sample title no longer reads «عينة أسعار قطارات»')
  assert.equal(s.includes('المقروءة لنفس الاتجاه'), false, 'the stops summary no longer reads «المقروءة لنفس الاتجاه والتاريخ»')
  assert.match(s, /أسعار قطارات من موقع الحجز \{sampleLabel\(dates\)\}/)
})
