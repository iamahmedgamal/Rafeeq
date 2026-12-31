// A run that lands on a day already in the index used to exit 1. That is not a failure: there is nothing to merge.
// On 23 December 2026 (run 51265404311) both reads completed, the bus step said the day was already read, and the
// merge then failed the whole job - so check, commit and publish were skipped and an issue was opened and closed by
// hand. This test holds the no-op to a clean exit and to not touching the published index.
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const run = (set, index, extra = []) => {
  const dir = mkdtempSync(join(tmpdir(), 'merge-train-'))
  const setPath = join(dir, 'train-set.json')
  const indexPath = join(dir, 'index.json')
  writeFileSync(setPath, JSON.stringify(set))
  writeFileSync(indexPath, JSON.stringify(index, null, 1) + '\n')
  const out = spawnSync(process.execPath, ['scripts/merge-train-set.mjs', '--set-file', setPath, '--index', indexPath, '--today', '2026-12-25', ...extra], { encoding: 'utf8' })
  return { ...out, index: readFileSync(indexPath, 'utf8') }
}

const summary = () => ({
  travelDate: '2026-12-25',
  fetchedAt: '2026-12-24T01:30:00Z',
  readStartedAt: '2026-12-24T01:30:00Z',
  readFinishedAt: '2026-12-24T01:40:00Z',
  rows: 3,
  files: [{ name: 'a.json', rows: 2 }, { name: 'b.json', rows: 1 }],
})
const published = day => ({ meta: { sets: { trainsByDate: { [day]: { travelDate: day, rows: 9 } } } }, trains: { dates: [day], total: 9 } })

test('a day that is already in the index is a quiet no-op, not a failure', () => {
  const before = published('2026-12-25')
  const out = run(summary(), before)
  assert.equal(out.status, 0, out.stderr)
  assert.equal(out.stderr.trim(), '', 'a no-op writes nothing to stderr')
  const said = JSON.parse(out.stdout.trim())
  assert.equal(said.alreadyRead, '2026-12-25')
  assert.equal(said.merged, null)
  assert.equal(out.index, JSON.stringify(before, null, 1) + '\n', 'the published index is untouched')
})

test('the guards that refuse a set which does not describe itself still fail loudly', () => {
  const zeroWidth = { ...summary(), readFinishedAt: summary().readStartedAt }
  assert.equal(run(zeroWidth, published('2026-12-24')).status, 1)
  const wrongRows = { ...summary(), rows: 4 }
  assert.equal(run(wrongRows, published('2026-12-24')).status, 1)
  const noFiles = { ...summary(), files: [] }
  assert.equal(run(noFiles, published('2026-12-24')).status, 1)
})

// 31 Dec 2026: the second read of 1 January had as many rows as the first, so its files stayed, and the index went on
// saying the trains were read at 03:58 while every row in them said 08:16.
test('files replaced by a later read of the same size move the day\'s read moment with them', () => {
  const dir = mkdtempSync(join(tmpdir(), 'merge-train-'))
  mkdirSync(join(dir, 'transportPrices/train'), { recursive: true })
  const row = { originAr: 'أ', priceFetchedAt: '2026-12-31', priceFetchedAtIso: '2026-12-31T08:16:24+00:00' }
  writeFileSync(join(dir, 'transportPrices/train/train-0101-01.json'), JSON.stringify([row]))
  const set = { travelDate: '2027-01-01', rows: 1, files: [{ name: 'train-0101-01.json', rows: 1 }], fetchedAt: '2026-12-30', fetchedAtIso: '2026-12-30T23:58:41+00:00', readStartedAt: '2026-12-30T23:53:28+00:00', readFinishedAt: '2026-12-30T23:58:41+00:00' }
  writeFileSync(join(dir, 'set.json'), JSON.stringify(set))
  writeFileSync(join(dir, 'index.json'), JSON.stringify({ meta: { sets: { trainsByDate: { '2027-01-01': set } } }, trains: { dates: ['2027-01-01'], total: 1 } }))
  const out = spawnSync(process.execPath, ['scripts/merge-train-set.mjs', '--set-file', join(dir, 'set.json'), '--index', join(dir, 'index.json'), '--today', '2026-12-31'], { encoding: 'utf8' })
  assert.equal(out.status, 0, out.stderr)
  const after = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')).meta.sets.trainsByDate['2027-01-01']
  assert.equal(after.fetchedAtIso, row.priceFetchedAtIso)
  assert.equal(after.readFinishedAt, row.priceFetchedAtIso)
  assert.equal(after.fetchedAt, '2026-12-31')
})
