import test from 'node:test'
import assert from 'node:assert/strict'
import { prayerDayLabel } from '../src/utils/worshipHelpers.js'
import { readFileSync } from 'node:fs'

// The home card said «غداً الاثنين» beside a Dhuhr five hours away, on a Sunday morning. The string was a fasting
// reminder rendered inside the prayer's own header line, and the card had no day label of its own to contradict it.
test('a next prayer later today carries no weekday', () => {
  assert.equal(prayerDayLabel('2026-12-06', '2026-12-06'), '')
})

test('a next prayer after midnight carries the weekday, and tomorrow says so', () => {
  assert.equal(prayerDayLabel('2026-12-07', '2026-12-06'), 'غداً')
  assert.equal(prayerDayLabel('2026-12-09', '2026-12-06'), 'الأربعاء')
  assert.equal(prayerDayLabel('2026-12-07', '2026-12-06', 'en'), 'tomorrow')
})

test('the fasting reminder never renders inside the prayer line', () => {
  const src = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
  const header = src.slice(src.indexOf("np?'الصلاة الجاية'"), src.indexOf('rf-tap block w-full px-4 py-3'))
  assert.equal(header.includes('fr.title'), false)
  assert.ok(src.includes('data-testid="home-fasting-reminder"'))
})
