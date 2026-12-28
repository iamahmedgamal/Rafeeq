import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ENR_SAMPLE, ENR_SAMPLE_FARES, ENR_SAMPLE_FARES_SOURCED } from '../src/data/enrSampleFares.js'
import { enrSampleFor, enrSampleDateLine, enrSampleSetSpan } from '../src/utils/enrSample.js'
import { arDate, dmy } from '../src/utils/dateFormat.js'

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
  assert.match(line, /رحلة يوم 23 نوفمبر 2026/)
  assert.match(line, /اتراجعت 21 نوفمبر 2026/)
})

test('a block that mixes reads names every pair it shows', () => {
  const line = enrSampleDateLine([
    { tripDate: '2026-11-23', observedOn: '2026-11-21' },
    { tripDate: '2026-12-02', observedOn: '2026-11-30' },
  ])
  assert.match(line, /مواعيد الرحلات/)
  assert.match(line, /23 نوفمبر 2026 و 2 ديسمبر 2026/)
  assert.match(line, /21 نوفمبر 2026 و 30 نوفمبر 2026/)
})

test('the source sentence for the whole set renders exactly what the scalars rendered', () => {
  const span = enrSampleSetSpan()
  assert.equal(span, `قراءة يوم ${arDate(ENR_SAMPLE.observedOn)} لرحلة ${arDate(ENR_SAMPLE.tripDate)}`)
  const mixed = enrSampleSetSpan([
    { tripDate: '2026-11-23', observedOn: '2026-11-21' },
    { tripDate: '2026-12-02', observedOn: '2026-11-30' },
  ])
  assert.match(mixed, /قراءة يوم 21 نوفمبر 2026 لرحلة 23 نوفمبر 2026/)
  assert.match(mixed, /قراءة يوم 30 نوفمبر 2026 لرحلة 2 ديسمبر 2026/)
})

test('legs without dates claim nothing', () => {
  assert.equal(enrSampleDateLine([{ to: 'أسيوط' }]), '')
  assert.equal(enrSampleDateLine([]), '')
})

test('the sample block takes its dates from the recorded days, not from a dataset scalar', () => {
  // The sample is its own panel now, so the rule is checked where the dates are printed: the panel's day
  // label is built from the recorded days themselves, and the read date carries how old that read is.
  const samples = readFileSync('src/components/EnrDatedSamples.jsx', 'utf8')
  assert.ok(/const sample=useMemo\(\(\)=>mergeTrainSample\(evidence\.dates,remoteRows\),\[remoteRows\]\)/.test(samples), 'the recorded read is the base every dashboard row is merged into')
  assert.ok(/const dates=Object\.keys\(sample\.dates\)/.test(samples), 'the days come from the recorded read itself')
  assert.ok(/أسعار قطارات من موقع الحجز \{sampleLabel\(dates\)\}/.test(samples), 'the title dates come from those days')
  assert.ok(/return `من \$\{days\} \$\{months\} \$\{years\}`/.test(samples), 'the label is built from the days themselves, not typed, and carries the year so a past month cannot read as this one')
  assert.ok(samples.includes('{dmyAge(evidence.readOn)}'), 'the read date is printed with its age')
  assert.ok(samples.includes('بدون الخدمات الإضافية'), 'the fares still say they exclude extra services')
  const comp = readFileSync('src/components/Transit.jsx', 'utf8')
  assert.ok(!/ENR_SAMPLE\.tripDate/.test(comp), 'Transit.jsx must not print ENR_SAMPLE.tripDate')
  assert.ok(!/ENR_SAMPLE\.observedOn/.test(comp), 'Transit.jsx must not print ENR_SAMPLE.observedOn')
})
