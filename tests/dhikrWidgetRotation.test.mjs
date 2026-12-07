import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const java = fs.readFileSync('android-src/eg/rafeeq/app/DhikrWidgetProvider.java', 'utf8')
const SIZE = 10

// The two rules, mirrored from the Java. The patched one takes the day from the phone's own calendar; the old one
// took a UTC day count from the absolute time while reading the slot from the phone's hour.
const dayOfYear = (y, m, d) => Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1
const localDay = (y, m, d) => y * 1000 + dayOfYear(y, m, d)
const device = (t, offsetHours) => {
  const d = new Date(t + offsetHours * 3600000)
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours() }
}
const slotLocal = (t, offsetHours) => {
  const f = device(t, offsetHours)
  return localDay(f.y, f.m, f.d) * 4 + Math.floor(f.h / 6)
}
const slotOld = (t, offsetHours) => {
  const f = device(t, offsetHours)
  return Math.floor(t / 86400000) * 4 + Math.floor(f.h / 6)
}
const step = (from, to) => (((to - from) % SIZE) + SIZE) % SIZE

const RIYADH = 3

test('one minute past midnight the card is on the new day, not the old one', () => {
  const before = Date.UTC(2026, 11, 7, 20, 59) // 23:59 on 7 December in Riyadh
  const after = Date.UTC(2026, 11, 7, 21, 1) // 00:01 on 8 December in Riyadh
  assert.equal(step(slotLocal(before, RIYADH), slotLocal(after, RIYADH)), 1)
})

test('03:00 in Riyadh does not move the card at all, where the UTC day count jumped four', () => {
  const before = Date.UTC(2026, 11, 7, 23, 59) // 02:59 on 8 December in Riyadh
  const after = Date.UTC(2026, 11, 8, 0, 1) // 03:01 on 8 December in Riyadh
  // Both instants sit in the same phone day and the same 00:00-06:00 slot, so nothing should change.
  assert.equal(step(slotLocal(before, RIYADH), slotLocal(after, RIYADH)), 0)
  // The defect this patch removes, pinned so it cannot come back quietly.
  assert.equal(step(slotOld(before, RIYADH), slotOld(after, RIYADH)), 4)
})

test('the day boundary is the phone day, and the source says so', () => {
  assert.match(java, /private static long localDay\(Calendar c\)/)
  assert.match(java, /c\.get\(Calendar\.YEAR\) \* 1000L \+ c\.get\(Calendar\.DAY_OF_YEAR\)/)
  assert.match(java, /long slot = day \* 4 \+ c\.get\(Calendar\.HOUR_OF_DAY\) \/ 6;/)
  assert.ok(!/86400000/.test(java), 'the UTC day count must be gone')
})
