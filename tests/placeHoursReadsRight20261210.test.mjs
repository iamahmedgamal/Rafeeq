// Main, 10 Dec: «السبت إلى الخميس حية: 8 ص - 8 م» was a misread of «…مش حالة تشغيل حية: السبت إلى الخميس 8 ص - 8 م»
// — the caveat sat between the reader and the hours, with a colon that turned it into a value. The word «حية» is
// correct (a live status); the layout was not. The hours come first and the caveat is its own sentence.
import test from 'node:test'
import assert from 'node:assert/strict'
import {placeHoursDetailText} from '../src/utils/placeHours.js'

test('the hours come first, so no weekday sits next to the caveat', () => {
  const line=placeHoursDetailText({hours:'السبت إلى الخميس 8 ص - 8 م، الجمعة 1 - 8 م'})
  assert.match(line,/^السبت إلى الخميس 8 ص - 8 م/,'the line opens with the hours')
  assert.ok(!/حية:/.test(line),'no colon turning the caveat into a value')
  assert.match(line,/المواعيد من الدليل، مش حالة تشغيل حية\.$/,'the caveat is a sentence of its own')
})

test('an unpublished-hours row still says so instead of printing an empty line', () => {
  assert.equal(placeHoursDetailText({hours:''}),'المواعيد مش منشورة رسميًا')
})
