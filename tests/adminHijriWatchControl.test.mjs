// The watcher could go quiet without the panel being able to see it or stop it. The switch and the last run
// belong on the screen that depends on them.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const api = readFileSync(new URL('../server/_hijriMonthsApi.js', import.meta.url), 'utf8')
const screen = readFileSync(new URL('../src/admin/AdminHijri.jsx', import.meta.url), 'utf8')

test('a paused watcher says it is paused instead of looking broken', () => {
  assert.match(api, /watchState\.state\.enabled === false/, 'the route reads the switch')
  assert.match(api, /skipped: true, reason: 'paused'/, 'and answers paused, not a silent nothing')
})

test('every run records when it ran', () => {
  assert.match(api, /next\.lastRunAt = new Date\(now\)\.toISOString\(\)/, 'the run time is stored')
  assert.match(api, /lastRunAt: next\.lastRunAt/, 'and returned to the caller')
})

test('the screen can read the state and flip it', () => {
  assert.match(api, /action === 'hijri_watch_toggle'/, 'the action is routed')
  assert.match(api, /typeof enabled !== 'boolean'/, 'and refuses a call that does not say which way')
  assert.match(api, /watch: \{ enabled: watch\.state\?\.enabled !== false, lastRunAt: watch\.state\?\.lastRunAt \|\| null/, 'the revision read carries the watcher state')
  assert.match(screen, /action: 'hijri_watch_toggle'/, 'the screen sends the toggle')
  assert.match(screen, /at\('[^']*آخر فحص: \{when\}\.',\{when:arDateTime\(new Date\(watch\.lastRunAt\),\{lang\}\)\}\)/, 'and shows the last run')
  // 18 Dec: Muse's v4 added the unread state ahead of the two actions; the button still says what it will do.
  assert.match(screen, /watch\.enabled === false \? at\('تشغيل الفحص'\) : at\('إيقاف الفحص'\)/, 'the button says what it will do')
})
