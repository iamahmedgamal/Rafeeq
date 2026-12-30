// A day does not go out ahead of one it follows.
//
// 29 Dec 2026: 2026-12-29 had never been published and a run was reading 2026-12-30. Publishing it would have left the
// site serving 27, 28, 30 with a hole where the day users were living in should be - the same defect as a day built
// from two read dates, wearing different clothes.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { firstGap, dayAfter } from '../scripts/publish-contiguity.mjs'

test('a gap before the day being published is named', () => {
  assert.equal(firstGap({ day: '2026-12-30', days: ['2026-12-27', '2026-12-28'] }), '2026-12-29')
})

test('an unbroken run publishes', () => {
  assert.equal(firstGap({ day: '2026-12-30', days: ['2026-12-27', '2026-12-28', '2026-12-29'] }), null)
})

test('the day being published is not itself the gap', () => {
  assert.equal(firstGap({ day: '2026-12-29', days: ['2026-12-27', '2026-12-28'] }), null)
})

test('the month and year edges are stepped over, not skipped', () => {
  assert.equal(dayAfter('2026-12-31'), '2027-01-01')
  assert.equal(dayAfter('2028-02-28'), '2028-02-29')
  assert.equal(firstGap({ day: '2027-01-02', days: ['2026-12-31', '2027-01-01'] }), null)
  assert.equal(firstGap({ day: '2027-01-02', days: ['2026-12-31'] }), '2027-01-01')
})

test('an empty index is not a gap: the first day may be any day', () => {
  assert.equal(firstGap({ day: '2026-12-29', days: [] }), null)
})

// 30 Dec 2026: the 30th was never read for the buses. Once it was over, nothing could fill it, and the rule above would
// have refused the 31st, the 1st and every day after them.
test('a missing day that is already over does not hold back the days after it', () => {
  const days = ['2026-12-27', '2026-12-28', '2026-12-29']
  assert.equal(firstGap({ day: '2026-12-31', days, today: '2026-12-30' }), '2026-12-30', 'today is still owed')
  assert.equal(firstGap({ day: '2026-12-31', days, today: '2026-12-31' }), null, 'yesterday is not')
  assert.equal(firstGap({ day: '2027-01-02', days: [...days, '2026-12-31'], today: '2026-12-31' }), '2027-01-01', 'a day ahead still is')
})

test('the command line applies the same day in Cairo', () => {
  const dir = mkdtempSync(join(tmpdir(), 'contiguity-'))
  const file = join(dir, 'index.json')
  writeFileSync(file, JSON.stringify({ buses: { sets: { '2026-12-28': {}, '2026-12-29': {} } } }))
  const run = (today) => spawnSync(process.execPath, ['scripts/publish-contiguity.mjs', '--day', '2026-12-31', '--today', today, '--index', file, '--snapshot', file], { encoding: 'utf8' })
  assert.equal(run('2026-12-30').status, 1)
  assert.match(run('2026-12-30').stderr, /2026-12-30 is missing/)
  assert.equal(run('2026-12-31').status, 0)
})

test('the publish step refuses before it pushes', () => {
  const yml = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const publish = yml.slice(yml.indexOf('- name: Publish to main'))
  const check = publish.indexOf('publish-contiguity.mjs')
  const push = publish.indexOf('git push origin HEAD:main')
  assert.ok(check > -1, 'the contiguity check runs in the publish step')
  assert.ok(push === -1 || check < push, 'and before the push')
})

// The merge that keeps main's days has to bring their chunk files too.
//
// 29 Dec 2026, run 52438453400: the checkpoint had pruned 27 and 28 (published days), the publish step put their index
// entries back from main, and the snapshot re-check refused the publish with 262 problems - every bus-1227-*.json
// "does not parse" because the file was not in the tree. An index that names files nobody has is worse than a gap.
import { filesOfDays } from '../scripts/merge-main-days.mjs'

test('the files of a day that came back are named with their paths', () => {
  const index = {
    buses: { sets: { '2026-12-27': { origins: [{ file: 'bus-1227-go-bus-01.json' }, { file: 'bus-1227-blue-bus-01.json' }] } } },
    trains: { sets: { '2026-12-27': { files: [{ name: 'train-1227-01.json' }] } } },
  }
  const files = filesOfDays(index, ['buses 2026-12-27', 'trains 2026-12-27'])
  assert.deepEqual(files, [
    'public/data/transportPrices/bus/bus-1227-blue-bus-01.json',
    'public/data/transportPrices/bus/bus-1227-go-bus-01.json',
    'public/data/transportPrices/train/train-1227-01.json',
  ])
})

test('a day the index does not carry names no files', () => {
  assert.deepEqual(filesOfDays({ buses: { sets: {} } }, ['buses 2026-12-27']), [])
})

test('the publish step checks those files out of main before the re-check', () => {
  const yml = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const publish = yml.slice(yml.indexOf('- name: Publish to main'))
  const merge = publish.indexOf('merge-main-days.mjs')
  const restore = publish.indexOf('git checkout origin/main --')
  const recheck = publish.indexOf('check-transport-snapshot.mjs')
  assert.ok(merge > -1 && restore > merge, 'the files come back right after the merge')
  assert.ok(recheck === -1 || restore < recheck, 'and before the snapshot is checked again')
})

// A failure without a reason is worse than a failure.
//
// 29 Dec 2026: `transport-open-day` run 52438456242 failed and the run page carried no annotation at all - the check
// printed its reasons to stderr and exited 1, so the Actions tab showed a red step with nothing in it.
test('the snapshot check announces each reason as an annotation', () => {
  const src = readFileSync(new URL('../scripts/check-transport-snapshot.mjs', import.meta.url), 'utf8')
  assert.match(src, /::error title=transport snapshot::\$\{problem\}/)
  assert.match(src, /::error title=transport day::\$\{line\}/)
  assert.match(src, /and \$\{problems\.length - 20\} more problems/, 'a 262-problem day is capped, not silent')
})
