// The bundle carries what the index declares, and nothing else.
//
// On 20 December 2026 the bundle index named 20 and 21 December while 78 of their train files had never been copied in,
// so the app claimed days it could not load. Ahmed's ruling the same morning: the `--keep` trim has to cut the index with
// the files - no day in the index without its files, no file without its index entry - and the two kinds are trimmed
// separately, because a bus day is under a megabyte and a train day is about nineteen.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { keepNewest, publishedFiles } from '../scripts/sync-bundle-transport.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DST_INDEX = path.join(root, 'src', 'data', 'transportPrices.index.json')
const DST_DIR = path.join(root, 'src', 'data', 'transportPrices')

const sample = () => ({
  buses: {
    dates: ['2026-12-17', '2026-12-19', '2026-12-20', '2026-12-21'],
    total: 10,
    sets: Object.fromEntries(['2026-12-17', '2026-12-19', '2026-12-20', '2026-12-21'].map((d, i) => [d, {
      date: d, total: i + 1, complete: true,
      origins: [{ origin: `o${i}`, file: `bus-${d}.json`, rows: i + 1 }],
    }])),
  },
  trains: { headerRows: 1, origins: 1 },
  meta: {
    sets: {
      buses: '2026-12-21',
      trains: '2026-12-17',
      busesByDate: Object.fromEntries(['2026-12-17', '2026-12-19', '2026-12-20', '2026-12-21'].map((d, i) => [d, { rows: i + 1, complete: true }])),
      trainsByDate: Object.fromEntries(['2026-12-17', '2026-12-20', '2026-12-21'].map((d, i) => [d, {
        date: d, rows: 100 * (i + 1), complete: true,
        files: [{ name: `train-${d}.json`, rows: 100 * (i + 1) }],
      }])),
    },
  },
})

test('buses and trains are trimmed to their own day counts', () => {
  const out = keepNewest(sample(), { buses: 3, trains: 1 })
  assert.deepEqual(out.buses.dates, ['2026-12-19', '2026-12-20', '2026-12-21'])
  assert.deepEqual(Object.keys(out.meta.sets.trainsByDate), ['2026-12-21'])
})

test('the days the index names are exactly the days whose files it names', () => {
  const out = keepNewest(sample(), { buses: 3, trains: 1 })
  const busDays = new Set(out.buses.dates)
  assert.deepEqual(Object.keys(out.buses.sets).sort(), [...busDays].sort())
  assert.deepEqual(Object.keys(out.meta.sets.busesByDate).sort(), [...busDays].sort())
  assert.deepEqual(Object.keys(out.meta.sets.trainsByDate).sort(), ['2026-12-21'])
  for (const f of publishedFiles(out)) {
    assert.ok(busDays.has(f.date) || f.date === '2026-12-21', `${f.mode}/${f.name} belongs to a day that was trimmed`)
  }
})

test('a trimmed day leaves no file behind in the list that would be copied', () => {
  const files = publishedFiles(keepNewest(sample(), { buses: 3, trains: 1 }))
  assert.equal(files.filter(f => f.date === '2026-12-17').length, 0)
  assert.equal(files.filter(f => f.date === '2026-12-20' && f.mode === 'train').length, 0)
  assert.equal(files.length, 3 + 1)
})

test('the bus total follows the days that were kept', () => {
  const out = keepNewest(sample(), { buses: 3, trains: 1 })
  assert.equal(out.buses.total, 2 + 3 + 4)
})

test('no keep argument means the published index is kept whole', () => {
  const out = keepNewest(sample(), { buses: 0, trains: 0 })
  assert.equal(out.buses.dates.length, 4)
  assert.equal(Object.keys(out.meta.sets.trainsByDate).length, 3)
})

test('the bundle on disk names no day whose files are missing, and carries no file it does not name', () => {
  if (!existsSync(DST_INDEX)) return
  const index = JSON.parse(readFileSync(DST_INDEX, 'utf8'))
  const named = publishedFiles(index)
  const missing = named.filter(f => !existsSync(path.join(DST_DIR, f.mode, f.name)))
  assert.deepEqual(missing.map(f => `${f.mode}/${f.name}`), [], 'the index names files that are not in the bundle')
  const onDisk = []
  for (const mode of ['bus', 'train']) {
    const dir = path.join(DST_DIR, mode)
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir)) onDisk.push(`${mode}/${name}`)
  }
  const declared = new Set(named.map(f => `${f.mode}/${f.name}`))
  assert.deepEqual(onDisk.filter(f => !declared.has(f)), [], 'the bundle carries files its index does not name')
  assert.equal(onDisk.length, declared.size)
})
