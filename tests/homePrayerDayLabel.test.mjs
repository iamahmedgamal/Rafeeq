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
  // 13 Dec: the card's face moved to its own component; the line is asserted where it is drawn.
  const src = readFileSync(new URL('../src/components/PrayerCardFace.jsx', import.meta.url), 'utf8')
  // The prayer's own header line is the row that carries «الصلاة الجاية». It must not carry the reminder:
  // the reminder is its own line, and it renders after the clock rather than inside the header.
  // v5 (13 Dec): «الصلاة الجاية» is gone from the card entirely, so the check becomes the stronger one - the label
  // does not exist at all, and the reminder is a line of its own, after the name/clock/timer row.
  assert.equal(src.includes('الصلاة الجاية'), false, 'the label is gone from the card')
  assert.ok(src.indexOf('home-prayer-timer') > 0 && src.indexOf('home-live-line') > src.indexOf('home-prayer-timer'), 'the reminder line renders after the timer row')
  const live = src.slice(src.indexOf('data-testid="home-live-line"'), src.indexOf('</button>', src.indexOf('data-testid="home-live-line"')))
  assert.equal(live.includes('formatPrayerTime'), false, 'the live line carries no clock')
  assert.ok(src.indexOf('data-testid="home-live-line"') > src.indexOf('formatPrayerTime(np.time,lang)'), 'the reminder renders after the clock, not in its row')
})
