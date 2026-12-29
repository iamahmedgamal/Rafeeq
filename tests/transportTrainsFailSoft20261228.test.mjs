// 28 Dec 2026: the trains step sat for 24 minutes on run 52314713390 and, because it runs before the buses, the bus day
// was never read at all. main's ruling the same evening:
//   «(ب) — `continue-on-error` على القطرات … بس اليوم مايتعلّمش «كامل» غير لما القطرين والباصات يخلصوا الاتنين.
//    غياب ملف القطرات = اليوم ناقص … والفشل يتسجل في عدّاد المحاولة … لو الملف غايب، الحالة `missing` مش `empty`.»
// and the measured reason it is slow and not hung: ENR answered one pair in 11.5 s (HTTP 200, 293,662 bytes) and the
// 28th carried 1,243 pairs, so 20 workers is ~12 minutes nominal and more than 24 on a slow night.
//
// What this file holds: a failed train read costs the trains and never the day, the absence is written down as
// `missing` (a different sentence from `empty`), the attempt record carries it, and the pre-publish gate refuses to
// publish that day as whole.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname
const MERGE = path.join(ROOT, 'scripts/merge-train-set.mjs')
const ATTEMPTS = path.join(ROOT, 'scripts/track-read-attempts.mjs')
const CHECK = path.join(ROOT, 'scripts/check-transport-snapshot.mjs')
const DAY = '2026-12-29'

const emptyIndex = () => ({
  buses: { dates: [], total: 0, origins: [] },
  trains: { dates: [], total: 0 },
  meta: { sets: { busesByDate: {}, trainsByDate: {} }, busesBaseline: { origins: [] } },
})

const tree = (index) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'trains-soft-'))
  mkdirSync(path.join(dir, 'public/data/transportPrices/bus'), { recursive: true })
  mkdirSync(path.join(dir, 'public/data/transportPrices/train'), { recursive: true })
  const file = path.join(dir, 'public/data/transport-prices.index.json')
  writeFileSync(file, JSON.stringify(index, null, 1))
  return { dir, file }
}

const run = (args, opts = {}) => {
  try {
    const out = execFileSync('node', args, { encoding: 'utf8', stdio: 'pipe', ...opts })
    return { code: 0, out, err: '' }
  } catch (error) {
    return { code: error.status, out: String(error.stdout || ''), err: String(error.stderr || '') }
  }
}

test('a missing train set is recorded as missing, not merged as an empty set', () => {
  const { dir, file } = tree(emptyIndex())
  // --today is the day the read ran, and it is the day BEFORE the travel date on purpose: ENR only answers travel dates
  // that have not begun, so a train read is for tomorrow. A same-day read is the other state - `notApplicable`, which
  // its own test below covers (main, 29 Dec 2026).
  const { code, out } = run([MERGE, '--set-file', path.join(dir, 'no-such-set.json'), '--index', 'public/data/transport-prices.index.json', '--travel-date', DAY, '--today', '2026-12-28'], { cwd: dir })
  assert.equal(code, 0, 'a missing set no longer fails the step that runs before the buses')
  assert.equal(JSON.parse(out).trainRead, 'missing')
  const after = JSON.parse(readFileSync(file, 'utf8'))
  assert.equal(after.meta.trainReads[DAY].state, 'missing')
  assert.equal(after.meta.sets.trainsByDate[DAY], undefined, 'a day whose set was never written is not given a stub set')
  assert.ok(!JSON.stringify(after.meta.trainReads[DAY]).includes('"rows"'), 'missing is not a row count of zero')
  assert.equal(after.trains.total, 0, 'nothing anywhere claims a train count for a read that never finished')
})

test('a missing set with no day named is still refused: an unnamed day cannot be recorded', () => {
  const { dir } = tree(emptyIndex())
  const { code, err } = run([MERGE, '--set-file', path.join(dir, 'no-such-set.json'), '--index', 'public/data/transport-prices.index.json'], { cwd: dir })
  assert.notEqual(code, 0)
  assert.match(err, /no --travel-date names the day/)
})

test('the pre-publish gate refuses a day with no train set, and names the day', () => {
  const { dir, file } = tree(emptyIndex())
  const { code, err } = run([CHECK, '--require-trains', DAY], { cwd: dir, env: { ...process.env, TRANSPORT_INDEX: file } })
  assert.notEqual(code, 0)
  assert.match(err, new RegExp(`the day ${DAY} has no train set`))
  assert.match(err, /not published whole/)
})

