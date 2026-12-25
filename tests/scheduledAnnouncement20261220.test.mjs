// 20 Dec 2026 (Ahmed): the dashboard had no way to write a future notification. scheduledForMs existed and the app
// already hid a row until its time, but every send wrote 0. The write path now takes a time from the dashboard, and a
// scheduled row is in-app only: the push service has no queue, so a push would fire now and the review screen says so.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { announcementChannel, announcementHiddenNow, parseScheduledFor } from '../src/utils/scheduledAnnouncement.js'

const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')
const panel = read('src/AdminAudience.jsx')
const NOW = Date.parse('2026-12-20T18:00:00Z')

test('an empty time sends now, a past time sends now, and a broken time is refused', () => {
  assert.deepEqual(parseScheduledFor('', NOW), { ok: true, ms: 0 })
  assert.deepEqual(parseScheduledFor('   ', NOW), { ok: true, ms: 0 })
  assert.deepEqual(parseScheduledFor('2026-12-20T17:00', NOW), { ok: true, ms: 0 })
  const bad = parseScheduledFor('بكرة الصبح', NOW)
  assert.equal(bad.ok, false)
  assert.ok(bad.error)
})

test('a future time is kept, to the millisecond the dashboard chose', () => {
  const ms = Date.parse('2026-12-20T18:30:00Z')
  assert.deepEqual(parseScheduledFor('2026-12-20T18:30:00Z', NOW), { ok: true, ms })
})

test('a scheduled announcement is in-app only, and an immediate one keeps its push', () => {
  const future = announcementChannel({ scheduledForMs: Date.parse('2026-12-20T18:30:00Z'), push: true, kind: 'inbox' }, NOW)
  assert.equal(future.push, false, 'a push would fire now, so a scheduled row does not claim one')
  assert.equal(future.kind, 'inbox')
  assert.ok(future.scheduledForMs > NOW)
  const now = announcementChannel({ scheduledForMs: 0, push: true, kind: 'inbox' }, NOW)
  assert.deepEqual(now, { scheduledForMs: 0, push: true, kind: 'inbox' })
})

test('the app hides a row until its time and shows it after', () => {
  const ms = Date.parse('2026-12-20T18:30:00Z')
  assert.equal(announcementHiddenNow(ms, NOW), true)
  assert.equal(announcementHiddenNow(ms, ms), false)
  assert.equal(announcementHiddenNow(0, NOW), false)
})

test('the dashboard writes the time and stops promising an instant send', () => {
  assert.match(panel, /scheduledForMs:Number\(plan\.scheduledForMs\)\|\|0/, 'the message document carries the time')
  assert.match(panel, /parseScheduledFor\(m\.scheduledFor,now\)/, 'the screen reads the field it renders')
  assert.match(panel, /type="datetime-local"/)
  assert.match(panel, /announcementChannel\(/)
  // The instant-only sentence survives only as the other branch of the same question: a plan with no time still sends
  // now, and the screen says that. What changed is that a plan with a time is described as scheduled.
  assert.match(panel, /confirmation\.scheduledForMs\?at\('مجدولة لـ \{when\}/)
})

test('the reader keeps filtering on the same field the writer now fills', () => {
  assert.match(read('src/App.jsx'), /msg\.scheduledForMs\|\|Number\(msg\.scheduledForMs\)<=Date\.now\(\)/)
  assert.match(read('src/utils/inboxAnnouncements.js'), /scheduledForMs/)
})
