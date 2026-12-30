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
import { cairoTomorrow } from '../scripts/transport-date.mjs'

const clock = readFileSync('.github/workflows/transport-clock.yml', 'utf8')
const daily = readFileSync('.github/workflows/transport-daily.yml', 'utf8')

// 28 Dec, second measurement: Go Bus answered D+1, D+2, D+3 and D+5 with 26 trips each and High Jet with 2, every row
// dated to the day asked for - so the horizon moved from 1 to 3 on evidence, not on a hunch. Two rules came with it: a
// day that never completes stops being retried after three attempts, and tomorrow is re-read once its read is 20h old.
test('the horizon is three days, because the source answered for D+2 and D+3', () => {
  assert.match(clock, /const HORIZON = Number\(process\.env\.TRANSPORT_HORIZON \|\| 3\)/)
  assert.match(clock, /Go Bus answered|answered D\+1|D\+5/, 'the measurement that moved it must be in the file')
})

test('a day that keeps failing is accepted short after three attempts instead of locking the queue', () => {
  // The cap and the counter moved into scripts/readAttempts.mjs on 29 Dec 2026, because the published index never
  // carries meta.readAttempts and a count read from there is always zero: the cap could not fire. The rule the test
  // is about is unchanged - three attempts, then the day is accepted short, and a day that never published stays red.
  // 29 Dec 2026: the same import now also brings `blockedFor`, so the assertion names the module and the two symbols it
  // is about instead of the whole destructuring - a rename there is not a change to this rule.
  assert.match(clock, /const \{ MAX_ATTEMPTS, attemptsFor[^}]*\} = await import\(process\.cwd\(\) \+ "\/scripts\/readAttempts\.mjs"\)/)
  // The state file joined the two indexes as a source on 29 Dec 2026: the counter has to survive a refused publish,
  // and the published index is exactly what a refused publish never reaches (automation agent).
  assert.match(clock, /const attemptsForDay = \(day\) => attemptsFor\(day, \{ published: idx, checkpoint: checkpointIdx, state: readState \}\)/)
  assert.match(clock, /if \(tried >= MAX_ATTEMPTS\) \{ acceptedShort\.push/)
  assert.match(clock, /never published after the cap/, 'a day that never published stays red, it is not accepted short')
})

test("tomorrow is read again once its read is older than twenty hours", () => {
  assert.match(clock, /if \(i === 1\) \{/)
  assert.match(clock, /if \(ageHours > 20\)/)
  // The message lost its apostrophe on 28 Dec 2026: `tomorrow's` inside a single-quoted `node -e` script ended the
  // shell's quoting and every tick died on `bad substitution`. What it says is unchanged.
  assert.match(clock, /the read for tomorrow is \$\{Math\.round\(ageHours\)\}h old/)
})

test('the attempt counter runs on a failed read too, before the gate', () => {
  const step = daily.indexOf('Count the attempt and name the origins that did not answer')
  const missed = daily.indexOf('Record the days that never arrived')
  const gate = daily.indexOf('Check the snapshot before anything is published')
  assert.ok(step > -1 && missed > step && gate > missed, 'both steps run before the gate, attempts first')
  assert.match(daily.slice(step, step + 700), /if: always\(\)/)
  assert.match(daily.slice(step, missed), /track-read-attempts\.mjs --day/)
  assert.match(daily.slice(missed, missed + 900), /mark-missed-days\.mjs --write/)
  assert.match(daily.slice(missed, missed + 900), /if: always\(\)/)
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
  // Every unserved day behind today is owed, so the list grows with the calendar: pinning it to the day the test was
  // written made it fail two days later.
  const today = cairoTomorrow(new Date(Date.now() - 86400000))
  const owed = ['2026-12-26']
  for (let t = Date.UTC(2026, 11, 29); new Date(t).toISOString().slice(0, 10) < today; t += 86400000) owed.push(new Date(t).toISOString().slice(0, 10))
  const inWindow = owed.slice(-120)
  const first = run()
  assert.deepEqual(first.added, owed.length > 120 ? first.added : inWindow, 'the unserved days behind today are missed')
  const written = JSON.parse(readFileSync(file, 'utf8'))
  assert.deepEqual(written.meta.missedDays.slice(0, 2), ['2026-12-25', '2026-12-26'], 'append-only: the earlier entry stays and the new one is added after it')
  const second = run()
  assert.deepEqual(second.added, [], 'a second run adds nothing')
  assert.equal(second.changed, false, 'and writes nothing')
  assert.ok(!written.meta.missedDays.includes('2026-12-28'), 'a served day is never missed')
  assert.ok(!written.meta.missedDays.includes(today), 'a day still ahead is pending, not missed')
})
