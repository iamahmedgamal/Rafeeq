import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Coming back to the home is not the same as opening it, 9 Dec. Every return read GPS and made two network calls
// (weather and prayer times) for a screen the person had open a minute earlier. A return now refreshes at most once
// every five minutes; a change of the Cairo day refreshes regardless, so the times never sit on yesterday's; and a
// fresh open after the app was closed still syncs at once, because the ref starts at zero.
const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')

test('a return within five minutes on the same day does not resync', () => {
  assert.ok(/const lastSync=useRef\(\{at:0,day:''\}\)/.test(home), 'the last sync is remembered with its day')
  assert.ok(/const due=todayKey!==lastSync\.current\.day\|\|now-lastSync\.current\.at>=5\*60\*1000/.test(home), 'five minutes, or a new day')
  assert.ok(/if\(lastSync\.current\.at&&!due\)return\(\)=>\{live=false\}/.test(home), 'an early return skips the GPS read and both fetches')
  assert.ok(/lastSync\.current=\{at:now,day:todayKey\}/.test(home), 'the stamp is taken before the work starts, so a failing fetch cannot cause a storm of retries')
})

test('a new Cairo day refreshes even inside the five minutes', () => {
  const guard = home.slice(home.indexOf('const now=Date.now()'), home.indexOf('lastSync.current={at:now,day:todayKey}'))
  assert.ok(guard.indexOf("todayKey!==lastSync.current.day") < guard.indexOf('5*60*1000'), 'the day is checked before the age')
  assert.ok(guard.includes('||'), 'either reason is enough')
})

test('the first open after the app was closed still syncs at once', () => {
  assert.ok(/const lastSync=useRef\(\{at:0,day:''\}\)/.test(home), 'a fresh mount starts at zero')
  assert.ok(/if\(lastSync\.current\.at&&!due\)/.test(home), 'zero is falsy, so the first run always goes through')
})

test('the sync still follows the day, worship, abroad, the return, and the published prayer table', () => {
  // 19 Dec 2026: the published prayer table joined the key on purpose. A corrected angle has to land on the card
  // that is already open, not on tomorrow's first paint, and the guard still holds the list to these five.
  assert.ok(/\},\[todayKey,worshipActive,abroadActive,resume,prayerTable\]\)/.test(home), 'the table is the fifth dependency, and there are no others')
})
