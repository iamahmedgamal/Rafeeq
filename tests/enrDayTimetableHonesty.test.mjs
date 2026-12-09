import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// Ahmed, 9 Dec: the board showed 12 trains as if they were the day, and the day had 25. The timetable is the
// day; the booking answer is only what is on sale right now. These checks keep the two apart in every state.
const src = fs.readFileSync(new URL('../src/components/EnrDayBoard.jsx', import.meta.url), 'utf8')

test('the day comes from the timetable, not from the booking answer', () => {
  assert.match(src, /if \(timetable\?\.state !== 'ok'\) return null/, 'the day list still waits for the booking answer')
  assert.match(src, /const onSale = result\?\.state === 'ok' \? result\.trains : \[\]/, 'the booking answer is not guarded')
  assert.ok(!/if \(result\?\.state !== 'ok' \|\| timetable\?\.state !== 'ok'\) return null/.test(src), 'the day is gated on the booking answer again')
})

test('the board says it is fetching the day instead of showing a partial list', () => {
  assert.match(src, /data-testid="enr-day-loading"/, 'no loading state for the day timetable')
  assert.match(src, /بنجيب رحلات اليوم من جدول السكة الحديد/, 'the loading line does not say what is loading')
})

test('a failed timetable says so and offers a retry', () => {
  assert.match(src, /data-testid="enr-day-timetable-failed"/, 'no failure message')
  assert.match(src, /data-testid="enr-day-timetable-retry"/, 'no retry button')
  assert.match(src, /\[date, canAsk, timetableTry\]/, 'the retry does not re-ask the railway')
})

test('with nothing on sale the day still shows, and the screen says why', () => {
  assert.match(src, /data-testid="enr-day-none-on-sale"/, 'no line explaining an empty sale list')
  assert.match(src, /مفيش رحلات معروضة للبيع دلوقتي على الموقع الرسمي، ودي رحلات اليوم من جدول السكة الحديد\./, 'the explanation does not name both sources')
  assert.match(src, /قطار معروض للبيع دلوقتي/, 'the on-sale count is gone')
})
