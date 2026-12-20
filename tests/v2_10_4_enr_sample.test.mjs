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
      assert.ok(['2026-11-26','2026-12-17'].includes(t.checkedAt), t.no)
      assert.equal(t.unconfirmed, undefined)
    } else if (String(t.source || '').includes('trainWorkOrders/timeTable')) {
      // Official timetable times, no published fare (Tahya Misr ordinary trains are not sold online):
      // the times are the railway's own, the price stays blank rather than borrowing an unofficial number.
      assert.notEqual(t.dep, 'غير مؤكد', t.no)
      assert.notEqual(t.arr, 'غير مؤكد', t.no)
      assert.equal(t.price, 'غير مؤكد', t.no)
      assert.equal(t.unconfirmed, true, t.no)
    } else {
    assert.equal(t.dep, 'غير مؤكد')
    assert.equal(t.arr, 'غير مؤكد')
    assert.equal(t.price, 'غير مؤكد')
    assert.equal(t.unconfirmed, true)
    }
    const legs = enrSampleFor(t, TRAINS)
    // A blanked departure means there is no time on the app side, so no fare can attach at all.
    if (!t.sampleDate) assert.equal(legs, null, t.no)
  }
  assert.equal(fare('965', 'المنصورة', 'AC 2'), undefined)
  // 2030's sample row recorded no departure, so it no longer surfaces a fare: the number, origin and
  // destination matched, the departure did not, and a guessed train with a real fare is worse than none.
  assert.equal(fare('2030 تالجو', 'أسوان', 'AC 1'), undefined)
})

test('a fare attaches only when the departure is visible on both sides', () => {
  // The 7/12/2026 portal read sells 1902 with AC 2 only, 996 with AC 2 and PRIMUM, and 2010 with AC 1
  // only. The sample rows for all three carry no departure, so before this rule the whole recorded class
  // list attached and the card could print a price for a class that was not on sale that day.
  for (const [no, dep] of [['1902', '20:10'], ['996', '08:00'], ['2010', '10:00 ص']]) {
    assert.equal(enrSampleFor({ no, stops: ['القاهرة', 'أسوان'], dep }, []), null, no)
  }
  // A row that recorded its departure still matches, and the card says the classes vary by day.
  const matched = enrSampleFor({ no: '980', stops: ['القاهرة', 'أسوان'], dep: '08:00' }, [])
  assert.ok(matched && matched[0].classes.some(([label]) => label === 'AC 2'), '980 keeps its recorded fare')
  // The classes-on-sale warning lives on the recorded sample panel now, which is where the train fares are shown.
  const samples = fs.readFileSync(new URL('../src/components/EnrDatedSamples.jsx', import.meta.url), 'utf8')
  assert.ok(samples.includes('الدرجات المتاحة بتختلف من يوم ليوم'), 'the panel says the classes on sale change by day')
})

test('records that do not match exactly stay unconfirmed instead of borrowing a nearby fare', () => {
  for (const no of ['2022 تالجو', '915 مكيف', '2032', '4603', '939', '86 نوم', '87 نوم', '970 VIP', '1110', '951 إكسبريس']) {
    assert.equal(enrSampleFor(byNo(no), TRAINS), null, no)
  }
  assert.equal(byNo('2032'), undefined)
  assert.equal(byNo('970 VIP'), undefined)
  assert.match(enrSampleNote(byNo('86 نوم')), /فمفيش سعر مؤكد/)
  assert.match(enrSampleNote(byNo('4603')), /مفيش سعر مؤكد/)
})

test('the train card keeps the unconfirmed fallback and links the official source', () => {
  const card = fs.readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
  assert.ok(card.includes('السعر الحالي غير موثق'), 'an unverified fare still says so')
  // The recorded sample has its own panel now: it names itself with the days it was read for and links the
  // official booking page, instead of the old inline «عينة أسعار» card inside the train list.
  const samples = fs.readFileSync(new URL('../src/components/EnrDatedSamples.jsx', import.meta.url), 'utf8')
  assert.match(samples, /أسعار قطارات من موقع الحجز \{sampleLabel\(dates\)\}/, 'the recorded sample names itself and its days')
  assert.match(samples, /BOOKING_URL='https:\/\/obs\.enr\.gov\.eg\//, 'the link is the ENR booking host')
  assert.match(samples, /href=\{BOOKING_URL\}/, 'the official booking page is linked')
})

import { enrRecordFlag } from '../src/utils/enrSample.js'
// 20 December 2026: the flag's wording moved from «غير مؤكد…» to «راجع الشركة: …». The question this test asks is
// whether a conflicting record is flagged in the title at all, not which sentence the flag uses, so it asks for the
// marker every flag shares instead of the copy of the day (Ahmed, 20 Dec 2026).
const REVIEW_FLAG = /^راجع الشركة: /
test('records that conflict with the official sample are flagged in the title, not only below the price', () => {
  for (const train of [{ no: '2032', line: 'القاهرة ← أسوان' }, { no: '2026', line: 'القاهرة ← الإسكندرية' }, { no: '965', line: 'القاهرة ← المنصورة' }]) {
    assert.match(enrRecordFlag(train), REVIEW_FLAG, 'a conflicting record says so in its title: ' + train.no)
  }
  for (const train of [{ no: '2026', line: 'الإسكندرية ← القاهرة' }, { no: '905', line: 'القاهرة ← الإسكندرية' }]) {
    assert.equal(enrRecordFlag(train), '', 'a record that matches the sample carries no warning: ' + train.no)
  }
})
