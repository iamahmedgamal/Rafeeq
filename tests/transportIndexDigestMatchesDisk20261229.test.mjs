// A train day that is read twice keeps the hashes of the files that are actually on disk.
//
// 29 December 2026: the 30th's train chunks were re-read and rewritten, merge-train-set.mjs took its already-read
// branch and wrote nothing, and the set kept the previous run's sha256. The gate refused the day with
// `train-1230-01.json: sha256 is 63ce17b92be4… and the index says 9a65c48cedb8…` on that run and on every run after it,
// so a day whose buses were short for an unrelated reason could never publish even once the buses came back.
//
// What is tested is the rule, not the line: the index describes the files on disk, so a run that rewrites a chunk
// restates that day's file list in the same step, and check-index-digests.mjs turns red the moment the two disagree.
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const STALE = '0'.repeat(64)
const DAY = '2026-12-30'

const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex')

// One day, already merged, carrying a digest that belongs to an earlier read of the same chunks.
function fixture() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'digest-'))
  const data = path.join(dir, 'data')
  const trainDir = path.join(data, 'transportPrices', 'train')
  mkdirSync(trainDir, { recursive: true })
  const chunk = path.join(trainDir, 'train-1230-01.json')
  const rows = [
    { originAr: 'ابوتشت', origin: 'ABU TISHT', priceTravelDate: DAY, price: 120 },
    { originAr: 'ابوتشت', origin: 'ABU TISHT', priceTravelDate: DAY, price: 90 },
  ]
  writeFileSync(chunk, JSON.stringify(rows), 'utf8')
  const set = {
    travelDate: DAY,
    fetchedAt: `${DAY}T01:00:00.000Z`,
    readStartedAt: `${DAY}T00:40:00.000Z`,
    readFinishedAt: `${DAY}T01:00:00.000Z`,
    rows: rows.length,
    complete: false,
    files: [{ name: 'train-1230-01.json', originAr: 'ابوتشت', origin: 'ABU TISHT', rows: rows.length, sha256: STALE }],
  }
  const index = {
    buses: { sets: {}, dates: [], total: 0 },
    trains: { sets: { [DAY]: set }, dates: [DAY], total: rows.length },
    meta: { sets: { busesByDate: {}, trainsByDate: { [DAY]: set } } },
  }
  const indexFile = path.join(data, 'transport-prices.index.json')
  writeFileSync(indexFile, JSON.stringify(index, null, 1) + '\n', 'utf8')
  const setFile = path.join(dir, 'train-set.json')
  writeFileSync(setFile, JSON.stringify(set), 'utf8')
  return { dir, indexFile, setFile, chunk }
}

const merge = ({ indexFile, setFile }) => spawnSync(
  process.execPath,
  ['scripts/merge-train-set.mjs', '--set-file', setFile, '--index', indexFile, '--today', '2026-12-29'],
  { cwd: ROOT, encoding: 'utf8' },
)
const digests = (indexFile) => spawnSync(
  process.execPath,
  ['scripts/check-index-digests.mjs', '--index', indexFile],
  { cwd: ROOT, encoding: 'utf8' },
)

test('re-reading a day that is already merged restates its hashes from the chunks on disk', () => {
  const box = fixture()
  const before = JSON.parse(readFileSync(box.indexFile, 'utf8'))
  assert.equal(before.meta.sets.trainsByDate[DAY].files[0].sha256, STALE, 'the fixture starts with a digest that is not the file')

  const run = merge(box)
  assert.equal(run.status, 0, run.stderr)
  const after = JSON.parse(readFileSync(box.indexFile, 'utf8'))
  const entry = after.meta.sets.trainsByDate[DAY].files[0]
  assert.equal(entry.sha256, sha(box.chunk), 'the set carries the digest of the file that is there')
  assert.equal(entry.rows, 2)
  assert.equal(after.meta.sets.trainsByDate[DAY].rows, 2)
  assert.equal(after.trains.sets[DAY].files[0].sha256, sha(box.chunk), 'the dated copy says the same thing as the meta copy')
  assert.equal(digests(box.indexFile).status, 0, 'the gate is green on the restated day')
})

test('a digest that is not the file is a red check, named by file', () => {
  const box = fixture()
  const result = digests(box.indexFile)
  assert.equal(result.status, 1, 'a stale digest is not a pass')
  assert.match(result.stderr, /train-1230-01\.json: sha256 is /)
  assert.match(result.stderr, /and the index says 000000000000…/)
})

test('the committed index and the committed chunks agree', () => {
  const result = digests(path.join(ROOT, 'public/data/transport-prices.index.json'))
  assert.equal(result.status, 0, `the index this repo ships does not describe its own files:\n${result.stderr}`)
})
