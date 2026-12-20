// 20 Dec 2026 (Ahmed): the notification copy inventory measured 8 of 67 texts owned by settings/notificationTemplates.
// The four reminder categories and the eight reminder messages were code strings and advicePolicy rows, so a reviewer
// changing a reminder had to know which of three places it lived in. This batch moves those twelve into the document and
// makes the device read them, with the code string as the floor.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NOTIFICATION_TEMPLATES, copyFor, copyOverridesFromDoc, notificationTemplate } from '../src/utils/notificationTemplates.js'
import { DEFAULT_SMART_TEMPLATES, SMART_NOTIF_CATEGORIES } from '../src/utils/notificationPrefs.js'

const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

test('the document now owns twenty texts, twelve of them added today', () => {
  assert.equal(NOTIFICATION_TEMPLATES.length, 20)
  const added = ['cat_smartAdhkar', 'cat_smartFasting', 'cat_smartServices', 'cat_smartGeneral',
    'smart_adhkar_morning', 'smart_adhkar_evening', 'smart_adhkar_sleep', 'smart_fasting_mon',
    'smart_fasting_thu', 'smart_friday_kahf', 'smart_friday_salawat', 'smart_services_tip']
  for (const key of added) assert.ok(notificationTemplate(key), key + ' is in the document')
})

test('every added row carries the copy that is in the code today, character for character', () => {
  for (const cat of SMART_NOTIF_CATEGORIES) {
    const row = notificationTemplate('cat_' + cat.key)
    assert.equal(row.title, cat.label, cat.key + ' label')
    assert.equal(row.body, cat.sub, cat.key + ' sub')
  }
  for (const tpl of DEFAULT_SMART_TEMPLATES) {
    const row = notificationTemplate('smart_' + tpl.id)
    assert.equal(row.title, tpl.title, tpl.id + ' title')
    assert.equal(row.body, tpl.body, tpl.id + ' body')
  }
})

test('a stored row wins, and a missing or broken one falls back to the code string', () => {
  const overrides = copyOverridesFromDoc({ templates: { smart_adhkar_morning: { title: 'صبح جديد', body: '' }, junk: 5 } })
  const edited = copyFor('smart_adhkar_morning', '🌅 أذكار الصباح', 'ابدأ يومك بذكر الله.', overrides)
  assert.equal(edited.title, 'صبح جديد')
  assert.equal(edited.body, 'ابدأ يومك بذكر الله.', 'an empty stored body does not blank the message')
  assert.deepEqual(copyOverridesFromDoc(null), {})
  assert.deepEqual(copyOverridesFromDoc({ templates: 'x' }), {})
})

test('the device reads the document and applies it where it has a value', () => {
  const app = read('src/App.jsx')
  assert.match(app, /loadNotificationCopyOverrides\(\)/)
  assert.match(app, /copyFor\('smart_'\+tpl\.id,tpl\.title,tpl\.body,copy\)/)
})

test('the four category labels on the notifications screen come from the document too', () => {
  const app = read('src/App.jsx')
  assert.match(app, /runtimeCopyFor\('cat_'\+cat\.key,cat\.label,cat\.sub\)/)
  assert.match(app, /setRuntimeCopy\(/)
})

test('a scheduled row is revealed at its time and not before', async () => {
  const { nextScheduledAt } = await import('../src/utils/inboxAnnouncements.js')
  const now = Date.parse('2026-12-20T18:00:00Z')
  const rows = [{ scheduledForMs: 0 }, { scheduledForMs: Date.parse('2026-12-20T18:30:00Z') }, { scheduledForMs: Date.parse('2026-12-20T19:00:00Z') }]
  assert.equal(nextScheduledAt(rows, now), Date.parse('2026-12-20T18:30:00Z'), 'the next one still ahead')
  assert.equal(nextScheduledAt(rows, Date.parse('2026-12-20T18:45:00Z')), Date.parse('2026-12-20T19:00:00Z'), 'the first has passed, so the next')
  assert.equal(nextScheduledAt(rows, Date.parse('2026-12-20T20:00:00Z')), 0, 'nothing left ahead')
  assert.equal(nextScheduledAt([], now), 0)
})
