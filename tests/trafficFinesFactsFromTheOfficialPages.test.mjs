import test from 'node:test'
import assert from 'node:assert/strict'
import {BUILTIN} from '../src/data/services.js'

// Read in the browser on 8 Dec 2026, signed out, on the five public Egypt-digital pages for fines. What the pages
// publish is recorded with the day it was read; what they do not publish stays unresolved. Only the public
// prosecution route is left, because none of the five pages describes it.
const svc=BUILTIN.find(s=>s.id==='traffic-fines')

test('current-tariff is settled as «no amount published», and the rest stay open',()=>{
  // The page publishes no amount for the certificate or the appeal, and that is the answer the field wanted: it is
  // recorded with its page and date in fieldProvenance, not left waiting for a number that no page carries. The
  // fields whose thing the pages still do not publish stay open.
  assert.ok(!svc.unresolvedFields.includes('current-tariff'),'current-tariff is settled by the «not published» answer')
  assert.match(svc.fieldProvenance['current-tariff'],/8\/12\/2026/,'and carries the day it was read')
  for (const key of ['grievance-result','grievance-fee-and-deadline','payment-workflow','vehicle-payment-route']) {
    assert.ok(svc.unresolvedFields.includes(key),key+' is still not published')
  }
  assert.equal(svc.checkedAt,'2026-12-09')
  // ppo-route closed on 9 Dec 2026: بوابة النيابة العامة publishes «مخالفات رخص القيادة» with a request number,
  // national ID or licence number, so the public-prosecution route is no longer an open question.
  assert.ok(!svc.unresolvedFields.includes('ppo-route'))
  assert.match(svc.fieldProvenance['ppo-route'],/9\/12\/2026/)
})

test('each fact that closed carries the page reading that closed it',()=>{
  const p=svc.fieldProvenance
  for (const key of ['certificate-delivery-three-days','grievance-conditions-published','grievance-fee-not-published','payment-for-another-owner','sign-in-required']) {
    assert.ok(p[key],`${key} has its provenance`)
    assert.match(p[key],/8\/12\/2026/,`${key} says when it was read`)
  }
  assert.match(p['grievance-conditions-published'],/72/, 'the appeal is reviewed in 72 business hours')
})

test('the appeal conditions that were blank on 7 Dec are recorded as published on 8 Dec',()=>{
  assert.match(svc.note,/7 ديسمبر/,'the note remembers the blank reading')
  assert.match(svc.note,/8 ديسمبر 2026/,'and records today’s reading')
  assert.ok(svc.steps.some(s=>s.includes('72 ساعة عمل')),'the reader sees the 72-hour review')
  assert.ok(svc.steps.some(s=>s.includes('مالك آخر')),'and the pay-for-another-owner route')
})

test('no amount is invented anywhere in the record',()=>{
  for (const fee of svc.fees) {
    assert.equal(fee.price,'',`«${fee.label}» prints no price`)
    assert.equal(fee.state,'not_published')
  }
})
