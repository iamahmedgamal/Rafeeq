// A checkpoint keeps every day main publishes, and it is not pushed when it would drop one.
//
// 29 Dec 2026, measured on the branch: the first checkpoint of the 04:32 read (dafdb78495, 04:38:06) carried one bus
// day and no trains, and so did every checkpoint after it. The log of that run names the reason eleven times:
// `##[warning]could not keep main's days in the checkpoint: args is not defined`. The keep was called with
// `readDay: args.date` in a script where the argument is `date`, the ReferenceError landed in a catch that printed a
// warning, and the checkpoint went out anyway. The branch lost 2026-12-27, 2026-12-28 and both train sets, and every
// resume after that started from the hole (the gate then named 256 problems: `meta.sets.trains.travelDate is missing`
// plus 236 orphan `bus-1227-*` files).
//
// So what is tested here is the property that was missing, not the line that was wrong: two checkpoints in a row, the
// second one holding everything the first one held, and a checkpoint that cannot keep main's days never reaching the
// branch at all.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { commitCheckpoint } from '../scripts/checkpointCommit.mjs'
import { daysMissingFrom, daysMainPublishes, mergeDays } from '../scripts/merge-main-days.mjs'

const INDEX = 'public/data/transport-prices.index.json'

const quiet = { log: () => {}, error: () => {} }

function document({ buses = {}, trains = {}, busMeta = {}, trainMeta = {} } = {}) {
  const sets = (rows) => Object.fromEntries(Object.entries(rows).map(([day, value]) => [day, typeof value === 'number' ? { rows: value } : value]))
  const busSets = sets(buses)
  const trainSets = sets(trains)
  return {
    buses: { sets: busSets, dates: Object.keys(busSets).sort(), total: 0 },
    trains: { sets: trainSets, dates: Object.keys(trainSets).sort(), total: 0 },
    meta: { sets: { busesByDate: sets(busMeta), trainsByDate: sets(trainMeta) } },
  }
}

// What main serves on the morning of 29 December: two bus days and two train days.
const MAIN = document({
  buses: { '2026-12-27': 615, '2026-12-28': 996 },
  trains: { '2026-12-27': 19913, '2026-12-28': 19922 },
  busMeta: { '2026-12-27': 615, '2026-12-28': 996 },
  trainMeta: { '2026-12-27': 19913, '2026-12-28': 19922 },
})

function writeIndex(root, doc) {
  writeFileSync(path.join(root, INDEX), JSON.stringify(doc, null, 1) + '\n')
}

