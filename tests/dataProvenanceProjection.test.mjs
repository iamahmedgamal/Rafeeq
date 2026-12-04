import test from 'node:test'
import assert from 'node:assert/strict'
import { ENR_SAMPLE_FARES, ENR_SAMPLE_FARES_SOURCED } from '../src/data/enrSampleFares.js'
import { METRO_STATIONS, METRO_STATIONS_SOURCED, GIZA_INTERNAL_SERVICE_SHEET, GIZA_INTERNAL_SERVICE_SHEET_SOURCED } from '../src/data/transit.js'
import { VISA_GUIDES, VISA_GUIDES_SOURCED } from '../src/data/visaGuides.js'

test('ENR sample fares carry a projected dataset-level source and dates', () => {
  assert.equal(ENR_SAMPLE_FARES_SOURCED.length, ENR_SAMPLE_FARES.length)
  for (const row of ENR_SAMPLE_FARES_SOURCED) {
    assert.match(row.source, /^https:\/\//)
    assert.match(row.datasetReadOn, /^\d{4}-\d{2}-\d{2}$/)
    assert.match(row.tripDate, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(!('checkedAt' in row), 'the date must stay labelled dataset-level')
  }
})

test('metro stations carry a projected dataset-level source and month', () => {
  assert.equal(METRO_STATIONS_SOURCED.length, METRO_STATIONS.length)
  for (const row of METRO_STATIONS_SOURCED) {
    assert.ok(row.source && row.source.length > 5)
    assert.ok(row.datasetCheckedAt && row.datasetCheckedAt.length > 3)
    assert.ok(!('checkedAt' in row), 'the date must stay labelled dataset-level')
    assert.ok(row.name)
  }
})

test('visa guides carry the dataset-level abroad source and date', () => {
  assert.equal(VISA_GUIDES_SOURCED.length, VISA_GUIDES.length)
  for (const row of VISA_GUIDES_SOURCED) {
    assert.ok(row.datasetSource && row.datasetSource.length > 10)
    assert.match(row.datasetCheckedAt, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(!('checkedAt' in row), 'the date must stay labelled dataset-level')
  }
})

test('Giza service-sheet rows keep their image source and a dataset-level date', () => {
  assert.equal(GIZA_INTERNAL_SERVICE_SHEET_SOURCED.rows.length, GIZA_INTERNAL_SERVICE_SHEET.rows.length)
  for (const row of GIZA_INTERNAL_SERVICE_SHEET_SOURCED.rows) {
    assert.equal(row.source, row.sourceImage)
    assert.match(row.source, /^https:\/\//)
    assert.match(row.datasetCheckedAt, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(!('checkedAt' in row), 'the date must stay labelled dataset-level')
  }
})
