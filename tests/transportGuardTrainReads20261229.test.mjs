import test from 'node:test'
import assert from 'node:assert/strict'
import { transportDayGaps } from '../scripts/check-transport-days.mjs'

const day = '2026-12-29'
const base = (trainReads) => ({
  buses: { sets: { [day]: { total: 307, complete: false }, '2026-12-30': { total: 527, complete: false } }, dates: [day, '2026-12-30'] },
  trains: { sets: { '2026-12-30': { rows: 18240, complete: true } }, dates: ['2026-12-30'] },
  meta: { trainReads },
})

test('a day the train read recorded as notApplicable is not reported as a gap', () => {
  const { problems } = transportDayGaps(base({ [day]: { state: 'notApplicable', why: 'ENR answers only later dates' } }), { today: day })
  assert.equal(problems.filter((p) => p.kind === 'trains' && p.day === day).length, 0)
})

test('a day with no record at all is still a gap', () => {
  const { problems } = transportDayGaps(base({}), { today: day })
  assert.equal(problems.filter((p) => p.kind === 'trains' && p.day === day && p.why === 'no set for this day').length, 1)
})

test('a day recorded as missing is still a gap: that read could have brought trains', () => {
  const { problems } = transportDayGaps(base({ [day]: { state: 'missing' } }), { today: day })
  assert.equal(problems.filter((p) => p.kind === 'trains' && p.day === day).length, 1)
})
