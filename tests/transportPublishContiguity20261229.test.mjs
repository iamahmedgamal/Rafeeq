// A day does not go out ahead of one it follows.
//
// 29 Dec 2026: 2026-12-29 had never been published and a run was reading 2026-12-30. Publishing it would have left the
// site serving 27, 28, 30 with a hole where the day users were living in should be - the same defect as a day built
// from two read dates, wearing different clothes.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { firstGap, dayAfter } from '../scripts/publish-contiguity.mjs'

test('a gap before the day being published is named', () => {
  assert.equal(firstGap({ day: '2026-12-30', days: ['2026-12-27', '2026-12-28'] }), '2026-12-29')
})

test('an unbroken run publishes', () => {
  assert.equal(firstGap({ day: '2026-12-30', days: ['2026-12-27', '2026-12-28', '2026-12-29'] }), null)
})

test('the day being published is not itself the gap', () => {
  assert.equal(firstGap({ day: '2026-12-29', days: ['2026-12-27', '2026-12-28'] }), null)
})

test('the month and year edges are stepped over, not skipped', () => {
  assert.equal(dayAfter('2026-12-31'), '2027-01-01')
  assert.equal(dayAfter('2028-02-28'), '2028-02-29')
  assert.equal(firstGap({ day: '2027-01-02', days: ['2026-12-31', '2027-01-01'] }), null)
  assert.equal(firstGap({ day: '2027-01-02', days: ['2026-12-31'] }), '2027-01-01')
})

test('an empty index is not a gap: the first day may be any day', () => {
  assert.equal(firstGap({ day: '2026-12-29', days: [] }), null)
})

test('the publish step refuses before it pushes', () => {
  const yml = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const publish = yml.slice(yml.indexOf('- name: Publish to main'))
  const check = publish.indexOf('publish-contiguity.mjs')
  const push = publish.indexOf('git push origin HEAD:main')
  assert.ok(check > -1, 'the contiguity check runs in the publish step')
  assert.ok(push === -1 || check < push, 'and before the push')
})
