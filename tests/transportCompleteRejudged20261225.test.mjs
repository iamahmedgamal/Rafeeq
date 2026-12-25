// A day written under an older rule must not keep a label nothing recomputes.
//
// 25 Dec 2026: `complete` is computed at write time. 25 December holds 670 rows over 89 origins and says complete:true
// because it was written before the 123-station floor existed - and the next read writes 27 December, so no future run
// would ever judge the 25th again. The flag is recomputed for every day the index carries, on every write.
import test from 'node:test'
import assert from 'node:assert/strict'
import { applyBusCompleteness } from '../scripts/transport-fetch.mjs'

const ops = ['Super Jet (Arab Union for Land Transport)', 'Go Bus', 'High Jet', 'Blue Bus']
const origins = (perOperator, rowsEach) => Object.entries(perOperator).flatMap(([operator, n]) =>
  Array.from({ length: n }, (_, i) => ({ operator, origin: `${operator}-${i}`, rows: rowsEach })))

const index = () => ({
  buses: {
    dates: ['2026-12-25', '2026-12-27'],
    total: 0,
    sets: {
      // The day that was already on main: 89 origins, labelled complete by the old rule.
      '2026-12-25': { total: 670, complete: true, origins: origins({ [ops[0]]: 41, [ops[1]]: 41, [ops[2]]: 4, [ops[3]]: 3 }, 6) },
      // The day this write is about: the whole network.
      '2026-12-27': { total: 740, complete: true, origins: origins({ [ops[0]]: 41, [ops[1]]: 41, [ops[2]]: 4, [ops[3]]: 37 }, 6) },
    },
  },
  meta: { sets: { busesByDate: { '2026-12-25': { complete: true }, '2026-12-27': { complete: true } } }, sources: { '2026-12-27': {} } },
})

test('a day already on main is re-judged on the next write, not left with its old label', () => {
  const idx = index()
  applyBusCompleteness(idx, '2026-12-27')
  assert.equal(idx.buses.sets['2026-12-25'].complete, false, '89 origins still passes the floor')
  assert.equal(idx.meta.sets.busesByDate['2026-12-25'].complete, false, 'the map the parser reads kept the old label')
  assert.equal(idx.meta.sets.busesByDate['2026-12-27'].complete, true)
})

test('a day the map names but the sets do not carry says false, explicitly', () => {
  const idx = index()
  delete idx.buses.sets['2026-12-25']
  applyBusCompleteness(idx, '2026-12-27')
  assert.equal(idx.meta.sets.busesByDate['2026-12-25'].complete, false)
})
