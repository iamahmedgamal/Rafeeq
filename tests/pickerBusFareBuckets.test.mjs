import test from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES } from '../src/data/transit.js'

// The buckets, printed rather than read off a field. A row either carries a printed fare or it does
// not; the two add up to the whole list; a hidden row shows no amount; and no Giza row carries a
// fare the governorate table does not print. No total is pinned - the list grows.
const hasFare = r => typeof r.fare === 'string' && r.fare.trim() !== '' && !/غير مؤكد|حسب التعريفة/.test(r.fare)
const isGiza = r => /^giza_/.test(String(r.id || ''))

test('the fare buckets cover the whole list, and they are printed here', () => {
  const live = PUBLIC_BUSES.filter(r => !r.hidden)
  const fare = live.filter(hasFare).length
  const noPrice = live.filter(r => !hasFare(r)).length
  const giza = live.filter(isGiza).length
  const gizaFare = live.filter(r => isGiza(r) && hasFare(r)).length
  console.log(`buses=${PUBLIC_BUSES.length} visible=${live.length} hidden=${PUBLIC_BUSES.length - live.length} fare=${fare} noPrice=${noPrice} giza=${giza} gizaFare=${gizaFare}`)
  assert.equal(fare + noPrice, live.length)
  assert.equal(gizaFare, 0, 'a Giza row carries a fare the governorate table does not print')
})

test('a hidden row shows no amount and says why it is hidden', () => {
  const hidden = PUBLIC_BUSES.filter(r => r.hidden)
  for (const row of hidden) {
    assert.ok(String(row.hiddenReason || '').length > 20, `${row.id} hidden without a reason`)
    assert.ok(!/[0-9\u0660-\u0669]/.test(String(row.fare || '')), `${row.id} is hidden and still prints an amount`)
    assert.equal(row.currentOperationConfirmed, false, `${row.id} is hidden and claims current operation`)
  }
  console.log(`hiddenRows=${hidden.length}`)
})
