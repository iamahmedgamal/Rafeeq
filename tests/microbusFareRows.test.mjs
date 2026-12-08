// A dashboard fare may replace the bundled microbus hub fare for the id it names, and only when it carries a real
// number, the page it was read from and the day. A placeholder is not a price and is never treated as one.
import test from 'node:test'
import assert from 'node:assert/strict'
import { MICROBUS_HUBS } from '../src/data/transit.js'
import { hubHasPricedFare, mergeMicrobusHubs, microbusFarePasses, unfilledFareRows } from '../src/utils/microbusFareRows.js'

const TODAY = '2026-12-09'
const hubs = [
  { id: 'mb_ramses', hub: 'موقف رمسيس', city: 'القاهرة', fare: 'من أحمد حلمي: الشيخ رمضان 8' },
  { id: 'mb_sharqia_1', hub: 'موقف القاهرة', city: 'الشرقية', fare: 'حسب التعريفة' }
]
const cloud = (extra = {}) => ({ type: 'hub', id: 'mb_sharqia_1', fare: '10', currency: 'EGP', fareVerifiedAt: '2026-12-08', fareSourceUrl: 'https://www.cairo.gov.eg/tariff.pdf', ...extra })

test('a sourced, dated dashboard fare replaces that hub fare and carries its page and day', () => {
  const { hubs: out, accepted, rejected } = mergeMicrobusHubs(hubs, [cloud()], { today: TODAY })
  const row = out.find(h => h.id === 'mb_sharqia_1')
  assert.equal(row.fare, '10')
  assert.deepEqual(row.fareRead, { source: 'https://www.cairo.gov.eg/tariff.pdf', date: '2026-12-08' })
  assert.equal(row.hub, 'موقف القاهرة')
  assert.deepEqual(accepted, ['mb_sharqia_1'])
  assert.deepEqual(rejected, [])
  assert.equal(out.find(h => h.id === 'mb_ramses').fare, 'من أحمد حلمي: الشيخ رمضان 8', 'another hub keeps its own fare')
})

test('the placeholder is not a price, so a dashboard row that repeats it changes nothing', () => {
  const before = hubs[1].fare
  const { hubs: out, rejected } = mergeMicrobusHubs(hubs, [cloud({ fare: 'حسب التعريفة' })], { today: TODAY })
  assert.equal(out[1].fare, before)
  assert.deepEqual(rejected, ['mb_sharqia_1'])
  assert.equal(microbusFarePasses(cloud({ fare: 'حسب التعريفة' }), { today: TODAY }), false)
})

test('a fare without its page, its day, or with a future day is refused', () => {
  for (const bad of [{ fareSourceUrl: '' }, { fareVerifiedAt: '' }, { fareVerifiedAt: '2026-12-10' }, { fareSourceUrl: 'http://www.cairo.gov.eg/x' }, { fare: '' }]) {
    assert.equal(microbusFarePasses(cloud(bad), { today: TODAY }), false, JSON.stringify(bad))
    const { hubs: out, rejected } = mergeMicrobusHubs(hubs, [cloud(bad)], { today: TODAY })
    assert.equal(out[1].fare, 'حسب التعريفة')
    assert.deepEqual(rejected, ['mb_sharqia_1'])
  }
})

test('no dashboard rows leaves the bundled hubs exactly as they are', () => {
  const { hubs: out, accepted } = mergeMicrobusHubs(hubs, [], { today: TODAY })
  assert.deepEqual(out, hubs)
  assert.deepEqual(accepted, [])
  assert.deepEqual(mergeMicrobusHubs(hubs, null, { today: TODAY }).hubs, hubs)
})

test('a cloud row for an id that is not in the table replaces nothing', () => {
  const { hubs: out, accepted, unmatched } = mergeMicrobusHubs(hubs, [cloud({ id: 'mb_unknown' })], { today: TODAY })
  assert.deepEqual(out, hubs)
  assert.deepEqual(accepted, [], 'nothing was replaced')
  assert.deepEqual(unmatched, ['mb_unknown'], 'the row is reported as naming an id this table does not have')
})

test('the bundled microbus table reports 65 of 77 rows with no priced source', () => {
  assert.equal(MICROBUS_HUBS.length, 77)
  assert.deepEqual(unfilledFareRows(MICROBUS_HUBS), { unfilled: 65, total: 77 })
  assert.equal(hubHasPricedFare('حسب التعريفة'), false)
  assert.equal(hubHasPricedFare('من أحمد حلمي: عبود 8'), true)
})
