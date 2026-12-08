import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/components/RailJourneyFinder.jsx', import.meta.url), 'utf8')

// The finder's times come from a saved catalogue read on one day. Printing them under a date field with no day
// of their own is the same defect as the stale cards: a time presented for a day it was not read for.

test('each result names the day its times were read for', () => {
  assert.ok(src.includes('المواعيد من قراءة يوم'))
  assert.ok(src.includes('isoToDmy(journey.priceTravelDate)'))
})

test('a read day that has gone is named as a past reading, not passed off as today', () => {
  assert.ok(src.includes('journey.priceTravelDate < today'))
  assert.ok(src.includes('اليوم ده عدّى، فدي مواعيد مسجلة مش مواعيد النهارده'))
})

test('the date field says it does not filter the catalogue', () => {
  assert.ok(src.includes('التاريخ ده للحجز بس: النتايج من الدليل المحفوظ ومش بتتفلتر بالتاريخ، وكل نتيجة بتقول متقراة ليوم كام.'))
})

test('the day is compared with the one the date field already uses, in the phone zone', () => {
  assert.match(src, /import \{isoToDmy\} from '\.\.\/utils\/dateFormat'/)
  assert.match(src, /const today = CAIRO_DAY\.format\(new Date\(\)\)/)
})
