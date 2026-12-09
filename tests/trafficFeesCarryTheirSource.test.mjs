import test from 'node:test'
import assert from 'node:assert/strict'
import {BUILTIN} from '../src/data/services.js'

// The traffic services say what the official page publishes about the fee. When a page publishes no amount the row
// says so and carries the page it was read from, so a reader can check the claim. Five traffic rows said "not
// published" with no page behind them, while fourteen rows elsewhere in the file already carried theirs.
const TRAFFIC=['lost-driving-license','driving','driving-renew','traffic-fines','car-license-renewal','vehicle-inspection-renew','cairo-giza-traffic-units','vehicle-ownership-transfer','vehicle-license-lost','vehicle-first-license','vehicle-data-certificate']

test('every traffic fee row carries the official page it was read from',()=>{
  for (const id of TRAFFIC) {
    const svc=BUILTIN.find(s=>s.id===id)
    assert.ok(svc,`${id} is still in the catalogue`)
    for (const fee of svc.fees||[]) {
      assert.ok(fee.source,`${id}: «${fee.label}» carries a source`)
      assert.equal(fee.sourceKind,'official',`${id}: the source is the official page`)
    }
  }
})

test('the five rows that said "not published" with nothing behind them now name the page and the day',()=>{
  const fixed={
    'lost-driving-license':'terms-drivinglicense-replacement-of-lost',
    'vehicle-ownership-transfer':'ServiceID=2',
    'vehicle-license-lost':'ServiceID=6',
    'vehicle-first-license':'ServiceID=3',
    'vehicle-data-certificate':'ServiceID=7',
  }
  for (const [id,page] of Object.entries(fixed)) {
    const fee=(BUILTIN.find(s=>s.id===id).fees||[])[0]
    assert.equal(fee.state,'not_published',`${id} is not claiming a price`)
    assert.equal(fee.price,'',`${id} prints no amount`)
    assert.ok(fee.source.includes(page),`${id} names the page it was read from`)
    // Re-pinned 09/12/2026: the day a reader sees is written in words («8 ديسمبر 2026»), not as digits.
    assert.match(fee.note||'',/\d{1,2} [^ ]+ 2026/,`${id} says when that page was read`)
  }
})
