// The reminders line used to be built from the count alone, so a person with six medicines and
// notifications refused read «مفيش مواعيد مسجلة للتذكير. أضف موعد دواء أو تطعيم.» — the app telling
// them their data is empty when the truth is the OS blocked the scheduling. And on the web the same
// line promised the reminders were «على الجهاز» while they are timers in the open tab.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { reminderSyncMessage, syncBlocked } from '../src/utils/reminders.js'

const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8')
const family = read('../src/components/Family.jsx')
const reminders = read('../src/utils/reminders.js')

test('a real schedule says so on the phone', () => {
  const msg = reminderSyncMessage({ count: 3, countText: '٣ تذكيرات', native: true })
  assert.match(msg, /تمت جدولة/)
  assert.match(msg, /على الجهاز/)
})

test('on the web it never claims the reminders are on the device', () => {
  const msg = reminderSyncMessage({ count: 3, countText: '٣ تذكيرات', native: false })
  assert.doesNotMatch(msg, /على الجهاز/)
  assert.match(msg, /وانت فاتح التطبيق/)
})

test('refused or never-asked notifications are named, never reported as an empty schedule', () => {
  for (const blocked of ['denied', 'prompt']) {
    const msg = reminderSyncMessage({ count: 0, blocked })
    assert.match(msg, /مش مسموحة/)
    assert.match(msg, /أذونات التطبيق/)
    assert.doesNotMatch(msg, /مفيش مواعيد مسجلة/)
  }
})

test('an actually empty schedule still says there is nothing to remind', () => {
  const msg = reminderSyncMessage({ count: 0, blocked: 'empty' })
  assert.match(msg, /مفيش مواعيد مسجلة/)
  assert.doesNotMatch(msg, /مش مسموحة/)
})

test('syncGroup records why it scheduled nothing, so the caller is not guessing', () => {
  assert.match(reminders, /const lastBlock = \{\}/)
  assert.match(reminders, /export function syncBlocked\(group\)/)
  assert.match(reminders, /lastBlock\[group\] = list\.length === 0 \? 'empty' : null/)
  assert.match(reminders, /lastBlock\[group\] = perm\?\.display === 'denied' \? 'denied' : 'prompt'/)
})

test('the family sheet reads the sentence from the sync result', () => {
  assert.match(family, /reminderSyncMessage\(\{count:n,blocked:syncBlocked\('fam'\),native:isNative\(\)/)
  assert.doesNotMatch(family, /'مفيش مواعيد مسجلة للتذكير\. أضف موعد دواء أو تطعيم\.'/)
})

test('syncBlocked answers null before any sync, and never throws for an unknown group', () => {
  assert.equal(syncBlocked('nobody-synced-this'), null)
})
