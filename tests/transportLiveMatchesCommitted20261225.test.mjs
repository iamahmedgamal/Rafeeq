// The deploy check must catch a served index that differs from the committed one - in meaning, not only in shape.
//
// 25 Dec 2026: the live index answered 19 meta keys while the repo held 34. The first comparison added compared key
// names only, so a day with the same rows and origins and a flipped `complete` passed - and that flag is the whole
// reason the day was spent. These cases are the ones that must fail: a flipped complete, a flipped provisional, a
// missing key, and any byte difference at all (reported first, because it is the cheapest complete answer).
import test from 'node:test'
import assert from 'node:assert/strict'
import { compareServedIndex } from '../scripts/check-transport-live.mjs'

const fixture = () => ({
  meta: {
    busesNetwork: { operators: { 'Go Bus': 57, 'Super Jet (Arab Union of Land Transport)': 56, 'High Jet': 7, 'Blue Bus': 3 }, total: 123, readAt: '2026-12-25T10:23:00Z' },
    busesBaseline: { rows: 735, assets: 91, day: '2026-12-26', provisional: true },
    sources: { '2026-12-26': { gobus: { rows: 300, done: false } } },
    readFinishedAt: '2026-12-25T10:33:28Z',
    sets: { busesByDate: {} },
  },
  buses: { dates: ['2026-12-26'], sets: { '2026-12-26': { travelDate: '2026-12-26', total: 735, complete: false, origins: [{ origin: 'دهب', rows: 22 }, { origin: 'مكادى', rows: 3 }] } } },
})

const bytes = (o) => Buffer.from(JSON.stringify(o))

test('the same bytes have nothing to report', () => {
  assert.deepEqual(compareServedIndex(bytes(fixture()), bytes(fixture())), [])
})

test('a day whose complete flag was flipped is caught by name, even with the same rows and origins', () => {
  const committed = fixture()
  const served = fixture()
  served.buses.sets['2026-12-26'].complete = true
  const problems = compareServedIndex(bytes(committed), bytes(served))
  assert.ok(problems.some(p => /2026-12-26: complete true served, false committed/.test(p)), problems.join(' | '))
})

test('a baseline that stopped being provisional is caught', () => {
  const committed = fixture()
  const served = fixture()
  served.meta.busesBaseline.provisional = false
  const problems = compareServedIndex(bytes(committed), bytes(served))
  assert.ok(problems.some(p => /busesBaseline\.provisional false served, true committed/.test(p)), problems.join(' | '))
})

test('a meta key that went missing is caught', () => {
  const committed = fixture()
  const served = fixture()
  delete served.meta.busesNetwork
  const problems = compareServedIndex(bytes(committed), bytes(served))
  assert.ok(problems.some(p => /busesNetwork missing/.test(p)), problems.join(' | '))
})

test('different bytes are reported first, so any difference is caught even when the values agree', () => {
  const committed = fixture()
  const served = fixture()
  // Same meaning, different bytes: a reformat is still "not the file this build committed".
  const problems = compareServedIndex(bytes(committed), Buffer.from(JSON.stringify(served, null, 1)))
  assert.match(problems[0], /served index is not the committed bytes/, problems.join(' | '))
  assert.equal(problems.length, 1, 'the value checks should stay quiet when only the formatting differs')
})

test('readFinishedAt and sources are compared by value', () => {
  const committed = fixture()
  const served = fixture()
  served.meta.readFinishedAt = '2026-12-25T09:00:00Z'
  served.meta.sources = {}
  const problems = compareServedIndex(bytes(committed), bytes(served))
  assert.ok(problems.some(p => /readFinishedAt/.test(p)), problems.join(' | '))
  assert.ok(problems.some(p => /sources differs/.test(p)), problems.join(' | '))
})
