// The high-latitude rule is only worth having if every place that prints or schedules a time goes through
// it. This pins the four places: the schedule loader, the notification scheduler, the adhan plan, and the
// screen with its four options and its warning.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = p => readFileSync(join(root, p), 'utf8')

test('the schedule loader runs every day through the chosen rule', () => {
  const schedule = read('src/utils/prayerSchedule.js')
  assert.match(schedule, /import \{ applyHighLatitudeToDays, readHighLatitudeRule \} from '\.\/highLatitude\.js'/)
  assert.match(schedule, /days = applyHighLatitudeToDays\(days, \{ latitude: location\.latitude, longitude: location\.longitude, rule: readHighLatitudeRule\(\)/)
})

test('a day whose times cannot be stood behind is never scheduled and never called to', () => {
  const prefs = read('src/utils/notificationPrefs.js')
  assert.match(prefs, /\.filter\(day=>!day\.timeWarning\)/)
  const plan = read('src/utils/adhanPlan.js')
  assert.match(plan, /if \(day\.timeWarning\) continue/)
})

test('the screen offers the four rules with a note and a source each, and shows the warning', () => {
  const worship = read('src/components/Worship.jsx')
  assert.match(worship, /HIGH_LATITUDE_RULES\.map\(rule=>/)
  assert.match(worship, /data-testid="prayer-high-latitude"/)
  assert.match(worship, /data-testid="prayer-time-warning"/)
  assert.match(worship, /بتوصي بيها \{rule\.source\}/)
  assert.match(worship, /saveHighLatitudeRule\(rule\.id\);setHlRule\(rule\.id\)/)
  // The rule is a dependency of the load: changing it has to recompute the times.
  assert.match(worship, /prayerResume, methodOverride, hlRule, asrSchool, prayerTable\]\)/)
})

test('the stored rule survives a restart, and an unknown value falls back to the seventh', async () => {
  const store = new Map()
  globalThis.localStorage = {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, value),
  }
  const { readHighLatitudeRule, saveHighLatitudeRule, HIGH_LATITUDE_KEY } = await import('../src/utils/highLatitude.js')
  assert.equal(readHighLatitudeRule(), 'seventh')
  assert.equal(saveHighLatitudeRule('angle'), 'angle')
  assert.equal(store.get(HIGH_LATITUDE_KEY), 'angle')
  assert.equal(readHighLatitudeRule(), 'angle')
  store.set(HIGH_LATITUDE_KEY, 'nonsense')
  assert.equal(readHighLatitudeRule(), 'seventh')
  delete globalThis.localStorage
})

test('a warned day prints no clock and no countdown, on the prayer screen and on home', () => {
  const worship = read('src/components/Worship.jsx')
  const home = read('src/components/HomeHub.jsx')
  // The warning says no time is claimed, so the rows must not print one and no countdown may run to a prayer
  // that has no confirmed minute.
  assert.match(worship, /const timesUsable = dayTimesUsable\(prayers\)/)
  assert.match(worship, /const nextPrayer = timesUsable \? dated\.next : null/)
  assert.match(worship, /const prayerProg = timesUsable \? dated\.progress : null/)
  // 19 Dec 2026: a dash where a time belongs is not information, so the grid is not drawn at all on a day the rule
  // cannot settle - the six cells and their «—» are gone, and one line says the times are not available. The question
  // this line asks is unchanged: a warned day prints no clock.
  assert.match(worship, /\{timesUsable \? \(\s*<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">/, 'the times render only when the day is usable')
  assert.match(worship, /data-testid="prayer-times-unavailable"/, 'and a day that is not usable says so in one line')
  assert.doesNotMatch(worship, /formatPrayerTime\(prayerToday\.timings\[k\],lang\):'—'/, 'no cell prints a dash where a time belongs')
  assert.match(home, /const np=dayTimesUsable\(pt\)\?dated\.next:null/)
})

test('changing the rule breaks the cached schedule instead of re-showing the old division', () => {
  const schedule = read('src/utils/prayerSchedule.js')
  // The snapshot is stamped with the rule that divided its days, the cache read compares it,
  // and the in-flight request key carries it: picking another rule recomputes, it does not
  // re-serve a calendar the previous rule already divided.
  assert.match(schedule, /highLatitudeRule: readHighLatitudeRule\(\)/)
  assert.match(schedule, /\(snapshot\.highLatitudeRule \|\| 'seventh'\) === readHighLatitudeRule\(\)/)
  assert.match(schedule, /location\.asrSchool \|\| '', readHighLatitudeRule\(\), prayerTableVersion\(\)\]\)/)
})
