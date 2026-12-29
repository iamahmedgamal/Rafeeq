// 25 December 2026 (main): a day that came back short stayed short forever, because the read is always "tomorrow in
// Cairo" and nothing ever went back for it. 26 December was published at 538 rows over 66 origins and the next run
// would have read the 27th. These cases pin the recovery: short days are re-read, the number of them is bounded, the
// gate only fails on the day the run read, and the fallback reference is a real floor rather than a two-day window.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { planReadDays, chooseDay, describeDayChoice, MAX_EXTRA_DAYS, READ_ATTEMPTS_MAX } from '../scripts/readPlan.mjs'
import { busCompletenessProblems } from '../scripts/busCompleteness.mjs'
import { BUS_ASSETS_FLOOR } from '../scripts/dayBaseline.mjs'

const day = origins => ({ total: origins * 6, origins: Array.from({ length: origins }, (_, i) => ({ operator: 'op', origin: `o${i}`, rows: 6 })) })
const index = (sets, baseline) => ({ meta: baseline ? { busesBaseline: baseline } : {}, buses: { sets } })

test('a day short of the baseline assets is added to the read plan', () => {
  const idx = index({ '2026-12-25': day(100), '2026-12-26': day(66) }, { rows: 1424, assets: 100, day: '2026-12-24' })
  assert.deepEqual(planReadDays({ tomorrow: '2026-12-27', index: idx }), ['2026-12-27', '2026-12-26'])
})

test('a full day is not re-read, and the extras are capped at two, newest first', () => {
  const idx = index({
    '2026-12-25': day(100),
    '2026-12-26': day(66),
    '2026-12-24': day(70),
    '2026-12-23': day(60),
  }, { rows: 1424, assets: 100, day: '2026-12-22' })
  const planned = planReadDays({ tomorrow: '2026-12-27', index: idx })
  assert.equal(planned.length, 1 + MAX_EXTRA_DAYS)
  assert.deepEqual(planned, ['2026-12-27', '2026-12-26', '2026-12-24'], 'the newest short days first, the full one skipped')
})

test('with no stored baseline the floor is the station network (123), not the widest day in a two-day window', () => {
  assert.equal(BUS_ASSETS_FLOOR, 123)
  const idx = index({ '2026-12-25': day(89), '2026-12-26': day(66) })
  // 89 was the widest day in the window, and it is still short: the plan re-reads both.
  assert.deepEqual(planReadDays({ tomorrow: '2026-12-27', index: idx }), ['2026-12-27', '2026-12-26', '2026-12-25'])
})

test('the gate fails on the day this run read and warns about an older short day', () => {
  const sets = { '2026-12-26': { ...day(66), complete: false }, '2026-12-25': { ...day(89), complete: false } }
  const baseline = { rows: 1424, assets: 100, day: '2026-12-24' }
  const asReadDay = busCompletenessProblems(sets, { require: true, baseline, requireDay: '2026-12-26' })
  assert.equal(asReadDay.length, 2)
  const readDayLine = asReadDay.find(line => line.includes('2026-12-26'))
  const oldDayLine = asReadDay.find(line => line.includes('2026-12-25'))
  assert.ok(!readDayLine.startsWith('WARNING '), 'the day the run read must fail')
  assert.ok(oldDayLine.startsWith('WARNING '), 'an older short day is a warning even when a newer one fails')
  const asOldDay = busCompletenessProblems(sets, { require: true, baseline, requireDay: '2026-12-27' })
  assert.ok(asOldDay.every(line => line.startsWith('WARNING ')), 'a day this run did not read must not fail it')
})

// 29 Dec 2026 (main): «اليوم = أصغر تاريخ فى الطابور مش موجود فى الفهرس … شيل الشرط الغامض … قرار بلا أرقام = عيب».
// The old rule answered "the day just before tomorrow if its assets are below the target", a condition nobody could
// restate, and at 03:07Z on 29 Dec it sent a run to 2026-12-30 while 2026-12-29 had never been published at all. The
// choice is now the oldest day in the queue the published index does not carry, and it prints the numbers it used.
const published = (days) => ({ buses: { sets: Object.fromEntries(days.map((d) => [d, {}])) } })

