// 28 Dec 2026, the guard's first ever run (workflow_dispatch, run 52363228970): it reported
//   `buses 2026-12-28: the set has no rows` and `buses: 2026-12-28=0`
// for a day the site was serving with 996 rows over 103 origins. The guard read `set.rows`; a bus set carries `total`,
// and only a train set carries `rows`. A backstop that fails on its own field name is a backstop nobody can read.
import test from 'node:test'
import assert from 'node:assert/strict'
import { transportDayGaps } from '../scripts/check-transport-days.mjs'

const busSet = { total: 996, complete: false, origins: [{ operator: 'Go Bus', origin: 'x' }] }
const trainSet = { rows: 19922, total: 19922, files: [{ name: 'train-1228-01.json' }] }

test('a bus set that carries total and no rows is not "a set with no rows"', () => {
  const index = { buses: { dates: ['2026-12-28'], sets: { '2026-12-28': busSet } }, trains: { dates: ['2026-12-28'], sets: { '2026-12-28': trainSet } } }
  const { problems } = transportDayGaps(index, { today: '2026-12-28', days: 1 })
  assert.deepEqual(problems, [], 'today is served, so nothing is a gap')
})

test('a day that is genuinely missing is still a gap, by name', () => {
  const index = { buses: { dates: ['2026-12-28'], sets: { '2026-12-28': busSet } }, trains: { dates: [], sets: {} } }
  const { problems } = transportDayGaps(index, { today: '2026-12-28', days: 2 })
  assert.ok(problems.some(p => p.kind === 'buses' && p.day === '2026-12-29' && p.why === 'no set for this day'))
  assert.ok(problems.some(p => p.kind === 'trains' && p.day === '2026-12-28'))
})

test('a set with a zero count is still called out, whichever field carries it', () => {
  const index = { buses: { dates: ['2026-12-28'], sets: { '2026-12-28': { total: 0, origins: [] } } }, trains: { dates: [], sets: {} } }
  const { problems } = transportDayGaps(index, { today: '2026-12-28', days: 1 })
  assert.ok(problems.some(p => p.kind === 'buses' && p.why === 'the set has no rows'))
})
