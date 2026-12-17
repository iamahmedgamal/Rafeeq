import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const home = fs.readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')

test('the home bill number says it is an estimate from the calculator, not a bill the person owes', () => {
  const line = home.slice(home.indexOf('فواتير الكهرباء والمياه والغاز'), home.indexOf('فواتير الكهرباء والمياه والغاز') + 160)
  assert.ok(line.includes('تقدير'), 'the number is labelled an estimate')
  assert.ok(line.includes('حاسبتك'), 'and it says where it comes from')
  assert.ok(line.includes('{LRI}{bill}{PDI} ج.م'), 'the number itself still comes from the saved calculation, isolated from the Arabic around it')
})

test('the number still comes from the saved calculator entry, not a new source', () => {
  assert.ok(/localStorage\.getItem\('rfq_bill_calc_last'\)/.test(home), 'the value is the saved bill calculation')
})