test('the same index without the flag does not raise the train rule: it is the pipeline that asks for it', () => {
  const { dir, file } = tree(emptyIndex())
  const { err } = run([CHECK], { cwd: dir, env: { ...process.env, TRANSPORT_INDEX: file } })
  assert.ok(!err.includes('has no train set'), 'the manual gate keeps the rules the snapshot was checked under')
})

test('the gate refuses a day the read itself recorded as missing, even when a set exists', () => {
  const index = emptyIndex()
  index.meta.sets.trainsByDate[DAY] = { travelDate: DAY, rows: 0, files: [], complete: true }
  index.meta.trainReads = { [DAY]: { state: 'missing', at: '2026-12-28T14:25:00.000Z' } }
  const { dir, file } = tree(index)
  const { code, err } = run([CHECK, '--require-trains', DAY], { cwd: dir, env: { ...process.env, TRANSPORT_INDEX: file } })
  assert.notEqual(code, 0)
  assert.match(err, /recorded as missing/)
})

test('a bus day read whole is still not complete when the train read failed', () => {
  const index = emptyIndex()
  index.buses = { dates: [DAY], total: 414, origins: [{ origin: 'نزهة' }] }
  index.meta.busesBaseline = { origins: ['نزهة'] }
  index.meta.sets.busesByDate[DAY] = { rows: 414, complete: true, origins: [{ origin: 'نزهة' }] }
  const { dir, file } = tree(index)
  const { code, out } = run([ATTEMPTS, '--file', 'public/data/transport-prices.index.json', '--day', DAY, '--trains-state', 'missing', '--write'], { cwd: dir })
  assert.equal(code, 0)
  assert.equal(JSON.parse(out).trains, 'missing')
  const record = JSON.parse(readFileSync(file, 'utf8')).meta.readAttempts[DAY]
  assert.equal(record.trains.state, 'missing', 'the failure is written beside the count, not left as silence')
  assert.equal(record.complete, false, 'both halves or the day is not whole')
  assert.equal(record.rows, 414, 'the bus rows it did read are still its own count')
})

test('a run that never asked for trains does not claim they are missing', () => {
  const index = emptyIndex()
  index.meta.sets.busesByDate[DAY] = { rows: 414, complete: true, origins: [] }
  const { dir, file } = tree(index)
  run([ATTEMPTS, '--file', 'public/data/transport-prices.index.json', '--day', DAY, '--write'], { cwd: dir })
  const record = JSON.parse(readFileSync(file, 'utf8')).meta.readAttempts[DAY]
  assert.equal(record.trains, undefined)
  assert.equal(record.complete, true, 'an operator-filtered repair is judged on the half it was asked to read')
})

test('the workflow lets a failed train read pass to the buses, and carries its state to the count and the gate', () => {
  const workflow = readFileSync(path.join(ROOT, '.github/workflows/transport-daily.yml'), 'utf8')
  const trains = workflow.slice(workflow.indexOf('- name: Read the trains for tomorrow'))
  const trainsStep = trains.slice(0, trains.indexOf('- name: The day'))
  assert.match(trainsStep, /id: trains/)
  assert.match(trainsStep, /continue-on-error: true/, 'a slow source must not stop the buses in the same run')
  assert.match(trainsStep, /timeout-minutes: 30/, 'and it still has its own ceiling')
  const attempts = workflow.slice(workflow.indexOf('node scripts/track-read-attempts.mjs'))
  assert.match(attempts.slice(0, 400), /--trains-state/, 'the count is told what the train read did')
  const gate = workflow.slice(workflow.indexOf('node scripts/check-transport-snapshot.mjs --against HEAD'))
  assert.match(gate.slice(0, 400), /--require-trains/, 'and the publish gate is told which day it is judging')
})

