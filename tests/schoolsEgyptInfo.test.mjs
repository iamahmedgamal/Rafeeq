import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { feeView, formatFee, schoolGovernorate, yearStart } from '../src/utils/schoolFees.js'
import { EGYPTSCHOOLS_INFO_RAW as ROWS } from '../src/data/schoolsEgyptSchoolsInfo.js'

test('data file: 821 rows, unique ids, source and date on every row', () => {
    // Floor, not an exact count: this list grows when we add real data, and an exact number
  // makes the suite red for the best possible reason. (Count sweep, 2026-12-06.)
  assert.ok(ROWS.length >= 821, 'school rows: ' + ROWS.length)
  assert.equal(new Set(ROWS.map(r => r.id)).size, ROWS.length)
  for (const r of ROWS) {
    assert.ok(r.name && r.source === 'egyptschools.info', r.id)
    assert.match(r.sourceUpdatedAt, /^\d{4}-\d{2}-\d{2}$/, r.id)
    assert.match(r.url, /^https:\/\/egyptschools\.info\//, r.id)
  }
})

test('every row with a fee amount carries a numeric from and a page date', () => {
  for (const r of ROWS.filter(r => r.feeInfo)) {
    const v = feeView(r)
    assert.ok(v.confirmWithSchool)
    if (v.amount) assert.equal(typeof r.feeInfo.from, 'number')
    if (v.unsure) assert.ok(v.date || !r.feeInfo.pageLastUpdated)
  }
})

test('feeView: unsure, stale, year and formatting', () => {
  const base = { source: 'egyptschools.info', url: 'https://egyptschools.info/x/', sourceUpdatedAt: '2026-09-09' }
  const ok = feeView({ ...base, feeInfo: { from: 37000, schoolYear: '2026/2027', pageLastUpdated: '2026-09-09' } })
  assert.equal(ok.amountText, '37,000 ج.م'); assert.equal(ok.unsure, false); assert.equal(ok.stale, false); assert.equal(ok.date, '2026-09-09')
  const old = feeView({ ...base, feeInfo: { from: 9000, schoolYear: '2020/2021' } })
  assert.equal(old.stale, true); assert.equal(old.date, '2026-09-09')
  const flagged = feeView({ ...base, unconfirmed: ['fees'], feeInfo: { from: 5000, schoolYear: null } })
  assert.equal(flagged.unsure, true); assert.equal(flagged.year, null)
  const none = feeView({ ...base, feeInfo: { from: null } })
  assert.equal(none.unsure, true); assert.equal(none.amountText, '')
  assert.equal(feeView({ fees: 'x' }), null)
  assert.equal(formatFee(1234567), '1,234,567 ج.م'); assert.equal(yearStart('2025/2026'), 2025); assert.equal(yearStart(null), null)
})

test('governorate helper ignores غير مؤكد', () => {
  assert.equal(schoolGovernorate({ area: 'القاهرة · مدينة نصر' }), 'القاهرة')
  assert.equal(schoolGovernorate({ area: 'غير مؤكد' }), '')
})

test('schools.js wiring: lazy chunk, not a static import', () => {
  const src = readFileSync(new URL('../src/data/schools.js', import.meta.url), 'utf8')
  assert.match(src, /import\('\.\/schoolsEgyptSchoolsInfo\.js'\)/)
  assert.doesNotMatch(src, /^import .*schoolsEgyptSchoolsInfo/m)
  assert.match(src, /export const SCHOOLS_BASE = SCHOOLS/)
})
