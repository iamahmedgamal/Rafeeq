import test from 'node:test'
import assert from 'node:assert/strict'
import { overlayServices, overlayVariants, resolveServiceField, researchServiceRecord, hasServiceValue } from '../src/utils/serviceTemplate.js'
import { remoteServiceFields } from '../src/utils/serviceCatalog.js'
import { SERVICE_RESEARCH as R } from '../src/data/serviceResearch.js'
import { BUILTIN } from '../src/data/services.js'
import { VARIANTS } from '../src/data/variants.js'

// The dashboard owns the catalogue. The bundled research file used to be spread over the merged row, so a field
// edited in the dashboard lost to it on every launch. These are the cases that must hold now.

test('a value the dashboard set wins over the researched row', () => {
  assert.deepEqual(resolveServiceField('docs', { docs: ['من الداشبورد'] }, { docs: ['من الملف'] }, ['docs']), ['من الداشبورد'])
  assert.deepEqual(resolveServiceField('docs', { docs: ['من الداشبورد'] }, { docs: ['من الملف'] }, new Set(['docs'])), ['من الداشبورد'])
})

test('an empty dashboard value falls back to the sourced researched row, not to a guess', () => {
  assert.deepEqual(resolveServiceField('docs', { docs: [] }, { docs: ['من الملف'] }, ['docs']), ['من الملف'])
  assert.equal(resolveServiceField('where', { where: '   ' }, { where: 'مكتب الجوازات' }, ['where']), 'مكتب الجوازات')
  assert.equal(hasServiceValue([]), false)
  assert.equal(hasServiceValue('  '), false)
  assert.equal(hasServiceValue(['x']), true)
})

test('a field the dashboard never carried still comes from research, and one nothing sources stays absent', () => {
  assert.equal(resolveServiceField('where', { where: 'من الملف' }, { where: 'من الملف' }, ['docs']), 'من الملف')
  assert.equal(resolveServiceField('where', {}, {}, ['docs']), undefined)
})

test('the dashboard field map is per service, ignores the id, and tolerates a missing source', () => {
  const map = remoteServiceFields([{ id: 'a', docs: ['x'], where: 'مكتب' }, { id: 'b' }])
  assert.deepEqual(map.a.sort(), ['docs', 'where'])
  assert.deepEqual(map.b, [])
  assert.deepEqual(remoteServiceFields(null), {})
})

test('real catalogue: a dashboard docs and steps edit reaches the screen and research keeps the fields it alone carries', () => {
  const id = 'travel-movements-cert'
  const research = R[id]
  assert.equal(research.length, 1, 'single-type researched service')
  const merged = { ...BUILTIN.find(s => s.id === id), docs: ['ورقة من الداشبورد'], steps: ['خطوة من الداشبورد'] }
  assert.notDeepEqual(merged.docs, research[0].docs)
  const out = overlayServices([merged], {}, R, { [id]: ['docs', 'steps'] })
  assert.deepEqual(out[0].docs, ['ورقة من الداشبورد'])
  assert.deepEqual(out[0].steps, ['خطوة من الداشبورد'])
  assert.equal(out[0].where, research[0].where)
  assert.equal(out[0].channel, research[0].channel)
})

test('real catalogue: an untouched service still takes the researched row exactly as before', () => {
  const id = 'travel-movements-cert'
  const merged = { ...BUILTIN.find(s => s.id === id) }
  const out = overlayServices([merged], {}, R)
  for (const key of ['where', 'channel', 'sourceNote']) assert.equal(out[0][key], R[id][0][key], key)
  assert.deepEqual(out[0].docs, R[id][0].docs)
  const cleared = overlayServices([{ ...merged, docs: [] }], {}, R, { [id]: ['docs'] })
  assert.deepEqual(cleared[0].docs, R[id][0].docs, 'a cleared field shows the sourced row again')
})

test('a dashboard-edited variant keeps its own values and still takes the researched options', () => {
  const V = { 'criminal-record': [{ name: 'للعمل داخل مصر: التقديم في وحدة إصدار', docs: ['x'], options: [{ label: 'داشبورد', feeEgp: 1 }], dashboardFields: ['options'] }] }
  const kept = overlayVariants(V, R)
  assert.deepEqual(kept['criminal-record'][0].options, [{ label: 'داشبورد', feeEgp: 1 }])
  assert.ok(kept['criminal-record'][0].sourceNote, 'the sourced note still lands')
  const plain = overlayVariants({ 'criminal-record': [{ name: 'للعمل داخل مصر: التقديم في وحدة إصدار', docs: ['x'], options: [{ label: 'داشبورد', feeEgp: 1 }] }] }, R)
  assert.notDeepEqual(plain['criminal-record'][0].options, [{ label: 'داشبورد', feeEgp: 1 }], 'a bundled variant is still overlayed')
})

test('researchServiceRecord moves a sourced row into the catalogue and refuses one with no cited source', () => {
  const rec = researchServiceRecord(R['travel-movements-cert'])
  assert.ok(rec && rec.sources.length, 'sourced row moves')
  assert.ok(rec.sources.every(s => /^https:\/\//.test(s.url)))
  assert.deepEqual(rec.docs, R['travel-movements-cert'][0].docs)
  assert.deepEqual(rec.options, R['travel-movements-cert'][0].options, 'figures are copied, never invented')
  assert.equal(researchServiceRecord(R.passport), null, 'a service with several researched types is not collapsed into one record')
  assert.equal(researchServiceRecord([{ type: 'x', docs: ['a'], sources: [] }]), null)
  assert.equal(researchServiceRecord([{ type: 'x', docs: ['a'], sources: [{ label: 's', url: 'http://plain' }] }]), null)
  assert.equal(researchServiceRecord(null), null)
})

test('every researched service either moves with an https source or stays in the file', () => {
  const moved = []
  const stayed = []
  for (const [id, types] of Object.entries(R)) (researchServiceRecord(types) ? moved : stayed).push(id)
  assert.equal(moved.length + stayed.length, Object.keys(R).length)
  assert.ok(moved.length > 0)
  for (const id of moved) assert.ok(BUILTIN.some(s => s.id === id), `${id} exists in the catalogue`)
})

// Moving the researched row into the catalogue must not change a single pixel: the seed writes exactly the fields
// the overlay was applying, and the dashboard-first rule then reads them back.
test('seeding a researched row leaves the rendered service byte for byte the same', () => {
  const targets = Object.keys(R).filter(id => researchServiceRecord(R[id]) && !(VARIANTS[id] || []).length)
  assert.equal(targets.length, 27)
  for (const id of targets) {
    const base = BUILTIN.find(s => s.id === id)
    const before = overlayServices([{ ...base }], {}, R)[0]
    const record = researchServiceRecord(R[id])
    const after = overlayServices([{ ...base, ...record }], {}, R, { [id]: Object.keys(record) })[0]
    assert.deepEqual(after, before, id)
  }
})
