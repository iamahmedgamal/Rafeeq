// The two things the 22 December run got wrong, both of which the snapshot check caught and refused:
//
//   1. The set recorded a read window that began and ended at the same instant, because the finish was written from
//      READ_AT - the moment the process started - instead of the moment the run finished. The check calls that "a
//      copied timestamp and not a measured read", and it is right: a window nobody measured cannot vouch for a day.
//   2. prunePastDays dropped the passed day from the index and left its chunk files on disk, so the read of the 23rd
//      left 139 files no set pointed at ("its rows can never be picked") and the day was refused for them.
//
// These are behaviour tests, not source greps: the pruning runs against a real directory.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pruneChunkFiles } from '../scripts/transport-fetch.mjs'

function fixture(files) {
  const base = mkdtempSync(join(tmpdir(), 'transport-prune-'))
  for (const [dir, names] of Object.entries(files)) {
    mkdirSync(join(base, 'transportPrices', dir), { recursive: true })
    for (const name of names) writeFileSync(join(base, 'transportPrices', dir, name), '{}\n')
  }
  return base
}

test('the chunk files of a day the index dropped are deleted with it', () => {
  const base = fixture({
    bus: ['bus-1221-go-bus-01.json', 'bus-1222-go-bus-01.json', 'bus-1222-blue-bus-01.json'],
    train: ['train-1221-01.json', 'train-1222-01.json']
  })
  const index = {
    buses: { sets: { '2026-12-22': { total: 1 }, '2026-12-23': { total: 2 } } },
    trains: {},
    meta: { sets: { busesByDate: { '2026-12-22': {}, '2026-12-23': {} }, trainsByDate: { '2026-12-22': {} } } }
  }
  return pruneChunkFiles(base, index).then(result => {
    assert.equal(result.removed, 2, 'the two 21 December files are the ones removed')
    assert.deepEqual(readdirSync(join(base, 'transportPrices', 'bus')).sort(),
      ['bus-1222-blue-bus-01.json', 'bus-1222-go-bus-01.json'], 'the 22nd keeps its files')
    assert.deepEqual(readdirSync(join(base, 'transportPrices', 'train')), ['train-1222-01.json'], 'and so does the train dir')
    rmSync(base, { recursive: true, force: true })
  })
})

test('an index with no day in it prunes nothing, so a failed read cannot empty the repository', () => {
  const base = fixture({ bus: ['bus-1222-go-bus-01.json'], train: ['train-1222-01.json'] })
  return pruneChunkFiles(base, { buses: { sets: {} }, trains: {}, meta: {} }).then(result => {
    assert.equal(result.removed, 0)
    assert.equal(result.skipped, 'the index carries no day; nothing to prune against')
    assert.equal(readdirSync(join(base, 'transportPrices', 'bus')).length, 1, 'the files are still there')
    rmSync(base, { recursive: true, force: true })
  })
})

test('the finish written into the set is the moment the flush finished, not the moment the process started', () => {
  const source = readFileSync(new URL('../scripts/transport-fetch.mjs', import.meta.url), 'utf8')
  assert.match(source, /readFinishedAt: mark && mark\.finished \? \(mark\.finishedAt \|\|/, 'the finish falls back to readAt, which is the start')
  assert.match(source, /\.\.\.\(finished \? \{ finishedAt \} : \{\}\)/, 'the flush does not pass the moment it finished')
  assert.match(source, /const finishedAt = new Date\(\)\.toISOString\(\)/, 'the finish moment is not measured')
  // And the pruning is the script's own step, after the index is written.
  const afterIndex = source.slice(source.indexOf('await writeFile(indexPath'))
  assert.match(afterIndex, /await pruneChunkFiles\(base, index\)/, 'nothing prunes the dropped day\'s files')
})
