// 28 Dec 2026: day 2026-12-28 was assembled by hand from a run checkpoint after the run hit its job ceiling. The rows
// came across and the sources map did not, so the day told three different stories: `fetchedAt` said it was read on the
// 28th (that was the assembly moment), the read window still ended on the 27th while 566 Go Bus rows had been read on
// the 28th, and meta.readStartedAt was null. The window is measured from the sources now, the assembly moment is its
// own field, and the snapshot check refuses a day whose fields disagree with its sources.
import test from 'node:test'
import assert from 'node:assert/strict'
import { refreshIndexReadWindows, applyDayReadWindow, dayReadWindow, compareDayCopies } from '../scripts/dayRecords.mjs'

const DAY = '2026-12-28'
function dayAsPublished() {
  return {
    meta: {
      travelDateBuses: DAY,
      fetchedAtBuses: '2026-12-28',
      readStartedAt: null,
      readFinishedAt: '2026-12-27T11:22:26.458Z',
      sources: {
        [DAY]: {
          superjet: { rows: 403, at: '2026-12-27T09:38:01.144Z', done: true },
          highjet: { rows: 11, at: '2026-12-27T09:38:01.144Z', done: true },
          bluebus: { rows: 12, at: '2026-12-27T09:38:01.144Z', done: true },
          gobus: { rows: 566, at: '2026-12-28T08:21:41.276Z', done: true },
        },
      },
    },
    buses: {
      dates: [DAY],
      sets: {
        [DAY]: {
          travelDate: DAY, fetchedAt: '2026-12-28', fetchedFrom: '2026-12-28', fetchedTo: '2026-12-28',
          fetchedAtIso: '2026-12-28T05:25:40.256Z',
          readStartedAt: '2026-12-27T09:38:01.144Z', readFinishedAt: '2026-12-27T11:22:26.458Z',
          complete: false, total: 992, origins: [{ operator: 'Go Bus', origin: 'x', rows: 566, file: 'bus-1228-gobus-01.json' }],
        },
      },
    },
  }
}

test('the window is measured from the sources, so a day read over two days says both', () => {
  const index = dayAsPublished()
  const win = dayReadWindow(index, DAY)
  assert.equal(win.oldest, '2026-12-27T09:38:01.144Z')
  assert.equal(win.newest, '2026-12-28T08:21:41.276Z')
  refreshIndexReadWindows(index, { assembledAt: '2026-12-28T08:30:00Z' })
  const set = index.buses.sets[DAY]
  assert.equal(set.readStartedAt, '2026-12-27T09:38:01.144Z', 'the start is the oldest source, not the day it was assembled')
  assert.equal(set.readFinishedAt, '2026-12-28T08:21:41.276Z', 'the finish is the newest source, not the previous day')
})

test('the read date is the day of the OLDEST read, and the assembly moment is a separate field', () => {
  const index = dayAsPublished()
  refreshIndexReadWindows(index, { assembledAt: '2026-12-28T08:30:00Z' })
  const set = index.buses.sets[DAY]
  assert.equal(set.fetchedAt, '2026-12-27', 'a day whose oldest price was read on the 27th dates its read the 27th')
  assert.equal(set.assembledAt, '2026-12-28T08:30:00Z')
  assert.notEqual(set.fetchedAt, set.assembledAt.slice(0, 10), 'the assembly day must not stand in for the read day')
  assert.equal(index.meta.fetchedAtBuses, '2026-12-27', 'the index scalar follows the day it describes')
  assert.equal(index.meta.readStartedAt, '2026-12-27T09:38:01.144Z', 'the index-level start was null and is now measured')
  assert.equal(index.meta.readFinishedAt, '2026-12-28T08:21:41.276Z')
})

test('both copies of the day carry the same window after the correction', () => {
  const index = dayAsPublished()
  refreshIndexReadWindows(index, { assembledAt: '2026-12-28T08:30:00Z' })
  assert.deepEqual(compareDayCopies(index), [], 'the two copies of the day must not drift')
  const dated = index.meta.sets.busesByDate[DAY]
  assert.equal(dated.readStartedAt, '2026-12-27T09:38:01.144Z')
  assert.equal(dated.readFinishedAt, '2026-12-28T08:21:41.276Z')
})

test('a day read by one run keeps its measured finish instead of collapsing to a start', () => {
  const index = dayAsPublished()
  index.meta.sources[DAY].gobus = { rows: 566, at: '2026-12-27T09:38:01.144Z', done: true }
  applyDayReadWindow(index, DAY)
  const set = index.buses.sets[DAY]
  assert.equal(set.readStartedAt, '2026-12-27T09:38:01.144Z')
  assert.equal(set.readFinishedAt, '2026-12-27T11:22:26.458Z', 'the finish the run recorded survives a sources-only window')
  assert.notEqual(set.readStartedAt, set.readFinishedAt, 'a copied timestamp would fail the snapshot check')
})

test('a day with no measured source instant is left alone rather than given an invented one', () => {
  const index = dayAsPublished()
  delete index.meta.sources
  const before = JSON.stringify(index.buses.sets[DAY])
  assert.equal(applyDayReadWindow(index, DAY), null)
  assert.equal(JSON.stringify(index.buses.sets[DAY]), before)
})
