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
  // The prayer's own header line is the row that carries «الصلاة الجاية». It must not carry the reminder:
  // the reminder is its own line, and it renders after the clock rather than inside the header.
  const lineStart = src.indexOf("np?'الصلاة الجاية'")
  assert.ok(lineStart > 0, 'the prayer header line is not in HomeHub.jsx')
  const line = src.slice(lineStart, src.indexOf('</div>', lineStart))
  assert.equal(line.includes('fr.title'), false)
  const reminder = src.indexOf('data-testid="home-fasting-reminder"')
  assert.ok(reminder > 0)
  assert.ok(reminder > src.indexOf('formatPrayerTime(np.time,lang)'), 'the reminder must render after the clock, not in the header line')
})
