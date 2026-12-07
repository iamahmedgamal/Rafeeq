import test from 'node:test'
import assert from 'node:assert/strict'
import { summarizeDataWarnings, dataWarningSentence } from '../src/admin/dataWarningSummary.js'
import { runAllDataValidations } from '../src/utils/dataValidation.js'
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

test('the real catalogue: the row count the card used to print and the distinct number behind it', () => {
  const result = runAllDataValidations({
    placesByService: PLACES_BY_SERVICE, publicStations: PUBLIC_HOSPITALS_AND_STATIONS,
    schools: SCHOOLS, portals: SCHOOL_PORTALS,
    builtinServices: BUILTIN, emergencyServices: EMERGENCY,
    transit: { METRO_STATIONS, BRT_ROUTE, LRT_AND_MONORAIL, TRAINS, TRAIN_STATIONS, TRANSIT_SOURCES }
  })
  const summary = summarizeDataWarnings(result)
  // 722 rows, 553 distinct: 478 places with no published hours + 75 schools with coordinates marked unavailable.
  // 169 ports sit in both driving and driving-renew, which is the whole gap between the two numbers.
  assert.equal(summary.rows, 722)
  assert.equal(summary.distinct, 553)
  assert.equal(summary.repeatedRows, 169)
  const hours = summary.groups.find(group => group.key === 'hours')
  const schools = summary.groups.find(group => group.key === 'schoolCoordinates')
  assert.deepEqual([hours.distinct, schools.distinct], [478, 75])
  assert.equal(result.places.errors.length + result.schools.errors.length + result.services.errors.length + result.transit.errors.length, 0)
})
