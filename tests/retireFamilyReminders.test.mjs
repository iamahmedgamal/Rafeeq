import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { retireFamilyReminders } from '../src/utils/retireFamilyReminders.js'

// 2026-12-11: the family hub is removed, and its reminders were scheduled on the device. A scheduled notification
// outlives the screen that made it, so the update has to cancel them once - and exactly once, or every launch would
// do the work again.
const memoryStore = () => {
  const map = new Map()
  return { getItem: key => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)), map }
}

test('the first launch after the update cancels the family reminders and records that it did', async () => {
  const store = memoryStore()
  assert.equal(await retireFamilyReminders(store), true)
  assert.equal(store.getItem('rfq_family_reminders_retired_v1'), '1')
})

test('a second launch does nothing', async () => {
  const store = memoryStore()
  store.setItem('rfq_family_reminders_retired_v1', '1')
  assert.equal(await retireFamilyReminders(store), false)
})

test('a store that refuses reads leaves the app alone instead of throwing', async () => {
  const hostile = { getItem() { throw new Error('denied') }, setItem() { throw new Error('denied') } }
  assert.equal(await retireFamilyReminders(hostile), false)
})

test('it cancels through the same call that scheduled them, with an empty list', () => {
  const src = readFileSync(new URL('../src/utils/retireFamilyReminders.js', import.meta.url), 'utf8')
  assert.ok(src.includes("syncGroup('fam', [])"), 'the cancellation is the scheduling call with nothing in it')
})

test('the app calls it on startup, and the family screens are gone', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.ok(app.includes('retireFamilyReminders().catch('), 'the app runs the cleanup')
  assert.ok(!app.includes("import('./components/Family')"), 'and the family screen is no longer imported')
  assert.ok(!app.includes("tab==='family'"), 'nor rendered')
})
