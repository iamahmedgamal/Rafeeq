import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

// The opening day moved at midnight, not at 02:30 with the daily read: the two scalars say which day each section opens
// on, and the rule is "today when the index holds today" (Ahmed, 22 Dec 2026). The step that moves them runs at 00:01
// Cairo, touches nothing but those fields, and must be safe to run twice.
const root = new URL('../', import.meta.url)
const read = p => fs.readFileSync(new URL(p, root), 'utf8')

test('the midnight step moves the two scalars, re-points the headers, and says what it changed', () => {
  const script = read('scripts/refresh-index-scalars.mjs')
  assert.match(script, /refreshIndexNotes/)
  // 26 Dec 2026, the web supplement: the step also re-points the compatibility headers at the day each section opens
  // (alignOpeningHeaders), which is the same day the two scalars name. The change detector widened with it, from the
  // four scalars to the whole document, because a header that moved is a change worth writing and reporting.
  assert.match(script, /alignOpeningHeaders\(index\)/)
  assert.match(script, /const changed = original !== JSON\.stringify\(index\)/)
  // No network, no fetch: the sets and their sha256 lines are never rewritten.
  assert.doesNotMatch(script, /fetch\(|https?:\/\//)
})

test('it is idempotent: a second run on the same file writes nothing', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rafeeq-open-day-'))
  const copy = path.join(dir, 'index.json')
  fs.copyFileSync(new URL('public/data/transport-prices.index.json', root), copy)
  const run = () => JSON.parse(execFileSync(process.execPath, [new URL('scripts/refresh-index-scalars.mjs', root).pathname, '--file', copy], { encoding: 'utf8' }))
  const first = run()
  const before = fs.readFileSync(copy, 'utf8')
  const second = run()
  assert.equal(second.changed, false, 'a second run must not write')
  assert.equal(fs.readFileSync(copy, 'utf8'), before)
  // Whatever the file held, each scalar now names a day the index actually carries: the opening day is chosen from the
  // sets, never invented.
  const idx = JSON.parse(fs.readFileSync(copy, 'utf8'))
  assert.ok(idx.buses.dates.includes(first.after.buses), 'travelDateBuses must be a day the index holds')
  assert.ok(Object.keys(idx.meta.sets.trainsByDate).includes(first.after.trains), 'travelDateTrains must be a day the index holds')
  fs.rmSync(dir, { recursive: true, force: true })
})

test('the workflow runs at 00:01 Cairo, under the transport lock, and publishes only the index', () => {
  const wf = read('.github/workflows/transport-open-day.yml')
  // 23 Dec 2026: this used to require the 22:01 UTC cron. The repo's scheduler delivers hours late, and the dispatch is
  // now made from outside at 22:35Z, so the cron is gone on purpose: a late run would race the on-time one.
  assert.doesNotMatch(wf, /^\s{2}schedule:/m, 'a schedule is back on a workflow that is dispatched on time')
  assert.match(wf, /workflow_dispatch:/, 'nothing can start it')
  assert.match(wf, /group: transport-refresh/)
  assert.match(wf, /node scripts\/refresh-index-scalars\.mjs/)
  assert.match(wf, /node scripts\/check-transport-snapshot\.mjs/)
  // 25 Dec 2026: the committed test fixture is generated from this same index, so it is staged with it. Ahmed's
  // instruction: «ولّد الفيكستشر واعمله كوميت في نفس الباتش اللي بيغيّر الإنдекс». The rule this line guards did not
  // change - the workflow still stages named files and never `git add -A`.
  assert.match(wf, /git add public\/data\/transport-prices\.index\.json tests\/fixtures\/transportSetDates\.json\n/)
  assert.match(wf, /node scripts\/gen-transport-set-dates\.mjs/, 'and regenerates it in the same step')
  assert.doesNotMatch(wf, /git add -A|git add \./)
})