test('the oldest day the published index does not carry is the one to read', () => {
  const pub = published(['2026-12-27', '2026-12-28'])
  assert.equal(chooseDay({ tomorrow: '2026-12-30', today: '2026-12-29', published: pub }), '2026-12-29')
})

test('a day the index carries is not chosen, whatever the checkpoint calls it', () => {
  const pub = published(['2026-12-27', '2026-12-28', '2026-12-29'])
  assert.equal(chooseDay({ tomorrow: '2026-12-30', today: '2026-12-29', published: pub }), '2026-12-30',
    'nothing in the queue is missing, so the ordinary read of tomorrow stands')
})

test('a gap further along the queue is still found when today is published', () => {
  const pub = published(['2026-12-27', '2026-12-28', '2026-12-29'])
  assert.equal(chooseDay({ tomorrow: '2026-12-30', today: '2026-12-29', published: pub, days: 3 }), '2026-12-30')
  const withTomorrow = published(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30'])
  assert.equal(chooseDay({ tomorrow: '2026-12-30', today: '2026-12-29', published: withTomorrow }), '2026-12-31',
    'the next missing day in the queue, not a hardcoded tomorrow')
})

test('no readable published index means tomorrow, not a blind guess', () => {
  assert.equal(chooseDay({ tomorrow: '2026-12-30', today: '2026-12-29', published: null }), '2026-12-30')
  assert.equal(chooseDay({ tomorrow: '2026-12-30', today: '2026-12-29', published: { buses: { sets: [] } } }), '2026-12-30')
})

test('the choice carries the numbers it was made on', () => {
  const pub = published(['2026-12-27', '2026-12-28'])
  const described = describeDayChoice({ tomorrow: '2026-12-30', today: '2026-12-29', published: pub, chosen: '2026-12-29' })
  assert.equal(described.chosen, '2026-12-29')
  assert.deepEqual(described.published, ['2026-12-27', '2026-12-28'])
  assert.deepEqual(described.horizon, ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'])
  assert.deepEqual(described.missing, described.horizon, 'every day in the queue is missing from this index')
})

test('a named day wins, and the choice is made before the resume step reads it', () => {
  const workflow = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const at = workflow.indexOf('- name: Which day this run is for')
  const step = workflow.slice(at, workflow.indexOf('- name: Resume from the last checkpoint', at))
  assert.match(step, /let travel = asked/, 'the date input is the first answer')
  assert.match(step, /if \(!travel\) \{/, 'the published index only decides when nothing was named')
  assert.match(step, /chooseDay\(\{ tomorrow, today: pass, published \}\)/, 'the oldest unpublished day, not tomorrow')
  assert.match(step, /readFileSync\('public\/data\/transport-prices\.index\.json'/, "the published index, from main's own tree")
  assert.match(step, /describeDayChoice/, 'and the numbers it was chosen on go into the log')
  assert.ok(at < workflow.indexOf('- name: Resume from the last checkpoint'), 'chosen before the resume step looks it up')
})

// 29 Dec 2026: the day choice printed a `::notice::` line to stdout, the step captures stdout into $GITHUB_OUTPUT, and
// the run died on "Invalid format" before it read anything. A notice belongs on stderr, where the log sees it and the
// output file does not.
test('the day choice is logged on stderr, not into the outputs file', () => {
  const workflow = readFileSync(new URL('../.github/workflows/transport-daily.yml', import.meta.url), 'utf8')
  const step = workflow.slice(workflow.indexOf('- name: Which day this run is for'), workflow.indexOf('- name: Resume from the last checkpoint'))
  assert.doesNotMatch(step, /console\.log\('::notice::day choice/, 'a notice on stdout is an invalid output')
  assert.match(step, /console\.error\('day choice '/)
})
