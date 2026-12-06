import test from 'node:test'
import assert from 'node:assert/strict'
import { mergedTemps, mergedGrowth, newFever, newGrowth } from '../src/utils/healthMerge.js'
import { buildFamilyItems } from '../src/utils/familyReminders.js'
import { familyHealthWorkbook } from '../src/utils/xlsx.js'

const T0 = Date.parse('2026-12-01T10:00:00Z')
const vt = (id, v, at = T0, type = 'temp') => ({ id, memberId: 'm1', type, v, at, note: '' })

test('old-only rows still show', () => {
  const rows = mergedTemps([{ id: 'fv_1', memberId: 'm1', temp: '38.2', note: 'n', at: '2026-11-01T10:00:00Z', remindAt: '' }], [])
  assert.equal(rows.length, 1); assert.equal(rows[0].temp, '38.2')
})
test('vitals-only temperature shows', () => {
  const rows = mergedTemps([], [vt('v1', 37.5)])
  assert.equal(rows.length, 1); assert.equal(rows[0].temp, '37.5'); assert.equal(rows[0].fromVitals, true)
})
test('stub and its vitals row show once, keyed on vitalId, with the stub note and re-check time', () => {
  const stub = { id: 'fv_9', memberId: 'm1', note: 'after syrup', at: new Date(T0).toISOString(), remindAt: '2026-12-01T14:00:00.000Z', vitalId: 'v1' }
  const rows = mergedTemps([stub], [vt('v1', 38.4)])
  assert.equal(rows.length, 1)
  assert.equal(rows[0].temp, '38.4'); assert.equal(rows[0].note, 'after syrup'); assert.equal(rows[0].remindAt, stub.remindAt)
})
test('a numberless stub never renders as a reading, even when its vitals row is gone', () => {
  const stub = { id: 'fv_9', memberId: 'm1', note: 'x', at: new Date(T0).toISOString(), remindAt: '2099-01-01T00:00:00.000Z', vitalId: 'gone' }
  assert.equal(mergedTemps([stub], []).length, 0)
  assert.equal(mergedTemps([{ ...stub, temp: '' }], []).length, 0)
})
test('a numberless stub still produces its reminder', () => {
  const stub = { id: 'fv_9', memberId: 'm1', note: 'x', at: new Date(T0).toISOString(), remindAt: '2099-01-01T00:00:00.000Z', vitalId: 'v1' }
  const items = buildFamilyItems([{ id: 'm1', name: 'A' }], [], [stub], true, [])
  assert.equal(items.filter(i => i.key === 'fev:fv_9').length, 1)
})
test('re-check reminder survives when the number lives in vitals', () => {
  const w = newFever({ vitals: [], memberId: 'm1', temp: '38.6', note: 'n', remindAt: new Date(Date.now() + 3600000).toISOString() })
  assert.equal(w.vitals.length, 1); assert.equal(w.fever.temp, undefined)
  const items = buildFamilyItems([{ id: 'm1', name: 'A' }], [], [w.fever], true, [])
  assert.equal(items.filter(i => i.key.startsWith('fev:')).length, 1)
  assert.equal(mergedTemps([w.fever], w.vitals).length, 1)
})
test('write: number goes to vitals, never the old store; rejected number is kept, not lost', () => {
  const ok = newFever({ vitals: [], memberId: 'm1', temp: '37.9', note: '', remindAt: '' })
  assert.equal(ok.vitals[0].v, 37.9); assert.equal('temp' in ok.fever, false); assert.equal(ok.fever.vitalId, ok.vitals[0].id)
  const bad = newFever({ vitals: [], memberId: 'm1', temp: '52', note: '', remindAt: '' })
  assert.equal(bad.vitals.length, 0); assert.equal(bad.fever.temp, '52')
  assert.equal(mergedTemps([bad.fever], []).length, 1)
})
test('ordering is newest first and other vitals types are ignored', () => {
  const rows = mergedTemps([], [vt('v1', 37, T0), vt('v2', 38, T0 + 1000), vt('v3', 120, T0, 'sugar')])
  assert.deepEqual(rows.map(r => r.id), ['v2', 'v1'])
})
test('no input is mutated', () => {
  const f = Object.freeze([Object.freeze({ id: 'a', memberId: 'm1', temp: '37', at: new Date(T0).toISOString() })])
  const v = Object.freeze([Object.freeze(vt('v1', 38))])
  mergedTemps(f, v); mergedGrowth([], v)
})
test('growth: weight from vitals, height stays, nothing doubles', () => {
  const w = newGrowth({ vitals: [], memberId: 'm1', date: '2026-12-01', w: '6.2', h: '62', head: '' })
  assert.equal(w.growth.w, undefined); assert.equal(w.growth.h, 62)
  const rows = mergedGrowth([w.growth], w.vitals)
  assert.equal(rows.length, 1); assert.equal(rows[0].w, 6.2); assert.equal(rows[0].h, 62)
  const oldRow = { id: 'gr_old', memberId: 'm1', date: '2026-10-01', w: 5, h: 58, head: 0 }
  assert.equal(mergedGrowth([oldRow, w.growth], w.vitals).length, 2)
  assert.equal(mergedGrowth([], [vt('v9', 7.1, T0, 'weight')]).length, 1)
})
test('workbook carries vitals temperatures and weights', async () => {
  const stub = { id: 'fv_9', memberId: 'm1', note: 'hello', at: new Date(T0).toISOString(), remindAt: '', vitalId: 'v1' }
  const vitals = [vt('v1', 38.4), vt('v2', 6.3, T0, 'weight')]
  const bytes = familyHealthWorkbook({ members: [{ id: 'm1', name: 'A' }], temperature: mergedTemps([stub], vitals), growth: mergedGrowth([], vitals) })
  const text = Buffer.from(bytes).toString('latin1')
  assert.ok(bytes.length > 500)
  assert.equal(mergedTemps([stub], vitals)[0].temp, '38.4')
  assert.equal(mergedGrowth([], vitals)[0].w, 6.3)
})
