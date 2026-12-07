// The health card counted a row once per service list and counted a recorded omission as a defect: 722 warning lines
// over 553 rows, every one of them a value the official source does not publish. A row is a gap when it holds no
// value and no record of where the emptiness was checked; a row that carries the record is an omission, counted once.
import test from 'node:test'
import assert from 'node:assert/strict'
import { validatePlacesDataset, validateSchoolsDataset, hoursOmissionRecorded } from '../src/utils/dataValidation.js'
import { PLACES_BY_SERVICE } from '../src/data/places.js'
import { SCHOOLS } from '../src/data/schools.js'

const places = validatePlacesDataset(PLACES_BY_SERVICE, [])
const schools = validateSchoolsDataset(SCHOOLS, [])

test('a recorded omission is not a defect, and an unrecorded gap still is', () => {
  const recorded = { id: 'x1', name: 'Port unit', lat: 31, lng: 30, hours: '', hoursStatus: 'not-published', hoursSource: 'https://traffic.moi.gov.eg/', hoursCheckedAt: '2026-12-07' }
  assert.equal(hoursOmissionRecorded(recorded), true)
  const ok = validatePlacesDataset({ driving: [recorded] }, [])
  assert.deepEqual(ok.warnings, [])
  assert.equal(ok.omissions.length, 1)

  const bare = { id: 'x2', name: 'No hours and no record', lat: 31, lng: 30 }
  const gap = validatePlacesDataset({ driving: [bare] }, [])
  assert.equal(gap.warnings.length, 1)
  assert.deepEqual(gap.omissions, [])

  const half = { ...recorded, id: 'x3', hoursCheckedAt: '' }
  assert.equal(validatePlacesDataset({ driving: [half] }, []).warnings.length, 1, 'a status without a check date is not a record')
  const noSource = { ...recorded, id: 'x4', hoursSource: '' }
  assert.equal(validatePlacesDataset({ driving: [noSource] }, []).warnings.length, 1, 'nor a status without a source')
})

test('one place listed under two services is one gap, not two', () => {
  const row = { id: 'x5', name: 'Shared unit', lat: 31, lng: 30 }
  const report = validatePlacesDataset({ driving: [row], 'driving-renew': [row] }, [])
  assert.equal(report.warnings.length, 1)
  assert.match(report.warnings[0], /driving, driving-renew/, 'and it names both lists that carry it')
})

test('an absent school coordinate needs its note to count as an omission', () => {
  assert.equal(validateSchoolsDataset([{ name: 'A', coordinatesUnavailable: true }], []).warnings.length, 1)
  const noted = validateSchoolsDataset([{ name: 'B', coordinatesUnavailable: true, coordinatesNote: 'الدليل بينشر عنوان من غير إحداثيات' }], [])
  assert.deepEqual(noted.warnings, [])
  assert.equal(noted.omissions.length, 1)
})

test('the real datasets hold no unrecorded gap', () => {
  assert.deepEqual(places.warnings, [])
  assert.deepEqual(schools.warnings, [])
  assert.equal(places.omissions.length, 478)
  assert.equal(schools.omissions.length, 75)
})

test('every row whose hours the source does not publish names that source and the date it was read', () => {
  const rows = [...new Map(Object.values(PLACES_BY_SERVICE).flat().map(row => [row.id, row])).values()]
  const unpublished = rows.filter(row => !String(row.hours || '').trim())
  assert.equal(unpublished.length, 478)
  for (const row of unpublished) {
    assert.equal(row.hoursStatus, 'not-published', `${row.id} does not say its hours were never published`)
    assert.match(row.hoursSource, /^https:\/\/(traffic\.moi\.gov\.eg|www\.nosi\.gov\.eg)\//, `${row.id} names no official source`)
    assert.match(row.hoursCheckedAt, /^\d{4}-\d{2}-\d{2}$/, `${row.id} carries no check date`)
  }
  const schoolsWithoutPins = SCHOOLS.filter(school => school.coordinatesUnavailable === true)
  assert.equal(schoolsWithoutPins.length, 75)
  for (const school of schoolsWithoutPins) assert.ok(String(school.coordinatesNote || '').trim(), `${school.id} carries no reason`)
})

test('the traffic schedule caveat is visible in the omission reason, not copied into unit hours', () => {
  const traffic = places.omissions.filter(line => /traffic\.moi\.gov\.eg|general hours/i.test(line))
  assert.ok(traffic.length > 0)
  assert.ok(traffic.every(line => /8am–8pm daily and until 2pm Thursday, but does not specify hours per unit/.test(line)))
  const unit = Object.values(PLACES_BY_SERVICE).flat().find(row => row.hoursOmissionNote)
  assert.equal(unit.hours, '')
  assert.match(traffic[0], /checked 2026-12-07; source https:\/\/traffic\.moi\.gov\.eg\/Arabic\/Pages\/default\.aspx/)
  assert.match(unit.hoursOmissionNote, /does not specify hours per unit/)
})
