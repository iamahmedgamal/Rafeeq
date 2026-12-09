import test from 'node:test'
import assert from 'node:assert/strict'
import {BUILTIN} from '../src/data/services.js'

// The licence amounts are not on the service pages, and the service page row that says so stays: the tariff is still
// unresolved. What was missing is the traffic law's own schedule, جدول الرسوم والضرائب on the traffic portal, read
// 8 Dec 2026. It gets its own row, undated because the page carries no date, and it prints no figure: the schedule's
// numbers are the law's, and the amount a counter collects is shown at the unit.
const TBL='https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx'

test('each licence service adds the law table as a second, undated row that prints no figure',()=>{
  for (const id of ['driving','driving-renew','lost-driving-license']) {
    const rows=BUILTIN.find(s=>s.id===id).fees
    const law=rows.filter(f=>f.source===TBL)
    assert.equal(law.length,1,`${id} carries the table once`)
    assert.equal(law[0].price,'',`${id} prints no figure from the table`)
    assert.equal(law[0].state,'not_published')
    assert.match(law[0].verdictText,/المبلغ المحصل بيظهر في الوحدة/)
    assert.match(law[0].verdictText,/8 ديسمبر 2026/)
    assert.ok(rows.some(f=>f.state==='not_published'),`${id} keeps the row that says the service page publishes no tariff`)
  }
})

test('the vehicle licence the record keeps as one row carries the table in its note',()=>{
  const row=BUILTIN.find(s=>s.id==='vehicle-license-lost').fees[0]
  assert.match(row.note,/Fees-tax-table/,'the table is cited')
  assert.match(row.note,/8 ديسمبر 2026/,'with the day it was read')
  assert.match(row.note,/400/,'and the figure the schedule prints, in the note only')
  assert.equal(row.price,'','the row itself still prints no amount')
})

test('a service the schedule does not cover says so against the same table',()=>{
  for (const id of ['vehicle-ownership-transfer','vehicle-data-certificate']) {
    const law=BUILTIN.find(s=>s.id===id).fees.filter(f=>f.source===TBL)
    assert.equal(law.length,1)
    assert.match(law[0].label,/مش في جدول/)
    assert.equal(law[0].price,'')
  }
})
