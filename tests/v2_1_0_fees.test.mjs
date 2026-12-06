// Fee parsing: "100-150" must never be read as 100150 (the bug reported on the criminal-record page).
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { parseFeeRange, formatFeeRange, addRanges } from '../src/utils/fees.js'
import { BUILTIN } from '../src/data/services.js'

test('ranges, Arabic digits, separators, free and open-ended values parse correctly', () => {
  assert.deepEqual(parseFeeRange('100-150'), { min: 100, max: 150 })
  assert.deepEqual(parseFeeRange('45 إلى 50'), { min: 45, max: 50 })
  assert.deepEqual(parseFeeRange('٧٠-٧٥'), { min: 70, max: 75 })
  assert.deepEqual(parseFeeRange('1,200'), { min: 1200, max: 1200 })
  assert.deepEqual(parseFeeRange('مجاناً'), { min: 0, max: 0 })
  assert.deepEqual(parseFeeRange('50 جنيه + 10 طوابع'), { min: 60, max: 60 })
  assert.deepEqual(parseFeeRange('31-100+'), { min: 31, max: 100, openEnded: true })
  assert.equal(parseFeeRange('حسب المقايسة'), null)
})

test('totals are shown as ranges, never concatenated', () => {
  const total = addRanges(parseFeeRange('100-150'), parseFeeRange('50'))
  assert.equal(formatFeeRange(total), '150–200 ج')
  assert.equal(formatFeeRange(null), 'متغيرة')
  assert.equal(formatFeeRange(parseFeeRange('31-100+')), '31–100+ ج')
})

test('every catalog fee is either a sane amount or explicitly variable', () => {
  for (const s of BUILTIN) for (const f of s.fees || []) {
    const r = parseFeeRange(f.price)
    if (!r) continue
    assert.ok(r.min <= r.max, `${s.id}: ${f.price}`)
    // A refundable deposit (جدية مستردة) is not a service fee and can be far larger than one. It still
    // gets a ceiling, and it only qualifies by saying «مسترد» in its label, so an unlabelled large
    // figure fails here exactly as before.
    const refundable = /مسترد/.test(String(f.label || ''))
    assert.ok(r.max < (refundable ? 5000000 : 50000), `${s.id}: suspicious fee ${f.price}`)
  }
})

test('the services screen uses the range parser (no digit-stripping total)', () => {
  const app = fs.readFileSync('src/App.jsx', 'utf8')
  assert.ok(app.includes('feeEstimate(pf,depFees)'))
  assert.ok(!app.includes("Number(String(pf?.price||'').replace(/[^\\d.]/g,''))"))
})
