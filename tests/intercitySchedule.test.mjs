import test from 'node:test'
import assert from 'node:assert/strict'
import { INTERCITY_BUSES } from '../src/data/transit.js'
import { scheduleLine } from '../src/utils/intercitySchedule.js'

// A card that says «الموعد المسجّل: 18 رحلة» tells the reader the operator published a departure time it
// never published. The sentence follows the value, not the date stamp.
test('a value with a clock time keeps its label', () => {
  assert.equal(scheduleLine({ schedule: 'قيام 00:01 (عينة 27 نوفمبر)', scheduleVerifiedAt: '2026-11-26' }), 'الموعد المسجّل: قيام 00:01 (عينة 27 نوفمبر)')
  // 19 Dec 2026: the label on an unverified time is a step now («موعد من الشركة — راجعها»), not a word of doubt.
  assert.equal(scheduleLine({ schedule: 'قيام 07:30' }), 'موعد من الشركة — راجعها: قيام 07:30')
})

test('a ride count is never printed as a recorded time', () => {
  const line = scheduleLine({ schedule: '18 رحلة (عينة 27 نوفمبر)', scheduleVerifiedAt: '2026-11-26' })
  assert.equal(line, 'مفيش موعد بالدقيقة، وموقع الشركة بيقول: 18 رحلة (عينة 27 نوفمبر)')
  assert.ok(!line.includes('الموعد المسجّل'))
})

test('a value that is only an instruction or a non-answer says there is no time', () => {
  for (const value of ['غير مؤكد، راجع الحجز الرسمي', 'المواعيد والمحطات: راجعها على موقع الشركة', 'غير معلن']) {
    assert.equal(scheduleLine({ schedule: value, scheduleVerifiedAt: '2026-12-03' }), 'مفيش موعد مسجّل — راجع الشركة', value)
  }
  assert.equal(scheduleLine({}), 'مفيش موعد مسجّل — راجع الشركة')
})

test('no row in the catalogue is labelled a recorded time without a clock time', () => {
  for (const row of INTERCITY_BUSES) {
    const line = scheduleLine(row)
    if (line.startsWith('الموعد المسجّل')) assert.match(String(row.schedule), /\d{1,2}:\d{2}/, row.id)
  }
  assert.equal(INTERCITY_BUSES.length > 0, true)
})
