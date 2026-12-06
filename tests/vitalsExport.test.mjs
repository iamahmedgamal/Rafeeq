import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { familyHealthWorkbook } from '../src/utils/xlsx.js'

const T = Date.parse('2026-12-01T10:00:00Z')
const readings = [
  { id: 'v1', memberId: 'm1', type: 'bp', sys: 128, dia: 82, pulse: 74, at: T, note: '' },
  { id: 'v2', memberId: 'm1', type: 'sugar', v: 96, ctx: 'fasting', at: T + 1000, note: 'صايم' },
  { id: 'v3', memberId: 'm1', type: 'spo2', v: 97, at: T + 2000, note: '' },
  { id: 'v4', memberId: 'm1', type: 'pulse', v: 68, at: T + 3000, note: '' },
  { id: 'v5', memberId: 'm1', type: 'weight', v: 6.4, at: T + 4000, note: '' },
  { id: 'v6', memberId: 'm1', type: 'temp', v: 38.2, at: T + 5000, note: '' }
]
const build = extra => familyHealthWorkbook({ members: [{ id: 'm1', name: 'A' }], readings, ...extra })
// The workbook stores its XML as UTF-8 inside a stored zip, so decode as utf8 to match Arabic sheet names.
const text = bytes => Buffer.from(bytes).toString('utf8')

test('the export has a القراءات sheet and it carries every vitals type', () => {
  const t = text(build())
  assert.ok(t.includes('القراءات'))
  for (const v of ['128/82', 'نبض 74', '96', '97', '68', '6.4', '38.2']) assert.ok(t.includes(v), v)
})
test('no grading, range or advice text is added to the readings sheet', () => {
  const t = text(build())
  for (const bad of ['مرتفع', 'منخفض', 'طبيعي', 'معدل', 'دكتور', 'الطوارئ']) assert.ok(!t.includes(bad), bad)
})
test('a reading with no member still prints, and a bad row does not throw', () => {
  const t = text(familyHealthWorkbook({ members: [], readings: [{ id: 'x', type: 'temp', v: 37 }, null, {}] }))
  assert.ok(t.includes('37'))
})
test('an empty readings list adds nothing but does not break the workbook', () => {
  assert.ok(build({ readings: [] }).length > 500)
  assert.ok(familyHealthWorkbook({}).length > 500)
})
test('Family.jsx passes the vitals store to the workbook', () => {
  const src = readFileSync(new URL('../src/components/Family.jsx', import.meta.url), 'utf8')
  assert.ok(src.includes('readings:vitals,labs}'))
})
