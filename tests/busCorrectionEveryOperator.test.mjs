import test from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES } from '../src/data/transit.js'
import { mergeBusCatalogReport, correctionVerdict, CORRECTION_REASONS } from '../src/utils/busCatalog.js'

// One correction per bundled row, exactly as the dashboard would send them: type 'bus' (the reader's only accepted
// type), the row's own number as the target, an https source and a valid document date. What lands and what does not
// is measured, not assumed.
const correction = (row) => ({
  type: 'bus',
  no: row.no,
  targetNo: row.no,
  route: 'مسار للاختبار – وجهة للاختبار',
  source: 'https://www.cairo.gov.eg/media/lezbftso/bus.pdf',
  sourceDocumentDate: '2026-12-01',
  verifiedAt: '2026-12-15',
})

test('a correction lands on a row of every operator in the data, and the refusals carry a reason', () => {
  const { rejected } = mergeBusCatalogReport(PUBLIC_BUSES, PUBLIC_BUSES.map(correction))
  const refused = new Map()
  for (const item of rejected) refused.set(item.reason, (refused.get(item.reason) || 0) + 1)
  const types = [...new Set(PUBLIC_BUSES.map((row) => row.type))]
  const refusedIds = new Set(rejected.map((item) => item.id))
  const landedTypes = new Set(PUBLIC_BUSES.filter((row) => !refusedIds.has(row.id)).map((row) => row.type))
  for (const type of types) {
    const showable = PUBLIC_BUSES.filter((row) => row.type === type && row.hidden !== true)
    if (!showable.length) continue
    assert.ok(landedTypes.has(type), `no correction landed on a ${type} row`)
  }
  for (const item of rejected) {
    assert.ok(item.reason, `${item.no} was refused without a reason`)
    assert.ok(String(item.message || '').length > 10, `${item.no} carries no message`)
    assert.ok(CORRECTION_REASONS[item.reason], `${item.reason} is not a named reason`)
  }
  console.log(`corrections=${PUBLIC_BUSES.length} refused=${rejected.length} ${JSON.stringify([...refused.entries()])} types=${types.length}`)
})

test('a hidden row is refused out loud instead of swallowing the edit', () => {
  const hidden = PUBLIC_BUSES.find((row) => row.hidden === true)
  const verdict = correctionVerdict(hidden, correction(hidden), { targets: new Map([[hidden.no, 1]]) })
  assert.equal(verdict.ok, false)
  assert.equal(verdict.reason, 'row-hidden')
})

test('a row with no number cannot be bound by a number', () => {
  const verdict = correctionVerdict({ no: '' }, correction({ no: '' }), {})
  assert.equal(verdict.reason, 'no-number')
})

test('the dashboard can say, per cloud row, whether the app will take it and why not', async () => {
  const { correctionArrival } = await import('../src/utils/busCatalog.js')
  const showable = PUBLIC_BUSES.find((row) => row.hidden !== true && row.type === 'ميني باص')
  const ok = correctionArrival(PUBLIC_BUSES, { ...correction(showable) }, [{ ...correction(showable) }])
  assert.equal(ok.ok, true)
  assert.match(ok.message, /هيوصل للتطبيق/)
  const hiddenRow = PUBLIC_BUSES.find((row) => row.hidden === true)
  const refused = correctionArrival(PUBLIC_BUSES, { ...correction(hiddenRow) }, [{ ...correction(hiddenRow) }])
  assert.equal(refused.ok, false)
  assert.match(refused.message, /مخفي/)
  const ambiguous = PUBLIC_BUSES.find((row) => row.no === 'خط الهرم (الجيزة) 979')
  const clash = correctionArrival(PUBLIC_BUSES, { ...correction(ambiguous) }, [{ ...correction(ambiguous) }])
  assert.equal(clash.ok, false)
  assert.match(clash.message, /متكرر/)
})

test('the dashboard prints the arrival line for a cloud bus row', async () => {
  const { readFileSync } = await import('node:fs')
  const admin = readFileSync(new URL('../src/admin/AdminTransitRecords.jsx', import.meta.url), 'utf8')
  assert.match(admin, /data-testid="bus-arrival"/, 'the transit records screen lost the arrival line')
  assert.match(admin, /correctionArrival\(PUBLIC_BUSES/, 'the arrival line is not computed from the bundled rows')
  assert.ok((admin.match(/arrivalLine\(r\)/g) || []).length >= 2, 'the arrival line is missing from one of the two views')
})

test('the ends of a corrected row come from its own separators, not from a dash the row does not use', async () => {
  const { correctionVerdict } = await import('../src/utils/busCatalog.js')
  const row = PUBLIC_BUSES.find((r) => r.id === 'cairo_collective_129')
  assert.equal(row.from, 'عرب الطوايلة')
  const route = 'عرب الطويلة - شارع التروللي - ميدان المطرية - العتبة (الجراج)'
  const verdict = correctionVerdict(row, { type: 'bus', no: row.no, targetNo: row.no, route, source: row.source, sourceDocumentDate: row.sourceDocumentDate }, { targets: new Map([[row.no, 1]]) })
  assert.equal(verdict.ok, true)
  assert.equal(verdict.row.from, 'عرب الطويلة', 'the first stop is the start of the route')
  assert.equal(verdict.row.to, 'العتبة (الجراج)', 'the last stop is the end of the route')
})
