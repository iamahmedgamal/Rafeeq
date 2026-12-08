import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/admin/AdminTransitRecords.jsx', import.meta.url), 'utf8')

// A fare is written to intercityData and the app reads that collection at runtime, but the shipped app has no fare
// surface at all: no filter, no fare line on an intercity card. So an admin who saves a fare sees nothing in the app
// until a build lands, and the row has to say that, where they type it.

test('the fare fields say when the fare reaches the app', () => {
  const note = 'الأجرة بتتحفظ دلوقتي، وبتظهر في شاشة المواصلات مع أول إصدار بيعرضها.'
  assert.ok(src.includes('data-testid="intercity-fare-arrival-note">' + note + '<'), 'the sentence is on the row')
  const afterCurrency = src.slice(src.indexOf('currency:e.target.value'))
  assert.ok(afterCurrency.indexOf(note) > 0, 'the note follows the currency input')
})

test('the note is inside the fare block, so a hub row does not claim a fare it cannot hold', () => {
  const block = src.slice(src.indexOf('{!isHub&&<>'), src.indexOf('intercity-fare-arrival-note'))
  assert.ok(block.includes('INTERCITY_FARE_FIELDS.fare'), 'the fare block opens before the note')
})