test('a train read that ran out of its own time still keeps what the merge wrote', () => {
  // 28 Dec 2026, run 52332122203: the read step spent its whole 30 minutes and was killed, so it wrote no set. Its
  // `conclusion` reads success because of `continue-on-error`; its `outcome` is `failure`. The commit below used to be
  // conditioned on `steps.trains.outcome == 'success'`, so it skipped in exactly the case it exists for, and the
  // `missing` marker the merge had just written to the index died with the runner. A retry then inherited a tree whose
  // train files existed with nothing pointing at them.
  const workflow = readFileSync(path.join(ROOT, '.github/workflows/transport-daily.yml'), 'utf8')
  const at = workflow.indexOf('- name: Keep the train set whatever the reads did')
  assert.ok(at > -1, 'the train set has its own commit step')
  const step = workflow.slice(at, workflow.indexOf('- name: Count the attempt', at))
  const condition = step.split('\n').find((line) => /^\s*if:/.test(line))
  assert.equal(condition.trim(), 'if: always()', 'it runs whatever either read reported, because both states are worth keeping')
  assert.ok(!condition.includes('steps.trains.outcome'), 'a read that failed after writing is not a read to throw away')
  assert.ok(!condition.includes('steps.check.outcome'), 'and it does not wait for the gate the failed bus half blocks')
  assert.match(step, /git add public\/data\/transportPrices\/train public\/data\/transport-prices\.index\.json/,
    'it carries the train files and the index entry the merge wrote, including the missing marker')
  assert.match(step, /refs\/heads\/transport-data/, 'to the checkpoint branch, not to main')
  const busCommit = workflow.indexOf('- name: Commit the snapshot to the transport-data branch')
  assert.ok(at < busCommit, 'it runs before the snapshot commit, which only a green gate reaches')
})

test('a checkpoint commit is built on the branch and never force-pushes this run\'s whole tree', () => {
  // 28 Dec 2026, run 52324535503: `git push --force origin HEAD:refs/heads/transport-data` was rejected with
  // «refusing to allow a GitHub App to create or update workflow .github/workflows/transport-daily.yml without
  // `workflows` permission», because main's workflow file had moved on and the tree carried it. A data checkpoint has no
  // business writing workflows, so every commit that lands on transport-data is built from that branch's own tree.
  const workflow = readFileSync(path.join(ROOT, '.github/workflows/transport-daily.yml'), 'utf8')
  assert.ok(!/git push --force origin HEAD:refs\/heads\/transport-data/.test(workflow), 'no force push of the run tree')
  for (const anchor of ['- name: Keep the train set whatever the reads did', '- name: Commit the snapshot to the transport-data branch']) {
    const at = workflow.indexOf(anchor)
    const step = workflow.slice(at, workflow.indexOf('- name:', at + 10))
    assert.match(step, /git read-tree origin\/transport-data/, `${anchor} starts from the branch's own tree`)
    assert.match(step, /git commit-tree "\$tree" -p origin\/transport-data/, `${anchor} commits on top of the branch`)
    assert.match(step, /git push origin "\$commit:refs\/heads\/transport-data"/, `${anchor} pushes that commit`)
  }
})

test('a read the gate refused is still checkpointed, and main is still the gate\'s decision', () => {
  // 28 Dec 2026, run 52345020771: the gate refused a short day, and the 157 bus rows the run had read were never
  // committed - the train half had its own commit and was saved, the bus half had none and was lost. Main's rule the
  // same evening: «القراءة اللي حصلت تتحفظ دايمًا، والقرار إنها تنشر ولا لأ يفضل على main لوحده».
  const workflow = readFileSync(path.join(ROOT, '.github/workflows/transport-daily.yml'), 'utf8')
  const at = workflow.indexOf('- name: Commit the snapshot to the transport-data branch')
  const step = workflow.slice(at, workflow.indexOf('- name: Publish to main', at))
  const condition = step.split('\n').find((line) => /^\s*if:/.test(line))
  assert.equal(condition.trim(), 'if: always()', 'the read is kept whatever the gate said')
  assert.ok(!condition.includes('steps.check.outcome'), 'the gate decides publishing, not keeping')
  assert.match(step, /if \[ "\$CHECK" = "success" \]/, 'the green path keeps the bundle and the fixture with the index')
  // 29 Dec 2026: the read also writes public/data/transport-read-state.json (the attempt counter and the missing
  // origins), so the red path carries it too. The rule this asserts is unchanged: what the read wrote is kept, and
  // what a publish derives is not.
  const redLine = step.split('\n').find((line) => line.includes('paths="public/data/transport-prices.index.json public/data/transportPrices public/data/transport-read-state.json"'))
  assert.ok(redLine, 'the red path names the paths the read itself wrote')
  assert.ok(!redLine.includes('src/data'), 'no bundle copy is committed from a red gate')
  assert.ok(!redLine.includes('tests/fixtures'), 'and no fixture generated from a day the gate refused')
  const publish = workflow.slice(workflow.indexOf('- name: Publish to main'))
  const publishCondition = publish.split('\n').find((line) => /^\s*if:/.test(line))
  assert.match(publishCondition, /steps\.check\.outcome == 'success'/, 'publishing still needs the gate')
  assert.match(publishCondition, /steps\.snapshot\.outputs\.changed == 'true'/, 'and something to publish')
})

