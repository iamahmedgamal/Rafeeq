// 29 Dec 2026: merging the 30th's train set deleted the 27th and the 28th.
//
// `merge-train-set.mjs` called prunePastDays with the SNAPSHOT's own days as `publishedDays`, which tells the prune that
// every day in the file has reached the site - so every past day was dropped, buses and trains together. The keep-step
// then refused the commit ("the snapshot does not hold buses 2026-12-27 ... which main publishes today") and the 19,848
// rows the read had just produced were thrown away. A merge adds a day; it does not delete one.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const index = () => ({
  buses: {
    dates: ['2026-12-27', '2026-12-28'],
    total: 30,
    sets: { '2026-12-27': { rows: 10, total: 10 }, '2026-12-28': { rows: 20, total: 20 } },
  },
  trains: { dates: ['2026-12-27', '2026-12-28'], total: 30, origins: [], sets: {} },
  meta: {
    sets: {
      busesByDate: { '2026-12-27': {}, '2026-12-28': {} },
      trainsByDate: { '2026-12-27': { rows: 10, files: [] }, '2026-12-28': { rows: 20, files: [] } },
    },
    sources: { '2026-12-27': {}, '2026-12-28': {} },
  },
})

const run = (dir, today, travelDate) => {
  const file = path.join(dir, 'index.json')
  writeFileSync(file, JSON.stringify(index(), null, 1))
  const set = path.join(dir, 'set.json')
  writeFileSync(set, JSON.stringify({
    travelDate, rows: 40, fetchedAt: '2026-12-29T09:35:20+00:00',
    readStartedAt: '2026-12-29T09:29:54+00:00', readFinishedAt: '2026-12-29T09:35:20+00:00',
    files: [{ origin: 'القاهرة', originAr: 'القاهرة', name: 'train-1230-cairo-01.json', rows: 40 }],
  }))
  const out = execFileSync(process.execPath, [
    'scripts/merge-train-set.mjs', '--set-file', set, '--index', file, '--today', today, '--travel-date', travelDate,
  ], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' })
  return { out, written: JSON.parse(readFileSync(file, 'utf8')) }
}

test('merging a set for a day ahead keeps the days the index already carries', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'train-merge-'))
  const { out, written } = run(dir, '2026-12-29', '2026-12-30')
  assert.match(out, /"merged":"2026-12-30"/)
  assert.deepEqual(written.buses.dates, ['2026-12-27', '2026-12-28'], 'the bus days must survive the merge')
  assert.deepEqual(Object.keys(written.buses.sets).sort(), ['2026-12-27', '2026-12-28'])
  assert.deepEqual(written.trains.dates, ['2026-12-27', '2026-12-28', '2026-12-30'], 'and so must the train days')
  assert.deepEqual(Object.keys(written.meta.sets.trainsByDate).sort(), ['2026-12-27', '2026-12-28', '2026-12-30'])
  assert.deepEqual(Object.keys(written.meta.sources).sort(), ['2026-12-27', '2026-12-28'], 'the marks stay with the days')
})

test('a merge the day after a past day still keeps that day', () => {
  // The failing night in full: today is the 29th, the set is for the 30th, and the index carries the 27th and 28th.
  const dir = mkdtempSync(path.join(tmpdir(), 'train-merge-'))
  const { written } = run(dir, '2026-12-29', '2026-12-30')
  assert.ok(written.meta.sets.trainsByDate['2026-12-28'], 'the day before yesterday must not be pruned by a merge')
  assert.equal(written.meta.sets.trainsByDate['2026-12-30'].rows, 40)
})