/** A repository with main's index, a bare remote, and transport-data already pointing at main's snapshot. */
function repo({ mainIndex = MAIN } = {}) {
  const base = mkdtempSync(path.join(os.tmpdir(), 'rafeeq-checkpoint-'))
  const root = path.join(base, 'repo')
  const bare = path.join(base, 'remote.git')
  mkdirSync(path.join(root, 'public/data/transportPrices/bus'), { recursive: true })
  mkdirSync(path.join(root, 'public/data/transportPrices/train'), { recursive: true })
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
  execFileSync('git', ['init', '--bare', '-q', bare])
  git('init', '-q', '.')
  git('config', 'user.name', 'test')
  git('config', 'user.email', 'test@example.invalid')
  git('remote', 'add', 'origin', bare)
  writeIndex(root, mainIndex)
  git('add', '-A')
  git('commit', '-q', '-m', 'main')
  git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  git('push', '-q', 'origin', 'HEAD:refs/heads/transport-data')
  return {
    root,
    bare,
    git,
    head: () => execFileSync('git', ['--git-dir', bare, 'rev-parse', 'refs/heads/transport-data'], { encoding: 'utf8' }).trim(),
    branchIndex: () => JSON.parse(execFileSync('git', ['--git-dir', bare, 'show', `refs/heads/transport-data:${INDEX}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })),
    stagedIndex: () => JSON.parse(git('show', `:${INDEX}`)),
  }
}

test('two checkpoints in a row: the second holds what the first held, and what main publishes', () => {
  const r = repo()
  // The first read of 29 December: the read's own web shape carries the day it read, and nothing else.
  writeIndex(r.root, document({ buses: { '2026-12-29': { rows: 345, origins: [] } } }))
  const first = commitCheckpoint({ root: r.root, readDay: '2026-12-29', log: quiet })
  assert.equal(first.committed, true, 'the first checkpoint is pushed')
  const afterFirst = r.branchIndex()
  assert.deepEqual(afterFirst.buses.dates, ['2026-12-27', '2026-12-28', '2026-12-29'], 'main\'s two bus days and the day just read')
  assert.deepEqual(afterFirst.trains.dates, ['2026-12-27', '2026-12-28'], 'the train sets main publishes are still there')

  // The next run resumes from that branch and reads 30 December.
  const resumed = JSON.parse(JSON.stringify(afterFirst))
  resumed.buses.sets['2026-12-30'] = { rows: 410, origins: [] }
  // The writer rebuilds `dates` from the sets it holds; the fixture has to do the same or it tests a document the
  // pipeline never produces.
  resumed.buses.dates = Object.keys(resumed.buses.sets).sort()
  writeIndex(r.root, resumed)
  const second = commitCheckpoint({ root: r.root, readDay: '2026-12-30', log: quiet })
  assert.equal(second.committed, true, 'the second checkpoint is pushed')

  const afterSecond = r.branchIndex()
  assert.deepEqual(afterSecond.buses.dates, ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30'], 'the first read\'s day survives the second write')
  assert.deepEqual(afterSecond.trains.dates, ['2026-12-27', '2026-12-28'], 'and so do the trains')
  assert.equal(afterSecond.buses.sets['2026-12-29'].rows, 345, 'the earlier day keeps its own numbers')
})

test('a checkpoint whose keep throws is not pushed, and the branch keeps its last good state', () => {
  const r = repo()
  const before = r.head()
  writeIndex(r.root, document({ buses: { '2026-12-29': { rows: 345 } } }))
  const errors = []
  const result = commitCheckpoint({
    root: r.root,
    readDay: '2026-12-29',
    log: { log: () => {}, error: (line) => errors.push(line) },
    merge: () => { throw new Error('args is not defined') },
  })
  assert.equal(result.committed, false)
  assert.equal(result.reason, 'keep-failed')
  assert.match(errors.join('\n'), /args is not defined/, 'the reason the keep failed is in the log, not swallowed')
  assert.match(errors.join('\n'), /^::error::/m, 'and it is an error annotation, so the run goes red instead of quietly green')
  assert.equal(r.head(), before, 'nothing reached the branch')
})

test('a checkpoint that would drop a day main publishes is refused before the push', () => {
  const r = repo()
  const before = r.head()
  writeIndex(r.root, document({ buses: { '2026-12-29': { rows: 345 } } }))
  const errors = []
  const result = commitCheckpoint({
    root: r.root,
    readDay: '2026-12-29',
    log: { log: () => {}, error: (line) => errors.push(line) },
    // A keep that reports success and changes nothing: exactly what a silently broken keep looks like.
    merge: () => ({ added: [], restored: [] }),
  })
  assert.equal(result.committed, false)
  assert.equal(result.reason, 'drops-day')
  assert.match(errors.join('\n'), /buses 2026-12-27/, 'the day it would have lost is named')
  assert.match(errors.join('\n'), /trains 2026-12-27/, 'and so is a train day')
  assert.equal(r.head(), before, 'nothing reached the branch')
  assert.doesNotThrow(() => r.git('diff', '--cached', '--quiet'), 'the refused checkpoint leaves nothing staged for the next attempt')
})

test('a checkpoint with no day to read is refused: it cannot tell its own day from main\'s', () => {
  const r = repo()
  const before = r.head()
  const errors = []
  const result = commitCheckpoint({ root: r.root, log: { log: () => {}, error: (line) => errors.push(line) } })
  assert.equal(result.committed, false)
  assert.equal(result.reason, 'no-read-day')
  assert.match(errors.join('\n'), /no day to read/)
  assert.equal(r.head(), before)
})

test('the caller passes the day the read is for, not an identifier that does not exist', () => {
  const source = readFileSync(new URL('../scripts/refresh-transport-prices.mjs', import.meta.url), 'utf8')
  assert.match(source, /commitCheckpointOnBranch\(\{\s*root,\s*readDay:\s*date\s*\}\)/, 'the checkpoint is given `date`')
  assert.doesNotMatch(source, /readDay:\s*args\./, 'and never `args.something`: that ReferenceError was swallowed for an hour')
})

test('the publish guard stops a snapshot that drops a day, and passes one that keeps them all', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'rafeeq-publish-'))
  const mainPath = path.join(dir, 'main.json')
  const keepPath = path.join(dir, 'keep.json')
  const dropPath = path.join(dir, 'drop.json')
  writeFileSync(mainPath, JSON.stringify(MAIN))
  const keep = JSON.parse(JSON.stringify(MAIN))
  keep.buses.sets['2026-12-29'] = { rows: 345 }
  writeFileSync(keepPath, JSON.stringify(keep))
  const drop = JSON.parse(JSON.stringify(keep))
  delete drop.trains.sets['2026-12-27']
  writeFileSync(dropPath, JSON.stringify(drop))

  const script = new URL('../scripts/publish-keeps-days.mjs', import.meta.url).pathname
  const ok = spawnSync(process.execPath, [script, '--main', mainPath, '--snapshot', keepPath], { encoding: 'utf8' })
  assert.equal(ok.status, 0, ok.stderr)
  assert.match(ok.stdout, /every day on main is in the snapshot \(4 checked\)/)

  const refused = spawnSync(process.execPath, [script, '--main', mainPath, '--snapshot', dropPath], { encoding: 'utf8' })
  assert.equal(refused.status, 1)
  assert.match(refused.stderr, /::error::the snapshot does not hold trains 2026-12-27/)
})

test('the two documents agree on what main publishes', () => {
  assert.equal(daysMainPublishes(MAIN).size, 4)
  assert.deepEqual(daysMissingFrom(MAIN, document({ buses: { '2026-12-29': 345 } })), ['buses 2026-12-27', 'buses 2026-12-28', 'trains 2026-12-27', 'trains 2026-12-28'])
})

// 29 Dec 2026: the checkpoint kept main's days and left the header that names them blank. The read's own shape has no
// train set, so the scalars were written as `""` before the merge put the train days back, and the gate refused the
// day for `meta.sets.trains.travelDate is missing` - the exact message the branch carried. Measured on the branch:
// `travelDateTrains` went from `2026-12-28` at 1b619ff5 to `""` at 41db71e2 while `trainsByDate` still held both days.
const trainSet = (day, fetchedAt) => ({ travelDate: day, fetchedAt, fetchedFrom: fetchedAt, fetchedTo: fetchedAt, rows: 100, files: [{ origin: 'القاهرة', name: `train-${day}.json`, rows: 100, sha256: 'a'.repeat(64) }] })

test('a blank header is filled from the days the merge put back, and a valid one is left alone', () => {
  const main = {
    buses: { sets: { '2026-12-27': { travelDate: '2026-12-27', rows: 900 }, '2026-12-28': { travelDate: '2026-12-28', rows: 996 } }, dates: ['2026-12-27', '2026-12-28'] },
    trains: { sets: { '2026-12-27': trainSet('2026-12-27', '2026-12-26'), '2026-12-28': trainSet('2026-12-28', '2026-12-27') }, dates: ['2026-12-27', '2026-12-28'] },
    meta: { travelDateTrains: '2026-12-28', fetchedAtTrains: '2026-12-27', sets: { trainsByDate: { '2026-12-27': trainSet('2026-12-27', '2026-12-26'), '2026-12-28': trainSet('2026-12-28', '2026-12-27') }, busesByDate: {} } },
  }
  const snapshot = {
    buses: { sets: { '2026-12-29': { travelDate: '2026-12-29', rows: 307 } }, dates: ['2026-12-29'] },
    trains: { sets: {}, dates: [] },
    meta: { travelDateTrains: '', fetchedAtTrains: '', travelDateBuses: '2026-12-29', sets: { trains: { travelDate: '', fetchedAt: '', fetchedFrom: '', fetchedTo: '' }, trainsByDate: {}, busesByDate: { '2026-12-29': { travelDate: '2026-12-29', rows: 307 } }, buses: { travelDate: '2026-12-29', fetchedAt: '2026-12-29' } } },
  }
  const { index } = mergeDays(main, snapshot, { readDay: '2026-12-29' })
  assert.equal(index.meta.sets.trains.travelDate, '2026-12-28', 'the header names the newest train day the document holds')
  assert.equal(index.meta.sets.trains.fetchedAt, '2026-12-27', 'with that day own read time, not an invented one')
  assert.equal(index.meta.travelDateTrains, '2026-12-28', 'and the scalar that opens the section agrees with it')
  assert.equal(index.meta.fetchedAtTrains, '2026-12-27')
  assert.equal(index.meta.sets.buses.travelDate, '2026-12-29', 'the bus header was valid and stays on the day that was read')

  const valid = JSON.parse(JSON.stringify(snapshot))
  valid.meta.sets.trainsByDate = { '2026-12-27': trainSet('2026-12-27', '2026-12-26') }
  valid.meta.travelDateTrains = '2026-12-27'
  valid.meta.sets.trains = { travelDate: '2026-12-27', fetchedAt: '2026-12-26' }
  const second = mergeDays(main, valid, { readDay: '2026-12-29' }).index
  assert.equal(second.meta.sets.trains.travelDate, '2026-12-27', 'a header naming a day the document still holds is never overwritten')
})
