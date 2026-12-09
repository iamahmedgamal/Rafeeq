import test from 'node:test'
import assert from 'node:assert/strict'

// What the native side is asked to fire when nobody opens the app. The plan is the whole contract between the web
// layer and the alarm scheduler, so it is built here and asserted without an Android side.

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} }
globalThis.window = { Capacitor: { isNativePlatform: () => false }, dispatchEvent: () => {} }

const { buildAdhanPlan, ADHAN_PLAN_VERSION } = await import('../src/utils/adhanPlan.js')

const timezone = 'Africa/Cairo'
const days = [
  { dateKey: '2026-12-10', timezone, timings: { Fajr: '05:08', Dhuhr: '11:49', Asr: '14:39', Maghrib: '16:57', Isha: '18:20' } },
  { dateKey: '2026-12-11', timezone, timings: { Fajr: '05:09', Dhuhr: '11:49', Asr: '14:39', Maghrib: '16:57', Isha: '18:21' } }
]
const now = new Date('2026-12-10T00:30:00+02:00')
const base = { prayers: { Fajr: 'adhan', Dhuhr: 'adhan', Asr: 'adhan', Maghrib: 'adhan', Isha: 'adhan' }, adhanStyle: 'voice', vibration: true }

test('a chosen adhan becomes one event per prayer, with the file the service plays', () => {
  const plan = buildAdhanPlan({ prefs: { ...base, adhanSound: 'ahmed_al_imadi' }, days, now })
  assert.equal(plan.v, ADHAN_PLAN_VERSION)
  assert.equal(plan.events.length, 10, 'five prayers over two days')
  for (const ev of plan.events) {
    assert.equal(ev.kind, 'adhan')
    assert.equal(ev.file, 'raw:ahmed_al_imadi')
    assert.equal(ev.seconds, 178)
    assert.match(ev.title, /^حان الآن موعد أذان /)
  }
  assert.equal(plan.events[0].title, 'حان الآن موعد أذان الفجر')
  assert.equal(plan.events[0].label, 'الفجر')
  assert.deepEqual([...plan.events].sort((a, b) => a.at - b.at), plan.events, 'sorted by time')
})

test('with no adhan chosen, the plan carries the ordinary alert instead — and only past what the app scheduled', () => {
  const plain = buildAdhanPlan({ prefs: { ...base, adhanSound: 'none' }, days, now })
  assert.equal(plain.events.every(ev => ev.kind === 'alert'), true)
  const fajr = plain.events[0]
  assert.equal(fajr.channelId, 'rafeeq_prayer_voice_fajr_v7')
  assert.equal(fajr.channelSound, 'prayer_fajr', 'the channel sound is the bare resource name Android needs')
  assert.equal(fajr.vibrate, true)

  // Everything up to the third prayer is already scheduled by the app, so only what is past it is ours.
  const covered = new Date('2026-12-10T14:39:00+02:00').getTime()
  const tail = buildAdhanPlan({ prefs: { ...base, adhanSound: 'none' }, days, now, coveredUntil: covered })
  assert.equal(tail.events.every(ev => ev.at > covered), true)
  assert.equal(tail.events.length, 7, 'Maghrib and Isha today, five tomorrow')
})

test('an adhan is armed whatever the app scheduled: it is the only way that prayer is heard', () => {
  const covered = new Date('2026-12-11T23:00:00+02:00').getTime()
  const plan = buildAdhanPlan({ prefs: { ...base, adhanSound: 'ahmed_al_imadi' }, days, now, coveredUntil: covered })
  assert.equal(plan.events.length, 10)
  assert.equal(plan.events.every(ev => ev.kind === 'adhan'), true)
})

test('a prayer switched off gets nothing, and a silent style asks for no channel sound', () => {
  const off = buildAdhanPlan({ prefs: { ...base, adhanSound: 'none', prayers: { ...base.prayers, Asr: 'off' } }, days, now })
  assert.equal(off.events.some(ev => ev.prayer === 'Asr'), false)
  const silent = buildAdhanPlan({ prefs: { ...base, adhanSound: 'none', adhanStyle: 'silent' }, days, now })
  assert.equal(silent.events[0].channelId, 'rafeeq_adhan_silent_v3')
  assert.equal(silent.events[0].channelSound, '')
  const noVib = buildAdhanPlan({ prefs: { ...base, adhanSound: 'none', vibration: false }, days, now })
  assert.equal(noVib.events[0].channelId, 'rafeeq_prayer_voice_fajr_v7_novib')
  assert.equal(noVib.events[0].vibrate, false)
})

test('a Fajr recording covers Fajr and leaves the other prayers on the alert', () => {
  const plan = buildAdhanPlan({ prefs: { ...base, adhanSound: 'mishary_afasy_fajr' }, days, now, coveredUntil: 0 })
  const adhans = plan.events.filter(ev => ev.kind === 'adhan')
  assert.equal(adhans.length, 2, 'one per day, Fajr only')
  assert.equal(adhans.every(ev => ev.prayer === 'Fajr' && ev.seconds === 183), true)
  assert.equal(plan.events.filter(ev => ev.prayer === 'Dhuhr').every(ev => ev.kind === 'alert'), true)
})

test('a prayer that has already passed is not in the plan', () => {
  const late = new Date('2026-12-10T18:00:00+02:00')
  const plan = buildAdhanPlan({ prefs: { ...base, adhanSound: 'ahmed_al_imadi' }, days, now: late })
  assert.equal(plan.events.some(ev => ev.prayer === 'Fajr' && new Date(ev.at).getDate() === 10), false)
  assert.equal(plan.events[0].at > late.getTime(), true)
})

test('a browser is told the plan could not be handed over, instead of pretending it was armed', async () => {
  const { writeAdhanPlan, adhanBridgeAvailable } = await import('../src/utils/adhanPlan.js')
  assert.equal(adhanBridgeAvailable(), false)
  const result = await writeAdhanPlan({ prefs: { ...base, adhanSound: 'ahmed_al_imadi' }, days, now })
  assert.equal(result.ok, false)
  assert.equal(result.armed, 0)
  assert.equal(result.plan.events.length, 10, 'the plan itself is still built, so a device gets it on the next open')
})
