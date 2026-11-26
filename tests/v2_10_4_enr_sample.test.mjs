import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { TRAINS } from '../src/data/transit.js'
import { ENR_SAMPLE, ENR_SAMPLE_FARES } from '../src/data/enrSampleFares.js'
import { enrSampleFor, enrSampleNote } from '../src/utils/enrSample.js'

const byNo = no => TRAINS.find(t => t.no === no)
const fare = (no, to, label) => enrSampleFor(byNo(no), TRAINS)?.find(l => l.to === to)?.classes.find(c => c[0] === label)?.[1]

test('the ENR sample carries its source, trip date and review date, and only portal class labels with positive fares', () => {
  assert.equal(ENR_SAMPLE.tripDate, '2026-11-23')
  assert.equal(ENR_SAMPLE.observedOn, '2026-11-21')
  assert.equal(ENR_SAMPLE.source, 'https://obs.enr.gov.eg/')
  assert.ok(ENR_SAMPLE_FARES.length > 100)
  for (const [from, to, no, , , classes] of ENR_SAMPLE_FARES) {
    assert.ok(from && to && /^\d+$/.test(no))
    for (const [label, price] of classes) {
      assert.ok(['AC 1', 'AC 2', 'AC 3', 'GA 2', 'PRIMUM'].includes(label), label)
      assert.ok(price > 0)
    }
  }
})

test('unverified rows blank their times and fares instead of borrowing the portal sample', () => {
  // ENR was unreachable at the 2026-11-26 review, so recorded dep/arr/price are blanked to 'غير مؤكد'.
  // Without a recorded departure no sample leg can match exactly, so no portal fare is surfaced.
  for (const t of TRAINS) {
    if (t.sampleDate) {
      // Dated official ENR booking sample: confirmed values carry source, check date and sample date.
      assert.ok(t.source?.startsWith('https://'), t.no)
      assert.equal(t.checkedAt, '2026-11-26')
      assert.equal(t.unconfirmed, undefined)
    } else {
    assert.equal(t.dep, 'غير مؤكد')
    assert.equal(t.arr, 'غير مؤكد')
    assert.equal(t.price, 'غير مؤكد')
    assert.equal(t.unconfirmed, true)
    }
    const legs = enrSampleFor(t, TRAINS)
    // Unconfirmed rows may surface a leg only when the official sample recorded no departure for it
    // (number/origin/destination match with no time to conflict); dated-official rows may time-match.
    if (legs && !t.sampleDate) assert.ok(legs.every(l => l.depKnown === false), t.no)
  }
  assert.equal(fare('965', 'المنصورة', 'AC 2'), undefined)
  // 2030's official sample row recorded no departure, so it still surfaces as a dated portal sample.
  assert.equal(fare('2030 تالجو', 'أسوان', 'AC 1'), 1000)
})

test('records that do not match exactly stay unconfirmed instead of borrowing a nearby fare', () => {
  for (const no of ['2022 تالجو', '915 مكيف', '2032', '4603', '939', '86 نوم', '87 نوم', '970 VIP', '1110', '951 إكسبريس']) {
    const legs = enrSampleFor(byNo(no), TRAINS)
    if (legs) assert.ok(legs.every(l => l.depKnown === false), no)
  }
  assert.equal(byNo('2032'), undefined)
  assert.equal(byNo('970 VIP'), undefined)
  assert.match(enrSampleNote(byNo('86 نوم')), /فمفيش سعر مؤكد/)
  assert.match(enrSampleNote(byNo('4603')), /مفيش سعر مؤكد/)
})

test('the train card keeps the unconfirmed fallback and links the official source', () => {
  const card = fs.readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
  assert.ok(card.includes('السعر الحالي غير موثق'))
  assert.ok(card.includes('عينة أسعار من موقع الحجز الرسمي'))
  assert.ok(card.includes('ENR_SAMPLE.source'))
})

import { enrRecordFlag } from '../src/utils/enrSample.js'
test('records that conflict with the official sample are flagged in the title, not only below the price', () => {
  assert.match(enrRecordFlag({ no: '2032', line: 'القاهرة ← أسوان' }), /غير مؤكد/)
  assert.match(enrRecordFlag({ no: '2026', line: 'القاهرة ← الإسكندرية' }), /غير مؤكد/)
  assert.equal(enrRecordFlag({ no: '2026', line: 'الإسكندرية ← القاهرة' }), '')
  assert.match(enrRecordFlag({ no: '965', line: 'القاهرة ← المنصورة' }), /الدرجة/)
  assert.equal(enrRecordFlag({ no: '905', line: 'القاهرة ← الإسكندرية' }), '')
})
