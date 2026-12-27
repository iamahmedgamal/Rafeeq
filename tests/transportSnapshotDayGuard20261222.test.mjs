import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { travelDayProblems } from '../scripts/travelDayGuard.mjs'

// The bus scalar had both guards and the train scalar had none, so an index that held today and named tomorrow for
// trains passed the check green - the same shape as the defect that lost 21-22 December (Ahmed, 22 Dec 2026).
test('the guard names the two things that must be true, for both kinds', () => {
  const held = { heldBusDays: ['2026-12-22', '2026-12-23'], heldTrainDays: ['2026-12-22', '2026-12-23'], today: '2026-12-22' }
  assert.deepEqual(travelDayProblems({ ...held, defaultBusDay: '2026-12-22', defaultTrainDay: '2026-12-22' }), [])
  const trainWrong = travelDayProblems({ ...held, defaultBusDay: '2026-12-22', defaultTrainDay: '2026-12-23' })
  assert.equal(trainWrong.length, 1)
  assert.match(trainWrong[0], /trains: the index holds today/)
  const busWrong = travelDayProblems({ ...held, defaultBusDay: '2026-12-23', defaultTrainDay: '2026-12-22' })
  assert.match(busWrong[0], /buses: the index holds today/)
  const unheld = travelDayProblems({ ...held, defaultBusDay: '2026-12-22', defaultTrainDay: '2026-12-30' })
  assert.match(unheld[0], /a day the index does not hold/)
})

test('a contradictory index makes the snapshot check exit red, not green', () => {
  const real = JSON.parse(readFileSync('public/data/transport-prices.index.json', 'utf8'))
  const days = Object.keys(real.meta.sets.trainsByDate).sort()
  const today = days[0]
  const other = days[days.length - 1]
  if (today === other) return // one day held: nothing to contradict
  const broken = JSON.parse(JSON.stringify(real))
  broken.meta.travelDateTrains = other
  broken.meta.travelDateBuses = today
  const dir = mkdtempSync(join(tmpdir(), 'snap-'))
  const file = join(dir, 'index.json')
  writeFileSync(file, JSON.stringify(broken))
  let code = 0
  let stderr = ''
  try {
    execFileSync('node', ['scripts/check-transport-snapshot.mjs'], { env: { ...process.env, TRANSPORT_INDEX: file }, stdio: 'pipe' })
  } catch (error) {
    code = error.status
    stderr = String(error.stderr || '')
  }
  assert.equal(code, 1, 'the check passed an index whose train default names another day than the buses default')
  // Which kind is named first depends on the day the check runs on: the guard reports the first contradiction it meets,
  // and after midnight the buses are the ones holding today. The rule is what is asserted - the check exits red and
  // says the default names a day other than today's own set - not which of the two kinds speaks first (23 Dec 2026).
  //
  // 27 Dec 2026: the contradiction this fixture builds is the bus header naming a day other than the one the section
  // opens on, and since the header is derived from the opening day in one place the snapshot check now reports that
  // first, before the day guard runs. The check is still red for the same reason; the sentence moved. The day guard's
  // own wording is covered by the test above, which calls it directly.
  assert.match(stderr, /(buses|trains): the index holds today|meta\.sets\.(buses|trains) names \d{4}-\d{2}-\d{2} while the (bus|train) section opens on \d{4}-\d{2}-\d{2}/)
})