test('a failed re-read does not write missing over a set that is already merged', () => {
  // 29 Dec 2026: 2026-12-29 carried 39 train files and 14,204 rows with `state: merged`; a later read of the same day
  // produced no set and the merge wrote `missing` over it. The gate refuses a day recorded as missing even when its
  // set is complete, so a good train half became a day that could not publish (main: «يوم كامل وset مدمج مايتكتبش عليه
  // missing — الفشل يتسجل في lastAttempt والحالة تفضل merged»).
  const index = emptyIndex()
  index.trains.sets = { [DAY]: { travelDate: DAY, rows: 14204, files: [{ name: 'train-1229-01.json' }], complete: true } }
  index.meta.sets.trainsByDate[DAY] = index.trains.sets[DAY]
  index.meta.trainReads = { [DAY]: { state: 'merged', at: '2026-12-28T17:19:10.000Z', rows: 14204 } }
  const { dir, file } = tree(index)
  const { code, out } = run([MERGE, '--set-file', path.join(dir, 'no-such-set.json'), '--index', 'public/data/transport-prices.index.json', '--travel-date', DAY], { cwd: dir })
  assert.equal(code, 0)
  assert.equal(JSON.parse(out).trainRead, 'kept')
  const after = JSON.parse(readFileSync(file, 'utf8'))
  assert.equal(after.meta.trainReads[DAY].state, 'merged', 'the merged set is still merged')
  assert.equal(after.meta.trainReads[DAY].rows, 14204)
  assert.equal(after.meta.trainReads[DAY].lastAttempt.state, 'missing', 'and the failed attempt is written down')
  assert.ok(after.meta.trainReads[DAY].lastAttempt.at, 'with its time')
})

test('with nothing merged before, a missing set is still recorded as missing', () => {
  const { dir, file } = tree(emptyIndex())
  const { code, out } = run([MERGE, '--set-file', path.join(dir, 'no-such-set.json'), '--index', 'public/data/transport-prices.index.json', '--travel-date', DAY, '--today', '2026-12-28'], { cwd: dir })
  assert.equal(code, 0)
  assert.equal(JSON.parse(out).trainRead, 'missing')
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).meta.trainReads[DAY].state, 'missing')
})

test('a day read on its own day records the train half as not applicable, not as missing', () => {
  // 29 Dec 2026 (main): «القطارات دايماً تتقرا لبكرة … لو قراءة اليوم نفسه، القطارات مش شرط - لأنها مستحيلة مش لأنها
  // ناقصة». recipes/trains_set_from_enr.py refuses `travel_date <= pass_date`, so a train set for a day read on that day
  // could not exist at all. The record says so by name, and the gate stops demanding it.
  const { dir, file } = tree(emptyIndex())
  const { code, out } = run([MERGE, '--set-file', path.join(dir, 'no-such-set.json'), '--index', 'public/data/transport-prices.index.json', '--travel-date', DAY, '--today', DAY], { cwd: dir })
  assert.equal(code, 0)
  assert.equal(JSON.parse(out).trainRead, 'notApplicable')
  const after = JSON.parse(readFileSync(file, 'utf8'))
  assert.equal(after.meta.trainReads[DAY].state, 'notApplicable')
  assert.match(after.meta.trainReads[DAY].why, /ENR answers only travel dates after the day it is asked/)
  assert.equal(after.meta.sets.trainsByDate[DAY], undefined, 'and still no stub set')
})

test('the gate does not demand a train set for a day whose train half never applied', () => {
  const index = emptyIndex()
  index.meta.trainReads = { [DAY]: { state: 'notApplicable', at: '2026-12-29T06:00:00.000Z', why: 'same day' } }
  const { dir, file } = tree(index)
  const { err } = run([CHECK, '--require-trains', DAY], { cwd: dir, env: { ...process.env, TRANSPORT_INDEX: file } })
  assert.ok(!err.includes('has no train set'), 'a half that never applied is not a half that is missing')
  assert.ok(!err.includes('recorded as missing'))
})
