// A checkpoint never drops a day that only transport-data holds (30 Dec 2026: the finished read of 2026-12-31 was
// force-pushed away by the first checkpoint of the run for 2026-12-30). See scripts/keep-branch-days.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { commitCheckpoint } from '../scripts/checkpointCommit.mjs'
import { daysOnlyOnBranch, keepBranchDays } from '../scripts/keep-branch-days.mjs'

const INDEX = 'public/data/transport-prices.index.json'
const BUS = 'public/data/transportPrices/bus'
const quiet = { log: () => {}, error: () => {} }

const doc = (buses) => ({
  buses: { sets: buses, dates: Object.keys(buses).sort(), total: 0 },
  trains: { sets: {}, dates: [], total: 0 },
  meta: { sets: { busesByDate: Object.fromEntries(Object.keys(buses).map((d) => [d, { travelDate: d }])), trainsByDate: {} } },
})
const set = (rows, file) => ({ rows, origins: [{ name: 'x', file }] })

function repo() {
  const base = mkdtempSync(path.join(os.tmpdir(), 'rafeeq-keep-'))
  const root = path.join(base, 'repo')
  const bare = path.join(base, 'remote.git')
  mkdirSync(path.join(root, BUS), { recursive: true })
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
  const write = (index, files) => {
    writeFileSync(path.join(root, INDEX), JSON.stringify(index, null, 1) + '\n')
    for (const f of files) writeFileSync(path.join(root, BUS, f), `{"file":"${f}"}\n`)
  }
  execFileSync('git', ['init', '--bare', '-q', bare])
  git('init', '-q', '.')
  git('config', 'user.name', 'test')
  git('config', 'user.email', 'test@example.invalid')
  git('remote', 'add', 'origin', bare)
  write(doc({ '2098-12-29': set(307, 'bus-1229-a.json') }), ['bus-1229-a.json'])
  git('add', '-A')
  git('commit', '-q', '-m', 'main')
  git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  const main = git('rev-parse', 'HEAD').trim()
  // The read of the 31st, kept on the branch because the 30th is not published yet.
  write(doc({ '2098-12-29': set(307, 'bus-1229-a.json'), '2098-12-31': set(679, 'bus-1231-a.json') }), ['bus-1231-a.json'])
  git('add', '-A')
  git('commit', '-q', '-m', 'the 31st')
  git('push', '-q', 'origin', 'HEAD:refs/heads/transport-data')
  git('reset', '-q', '--hard', main)
  const onBranch = (file) => execFileSync('git', ['--git-dir', bare, 'show', `refs/heads/transport-data:${file}`], { encoding: 'utf8' })
  return { root, git, write, onBranch }
}

test('a run that starts from main for another day keeps the unpublished day and its files', () => {
  const r = repo()
  r.write(doc({ '2098-12-30': set(96, 'bus-1230-a.json') }), ['bus-1230-a.json'])
  assert.equal(commitCheckpoint({ root: r.root, readDay: '2098-12-30', log: quiet }).committed, true)
  const index = JSON.parse(r.onBranch(INDEX))
  assert.deepEqual(index.buses.dates, ['2098-12-29', '2098-12-30', '2098-12-31'])
  assert.equal(index.buses.sets['2098-12-31'].rows, 679)
  assert.equal(index.buses.sets['2098-12-30'].rows, 96, 'the day being read keeps its own rows')
  assert.equal(index.meta.sets.busesByDate['2098-12-31'].travelDate, '2098-12-31')
  assert.match(r.onBranch(`${BUS}/bus-1231-a.json`), /bus-1231-a/)

  // The working tree is what the run publishes: the kept day must not slip into it.
  assert.equal(existsSync(path.join(r.root, BUS, 'bus-1231-a.json')), false)
  assert.equal(JSON.parse(readFileSync(path.join(r.root, INDEX), 'utf8')).buses.sets['2098-12-31'], undefined)
})

test('a checkpoint that cannot keep the branch day is not pushed', () => {
  const r = repo()
  r.write(doc({ '2098-12-30': set(96, 'bus-1230-a.json') }), ['bus-1230-a.json'])
  const out = commitCheckpoint({ root: r.root, readDay: '2098-12-30', log: quiet, keepBranch: () => { throw new Error('offline') } })
  assert.deepEqual([out.committed, out.reason], [false, 'keep-branch-failed'])
  assert.equal(JSON.parse(r.onBranch(INDEX)).buses.sets['2098-12-31'].rows, 679)
})

test('a day that has passed, or that this run holds itself, is left alone', () => {
  const branch = doc({ '2098-12-28': set(1, 'a'), '2098-12-30': set(1, 'b'), '2098-12-31': set(1, 'c') })
  assert.deepEqual(daysOnlyOnBranch(branch, doc({ '2098-12-30': set(9, 'b') }), '2098-12-30'), ['buses 2098-12-31'])
  const r = repo()
  assert.deepEqual(keepBranchDays({ root: r.root, today: '2099-01-01' }).kept, [])
})

test('every commit the daily run builds on transport-data asks for it', () => {
  const yml = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const commits = yml.split('git read-tree origin/transport-data').slice(1)
  assert.ok(commits.length >= 2)
  for (const part of commits) assert.ok(part.indexOf('node scripts/keep-branch-days.mjs') > 0 && part.indexOf('node scripts/keep-branch-days.mjs') < part.indexOf('git write-tree'))
})
