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

test('exact matches show the portal fare, not the recorded one', () => {
  assert.equal(fare('965', 'المنصورة', 'AC 2'), 120)
  assert.equal(fare('974', 'سوهاج', 'GA 2'), 100)
  assert.equal(fare('1006 روسي', 'سوهاج', 'GA 2'), 100)
  assert.equal(fare('967 تحيا مصر', 'دمياط', 'GA 2'), 65)
  assert.equal(fare('2030 تالجو', 'أسوان', 'AC 1'), 1000)
  assert.equal(fare('2031 تالجو', 'القاهرة', 'AC 2'), 750)
  assert.equal(fare('934 VIP', 'الأقصر', 'AC 1'), 560)
  assert.equal(fare('955 سياحي', 'بورسعيد', 'AC 3'), 110)
  assert.equal(fare('2025 تالجو', 'الإسكندرية', 'AC 2'), 300)
})

test('records that do not match exactly stay unconfirmed instead of borrowing a nearby fare', () => {
  for (const no of ['2022 تالجو', '915 مكيف', '1902 VIP', '2026', '2032', '4603', '941', '939', '86 نوم', '87 نوم', '970 VIP', '1110', '951 إكسبريس']) {
    assert.equal(enrSampleFor(byNo(no), TRAINS), null, no)
  }
  assert.match(enrSampleNote(byNo('2026')), /محتاج تأكيد/)
  assert.match(enrSampleNote(byNo('2032')), /2030/)
  assert.match(enrSampleNote(byNo('970 VIP')), /مش دليل/)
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
