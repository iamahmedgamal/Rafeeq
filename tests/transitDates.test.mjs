import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../src/components/${p}`, import.meta.url), 'utf8')

test('the trains list is not filtered by a date field', () => {
  const s = read('EnrDatedSamples.jsx')
  assert.equal(s.includes('تاريخ الرحلة في العينة'), false, 'the date field label is gone')
  assert.equal(s.includes('تاريخ عينة القطار'), false, 'no date select is left on the block')
  assert.equal(/const \[date,setDate\]/.test(s), false, 'no date state drives the list')
  assert.match(s, /dates\.flatMap\(/, 'both recorded days read as one list')
  assert.match(s, /row\.dep\.slice\(0,10\)/, 'each row still shows its own departure day')
})

test('«عينة» jargon is gone from the trains tab', () => {
  const t = read('Transit.jsx')
  const s = read('EnrDatedSamples.jsx')
  assert.equal(t.includes('عينة أسعار من موقع الحجز'), false)
  assert.equal(t.includes('عينة مواعيد وأسعار ليوم'), false)
  assert.equal(s.includes('العينة'), false, 'no «العينة» wording is left in the sample block')
  assert.equal(t.includes('العينة'), false, 'no «العينة» wording is left on the trains tab')
})
