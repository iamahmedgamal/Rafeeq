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
  assert.match(svc.fieldProvenance['current-tariff'],/9 ديسمبر 2026/,'and carries the day it was read')
  // Closed on the 9 Dec 2026 reading of the two appeal pages and the two vehicle pages. Each one is asserted with the
  // sentence or the absence it rests on, so a later edit that changes the answer fails here instead of passing quietly.
  for (const key of ['grievance-result','grievance-fee-and-deadline','payment-workflow','vehicle-payment-route']) {
    assert.ok(svc.checkedFields.includes(key),key+' is recorded as checked')
    assert.match(svc.fieldProvenance[key],/9 ديسمبر 2026/,key+' carries the day it was read')
    assert.match(svc.fieldProvenance[key],/https:\/\/digital\.gov\.eg\/categories\/terms\//,key+' names the page by URL')
  }
  assert.match(svc.fieldProvenance['grievance-result'],/يتم الإعفاء من مقابل خدمة التظلم/,"the appeal result is the page's own clause")
  assert.match(svc.fieldProvenance['grievance-fee-and-deadline'],/يتم نظر التظلم وفحصه خلال 72 ساعة عمل/,'72 hours is the review time, quoted')
  assert.ok(!/مدة التظلم 72/.test(svc.fieldProvenance['grievance-fee-and-deadline']),'and it is never written as the appeal deadline')
  assert.equal(svc.checkedAt,'2026-12-09')
  // ppo-route closed on 9 Dec 2026: بوابة النيابة العامة publishes «مخالفات رخص القيادة» with a request number,
  // national ID or licence number, so the public-prosecution route is no longer an open question.
  assert.ok(!svc.unresolvedFields.includes('ppo-route'))
  assert.match(svc.fieldProvenance['ppo-route'],/9 ديسمبر 2026/)
})

test('each fact that closed carries the page reading that closed it',()=>{
  const p=svc.fieldProvenance
  for (const key of ['certificate-delivery-three-days','grievance-conditions-published','grievance-fee-not-published','payment-for-another-owner','sign-in-required']) {
    assert.ok(p[key],`${key} has its provenance`)
    assert.match(p[key],/9 ديسمبر 2026/,`${key} says when it was read`)
    assert.match(p[key],/https:\/\/digital\.gov\.eg\//,`${key} names the page by URL`)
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

test('every field on the fines record names the page it was read from',()=>{
  // A field without its URL is not a closed field: it is a claim with no source. This holds for the whole record, so a
  // new entry cannot arrive without the link that backs it.
  for (const [key,text] of Object.entries(svc.fieldProvenance)) {
    assert.match(String(text),/https:\/\/[a-z0-9.-]+\//i,`${key} carries the full URL of its page`)
    assert.match(String(text),/9 ديسمبر 2026|8 ديسمبر 2026/,`${key} carries the day it was read`)
  }
})
