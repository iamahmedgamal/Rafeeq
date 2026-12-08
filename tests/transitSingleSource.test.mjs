import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../src/components/${p}`, import.meta.url), 'utf8')

test('the transport screen keeps one source line, not one per tab', () => {
  const t = read('Transit.jsx')
  assert.equal((t.match(/المصدر والتفاصيل/g) || []).length, 0, 'no per-tab «المصدر والتفاصيل» block is left')
  assert.equal(t.includes('transit-data-date'), false, 'no per-tab data-date line is left')
  assert.match(t, /data-testid="transit-source-line"/, 'the single source line at the end of the screen stays')
  assert.equal((t.match(/مصادر البيانات:/g) || []).length, 1, 'exactly one source line renders on the screen')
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
