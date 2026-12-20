import test from 'node:test'
import assert from 'node:assert/strict'
import { summarizeDataWarnings, dataWarningSentence, recordedAbsences } from '../src/admin/dataWarningSummary.js'
import { runAllDataValidations } from '../src/utils/dataValidation.js'
import { HOURS_UNPUBLISHED } from '../src/utils/placeHours.js'
import { PLACES_BY_SERVICE, PUBLIC_HOSPITALS_AND_STATIONS } from '../src/data/places.js'
import { SCHOOLS, SCHOOL_PORTALS } from '../src/data/schools.js'
import { BUILTIN, EMERGENCY } from '../src/data/services.js'
import { METRO_STATIONS, BRT_ROUTE, LRT_AND_MONORAIL, TRAINS, TRAIN_STATIONS, TRANSIT_SOURCES } from '../src/data/transit.js'

const quality = {
  places: { warnings: [
    'Missing hours for "ميناء الإسكندرية" in insurance',
    'Missing hours for "وحدة مرور العجمي" in driving',
    'Missing hours for "وحدة مرور العجمي" in driving-renew',
    'Duplicate place name "س" in insurance'
  ] },
  schools: { warnings: ['School coordinates explicitly unavailable: "مدرسة أ"'] },
  services: { warnings: [] },
  transit: { warnings: [] }
}

test('the same place in two services is one problem, not two', () => {
  const summary = summarizeDataWarnings(quality)
  assert.equal(summary.rows, 5)
  assert.equal(summary.distinct, 4)
  assert.equal(summary.repeatedRows, 1)
  const hours = summary.groups.find(group => group.key === 'hours')
  assert.deepEqual([hours.distinct, hours.rows], [2, 3])
})

test('a documented omission is counted as one, and the sentence says it is not an error', () => {
  const summary = summarizeDataWarnings(quality)
  const text = dataWarningSentence(summary)
  assert.match(text, /مش أخطاء/)
  assert.match(text, /مش بتنشرها/)
  assert.match(text, /أماكن مالهاش مواعيد منشورة رسميًا/)
  assert.equal(summarizeDataWarnings({}).distinct, 0)
  assert.equal(dataWarningSentence(summarizeDataWarnings({})), '')
})

test('the real catalogue: the absence is recorded in the row, so the card stops calling it a defect', () => {
  const result = runAllDataValidations({
    placesByService: PLACES_BY_SERVICE, publicStations: PUBLIC_HOSPITALS_AND_STATIONS,
    schools: SCHOOLS, portals: SCHOOL_PORTALS,
    builtinServices: BUILTIN, emergencyServices: EMERGENCY,
    transit: { METRO_STATIONS, BRT_ROUTE, LRT_AND_MONORAIL, TRAINS, TRAIN_STATIONS, TRANSIT_SOURCES }
  })
  const summary = summarizeDataWarnings(result)
  // The 478 places whose hours were never published, and the 907 rows (74 schools + 833 nursery rows: 141 from Hadanty
  // and 692 from the governorate's licensed tables) whose coordinates are recorded as
  // unavailable, now say so in their own rows: the validator has nothing left to warn about, and the card no longer
  // tells the user his data is broken. The rows still print the state; it is recorded, not hidden.
  assert.equal(summary.rows, 0)
  assert.equal(summary.distinct, 0)
  assert.equal(result.places.errors.length + result.schools.errors.length + result.services.errors.length + result.transit.errors.length, 0)
  const seen = new Map()
  for (const list of Object.values(PLACES_BY_SERVICE)) for (const p of list) if (!seen.has(p.id)) seen.set(p.id, p)
  // No row is left blank: every place either carries a published timetable or says in its own field that none is
  // published. 490 distinct places record the absence, 689 rows because the driving services share their units.
  assert.equal([...seen.values()].filter(p => !String(p.hours || '').trim()).length, 0)
  assert.equal([...seen.values()].filter(p => p.hours === HOURS_UNPUBLISHED).length, 490)
  assert.equal(Object.values(PLACES_BY_SERVICE).flat().filter(p => p.hours === HOURS_UNPUBLISHED).length, 689)
  // 907 rows record their missing coordinates in their own row: 74 schools, 141 Hadanty nurseries and 692 governorate rows.
  // 908 until 20 Dec 2026, when the Japanese-schools check removed a duplicate row that carried no coordinates of its own.
  // The number follows the data: the governorate's official nursery tables took the 192 rows to 692, so the count moved
  // with them and the behaviour this guards, every absence recorded in the row itself, did not change.
  assert.equal(SCHOOLS.filter(s => s.coordinatesUnavailable === true).length, 907)
})

test('the card counts the recorded absences from the rows, once per place', () => {
  // The number the owner asked to see: places whose own row says no official source publishes their hours. Two
  // services sharing one unit is still one place, and a row with a published timetable is not counted.
  assert.equal(recordedAbsences(PLACES_BY_SERVICE), 490)
  assert.equal(recordedAbsences({}), 0)
  assert.equal(recordedAbsences({ one: [{ id: 'a', hours: HOURS_UNPUBLISHED }, { id: 'a', hours: HOURS_UNPUBLISHED }, { id: 'b', hours: 'السبت إلى الخميس 8 ص - 3 م' }] }), 1)
})
