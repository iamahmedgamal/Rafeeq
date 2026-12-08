import test from 'node:test'
import assert from 'node:assert/strict'
import { validateBrandDraftRows, draftRowsJson, emptyBrandDraftRow, missingFields, parseDisplayDay, formatDisplayDay } from '../src/admin/brandDraftRows.js'
import { parseBrandRows } from '../src/utils/brandOverlay.js'

const good = { brand: 'أكرم', company: 'أكرم للتجارة', tier: 'israeli-registered-subsidiary', source: 'https://example.org/report', checkedAt: '01/12/2026', note: '' }

test('a complete row passes both the field checks and the publisher', () => {
  assert.deepEqual(validateBrandDraftRows([good]), [])
  const parsed = parseBrandRows(draftRowsJson([good]))
  assert.equal(parsed.errors.length, 0)
  assert.equal(parsed.rows.length, 1)
})

test('a blank row is ignored, not reported', () => {
  assert.deepEqual(validateBrandDraftRows([emptyBrandDraftRow()]), [])
  assert.equal(draftRowsJson([emptyBrandDraftRow()]), '[]')
})

test('each missing field names its row and its field', () => {
  const errors = validateBrandDraftRows([good, { ...good, brand: 'تانية', source: '', checkedAt: '31/02/2026' }])
  assert.ok(errors.some(e => e.startsWith('الصف 2 · المصدر:')), errors.join(' | '))
  assert.ok(errors.some(e => e.startsWith('الصف 2 · تاريخ المراجعة:')), errors.join(' | '))
})

test('a clear verdict without a note is refused', () => {
  const errors = validateBrandDraftRows([{ ...good, tier: 'not-boycotted-verified' }])
  assert.ok(errors.some(e => e.includes('ملاحظة')), errors.join(' | '))
})

test('a duplicate brand in the same batch is refused', () => {
  const errors = validateBrandDraftRows([good, { ...good }])
  assert.ok(errors.some(e => e.includes('مكررة')), errors.join(' | '))
})

test('the date reads day first, and the row keeps the machine order', () => {
  assert.equal(parseDisplayDay('05/12/2026'), '2026-12-05')
  assert.equal(parseDisplayDay('31/02/2026'), '')
  assert.equal(parseDisplayDay('2026-12-05'), '')
  assert.equal(formatDisplayDay('2026-12-05'), '05/12/2026')
  const rows = JSON.parse(draftRowsJson([{ ...good, checkedAt: '05/12/2026' }]))
  assert.equal(rows[0].checkedAt, '2026-12-05')
})

test('the disabled publish button says what is missing, in field order', () => {
  assert.deepEqual(missingFields([emptyBrandDraftRow()]), ['العلامة', 'الشركة', 'الحكم', 'المصدر', 'تاريخ المراجعة'])
  assert.deepEqual(missingFields([{ ...good, tier: '', source: '' }]), ['الحكم', 'المصدر'])
  assert.deepEqual(missingFields([good]), [])
})
