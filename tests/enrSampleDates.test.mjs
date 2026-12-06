import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ENR_SAMPLE, ENR_SAMPLE_FARES, ENR_SAMPLE_FARES_SOURCED } from '../src/data/enrSampleFares.js'
import { enrSampleFor, enrSampleDateLine, enrSampleSetSpan } from '../src/utils/enrSample.js'
import { dmy } from '../src/utils/dateFormat.js'

test('every sample fare row carries the read that produced it', () => {
  assert.ok(ENR_SAMPLE_FARES_SOURCED.length > 100)
  for (const r of ENR_SAMPLE_FARES_SOURCED) {
    assert.equal(r.tripDate, ENR_SAMPLE.tripDate, r.trainNo)
    assert.equal(r.datasetReadOn, ENR_SAMPLE.observedOn, r.trainNo)
    assert.match(r.tripDate, /^\d{4}-\d{2}-\d{2}$/)
    assert.match(r.datasetReadOn, /^\d{4}-\d{2}-\d{2}$/)
  }
})

test('a matched leg carries the dates of its own row, not of the dataset', () => {
  const train = { no: '1092', stops: ['القاهرة', 'أسيوط'], dep: '22:40' }
  const legs = enrSampleFor(train, [train])
  assert.ok(legs && legs.length, 'expected a matched leg for 1092 Cairo to Asyut')
  for (const l of legs) {
    assert.equal(l.tripDate, ENR_SAMPLE.tripDate)
    assert.equal(l.observedOn, ENR_SAMPLE.observedOn)
  }
})

test('one read prints one pair', () => {
  const line = enrSampleDateLine([
    { tripDate: '2026-11-23', observedOn: '2026-11-21' },
    { tripDate: '2026-11-23', observedOn: '2026-11-21' },
  ])
  assert.match(line, /رحلة 23\/11\/2026/)
  assert.match(line, /اتراجعت 21\/11\/2026/)
})

test('a block that mixes reads names every pair it shows', () => {
  const line = enrSampleDateLine([
    { tripDate: '2026-11-23', observedOn: '2026-11-21' },
    { tripDate: '2026-12-02', observedOn: '2026-11-30' },
  ])
  assert.match(line, /رحلات /)
  assert.match(line, /23\/11\/2026 و 02\/12\/2026/)
  assert.match(line, /21\/11\/2026 و 30\/11\/2026/)
})

test('the source sentence for the whole set renders exactly what the scalars rendered', () => {
  const span = enrSampleSetSpan()
  assert.equal(span, `يوم ${dmy(ENR_SAMPLE.observedOn)} لرحلة ${dmy(ENR_SAMPLE.tripDate)}`)
  const mixed = enrSampleSetSpan([
    { tripDate: '2026-11-23', observedOn: '2026-11-21' },
    { tripDate: '2026-12-02', observedOn: '2026-11-30' },
  ])
  assert.match(mixed, /يوم 21\/11\/2026 لرحلة 23\/11\/2026/)
  assert.match(mixed, /يوم 30\/11\/2026 لرحلة 02\/12\/2026/)
})

test('legs without dates claim nothing', () => {
  assert.equal(enrSampleDateLine([{ to: 'أسيوط' }]), '')
  assert.equal(enrSampleDateLine([]), '')
})

test('the component prints the dates of the legs it shows, not the dataset scalars', () => {
  const comp = readFileSync('src/components/Transit.jsx', 'utf8')
  assert.ok(!/ENR_SAMPLE\.tripDate/.test(comp), 'Transit.jsx must not print ENR_SAMPLE.tripDate; use enrSampleDateLine(sample)')
  assert.ok(!/ENR_SAMPLE\.observedOn/.test(comp), 'Transit.jsx must not print ENR_SAMPLE.observedOn; use enrSampleDateLine(sample)')
  assert.ok(/enrSampleDateLine\(sample\)/.test(comp), 'the sample block must derive its date line from the legs on screen')
  assert.ok(!/dmy\(ENR_SAMPLE\.note\)/.test(comp), 'ENR_SAMPLE.note is a sentence, not a date; it must not go through dmy')
  assert.ok(/\{ENR_SAMPLE\.note\}/.test(comp), 'the note is user-facing copy and must still render')
})
