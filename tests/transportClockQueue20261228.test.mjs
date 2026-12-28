// 28 Dec 2026: the first transport clock decided from the hour, so a tick that arrived late only complained, and the day
// it complained about was never read by it. The clock now decides from the published data: it lists the days still owed
// and reads the earliest one by name. The horizon is one day, on purpose: no read has ever been made for D+2, and a read
// for a day the source does not publish yet costs ninety minutes and can publish an empty day.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import path from 'node:path'

const clock = readFileSync('.github/workflows/transport-clock.yml', 'utf8')
const daily = readFileSync('.github/workflows/transport-daily.yml', 'utf8')

test('the horizon is one day and says why', () => {
  assert.match(clock, /const HORIZON = Number\(process\.env\.TRANSPORT_HORIZON \|\| 1\)/)
  assert.ok(!/TRANSPORT_HORIZON \|\| 3/.test(clock), 'the horizon must not default to three days')
  assert.match(clock, /no read has ever been\s*\n?\s*\/\/ made for D\+2|no read has ever been/, 'the reason must be in the file')
})

test('the clock reads the earliest owed day and names it in the dispatch', () => {
  assert.match(clock, /const owed = \[\]/)
  assert.match(clock, /const first = owed\[0\] \|\| null/, 'the earliest owed day is the one to read')
  assert.match(clock, /gh workflow run transport-daily\.yml[^\n]*-f date='\$\{\{ steps\.decide\.outputs\.day \}\}'/)
})

test('the alarm comes after the dispatch, never instead of it', () => {
  const decide = clock.indexOf('id: decide')
  const dispatch = clock.indexOf('Read the day that is owed')
  const alarm = clock.indexOf('Say which day is late')
  assert.ok(decide > -1 && dispatch > -1 && alarm > -1)
  assert.ok(dispatch > decide, 'the dispatch must follow the decision')
  assert.ok(alarm > dispatch, 'the red alarm must follow the dispatch, so a late day is still read')
})

test('transport-daily records the days that never arrived before the gate', () => {
  const step = daily.indexOf('Record the days that never arrived')
  const gate = daily.indexOf('Check the snapshot before anything is published')
  assert.ok(step > -1, 'the missed-days step is missing')
  assert.ok(gate > step, 'it must run before the gate so the gate checks the file that is published')
  assert.match(daily.slice(step, step + 900), /mark-missed-days\.mjs --write/)
})

test('missed days are append-only, only past days, only after the first published day, and idempotent', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'missed-'))
  const file = path.join(dir, 'index.json')
  const index = {
    meta: {
      firstPublishedDay: '2026-12-25',
      missedDays: ['2026-12-25'],
      sets: { busesByDate: { '2026-12-27': { rows: 615 }, '2026-12-28': { rows: 992 } }, trainsByDate: {} },
    },
    buses: { dates: ['2026-12-27', '2026-12-28'] },
    trains: { dates: [] },
  }
  writeFileSync(file, JSON.stringify(index))
  const run = () => JSON.parse(execFileSync('node', ['scripts/mark-missed-days.mjs', '--file', file, '--write'], { encoding: 'utf8' }).trim().split('\n').pop())
  const first = run()
  assert.deepEqual(first.added, ['2026-12-26'], 'the day between the first published day and the served ones is missed')
  const written = JSON.parse(readFileSync(file, 'utf8'))
  assert.deepEqual(written.meta.missedDays, ['2026-12-25', '2026-12-26'], 'append-only: the earlier entry stays and the new one is added after it')
  const second = run()
  assert.deepEqual(second.added, [], 'a second run adds nothing')
  assert.equal(second.changed, false, 'and writes nothing')
  assert.ok(!written.meta.missedDays.includes('2026-12-28'), 'a served day is never missed')
  assert.ok(!written.meta.missedDays.includes('2026-12-29'), 'a day still ahead is pending, not missed')
})
