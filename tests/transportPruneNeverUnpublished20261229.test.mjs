// The checkpoint must never delete a day that was never published.
//
// 29 Dec 2026: a run reading 2026-12-30 pruned 2026-12-29 - a day that had never reached the site - and its forty-five
// files went with it, so the day users were looking at had no rows anywhere but the git history. Main's rule: prune a
// passed day only when it was published, and enforce that in the code, not in anyone's intentions.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { prunePastDays, publishedDaySet } from '../scripts/transport-fetch.mjs'

const index = () => ({
  buses: { dates: ['2026-12-28', '2026-12-29', '2026-12-30'], sets: {
    '2026-12-28': { rows: 1, total: 1 },
    '2026-12-29': { rows: 2, total: 2 },
    '2026-12-30': { rows: 3, total: 3 },
  } },
  meta: {
    sets: { busesByDate: { '2026-12-28': {}, '2026-12-29': {}, '2026-12-30': {} }, trainsByDate: {} },
    sources: { '2026-12-28': {}, '2026-12-29': {}, '2026-12-30': {} },
  },
})

test('a passed day that was never published survives the prune', () => {
  const out = prunePastDays(index(), '2026-12-30', { publishedDays: new Set(['2026-12-27', '2026-12-28']) })
  assert.deepEqual(out.buses.dates, ['2026-12-29', '2026-12-30'], 'the 29th stays: it is not on the site')
  assert.ok(out.meta.sources['2026-12-29'], 'its marks stay too, so the read can resume it')
})

test('a passed day that was published is dropped', () => {
  const out = prunePastDays(index(), '2026-12-30', { publishedDays: new Set(['2026-12-27', '2026-12-28', '2026-12-29']) })
  assert.deepEqual(out.buses.dates, ['2026-12-30'])
  assert.equal(out.meta.sources['2026-12-29'], undefined)
})

test('a caller that names no list falls back to treating its own days as published, and the fetcher never does', () => {
  const out = prunePastDays(index(), '2026-12-30')
  assert.deepEqual(out.buses.dates, ['2026-12-30'], 'the old behaviour, kept for the writers that prune main itself')
})

test('the list is read from the run environment and ignores anything that is not a date', () => {
  assert.deepEqual([...publishedDaySet('2026-12-27, 2026-12-28 ,')], ['2026-12-27', '2026-12-28'])
  assert.equal(publishedDaySet(''), null)
  assert.equal(publishedDaySet('nonsense'), null)
})

test('the writer asks for the list instead of pruning blind', () => {
  const src = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
  const calls = src.match(/prunePastDays\(index, todayCairo\(\), \{ publishedDays: publishedDaySet\(\) \}\)/g) || []
  assert.equal(calls.length, 2, 'both write paths pass the published days')
})
