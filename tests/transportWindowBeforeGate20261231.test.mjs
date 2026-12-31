// 31 Dec 2026: the first reads that lost no Go Bus pair (854 and 989 rows) were both refused by the gate, for the day's
// own bookkeeping: a start one millisecond late, and a read date that belonged to the repair and not to the rows.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { refreshIndexReadWindows } from '../scripts/dayRecords.mjs'
const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

test('the run looks at the clock once', () => {
  assert.match(read('scripts/transport-fetch.mjs'), /const READ_STARTED_AT = READ_AT;/)
})
test('the windows are measured after the last read and before the gate', () => {
  const yml = read('.github/workflows/transport-daily.yml')
  const at = yml.indexOf('apply-read-window.mjs --write')
  assert.ok(yml.indexOf('--read-kind gap') < at && at < yml.indexOf('name: Add the Horus buses'))
  assert.ok(at < yml.indexOf('name: Check the snapshot before anything is published'))
})
test('a day resumed over midnight dates itself by its oldest source, and the index by its newest read', () => {
  const day = '2026-12-31'
  const index = {
    buses: { dates: [day], sets: { [day]: { total: 1, origins: [], fetchedAt: '2026-12-31', readStartedAt: '2026-12-31T05:41:14.000Z', readFinishedAt: '2026-12-31T05:56:19.000Z' } } },
    meta: { sources: { [day]: { superjet: { at: '2026-12-30T14:08:20.907Z' }, gobus: { at: '2026-12-31T05:41:13.964Z' } } },
      sets: { busesByDate: { [day]: {} }, trainsByDate: { [day]: { readFinishedAt: '2026-12-31T06:30:00+00:00' } } } }
  }
  refreshIndexReadWindows(index)
  assert.equal(index.buses.sets[day].fetchedAt, '2026-12-30')
  assert.equal(index.buses.sets[day].readStartedAt, '2026-12-30T14:08:20.907Z')
  assert.equal(index.meta.readFinishedAt, '2026-12-31T06:30:00.000Z')
})

test('a read that starts after midnight in Cairo is dated by Cairo, like its rows', () => {
  const day = '2026-12-31'
  const index = {
    buses: { dates: [day], sets: { [day]: { total: 1, origins: [], readFinishedAt: '2026-12-31T01:45:36.000Z' } } },
    meta: { sources: { [day]: { superjet: { at: '2026-12-30T23:46:12.080Z' } } }, sets: { busesByDate: { [day]: {} } } }
  }
  refreshIndexReadWindows(index)
  assert.equal(index.buses.sets[day].fetchedAt, '2026-12-31')
  assert.equal(index.buses.sets[day].readStartedAt, '2026-12-30T23:46:12.080Z')
})
