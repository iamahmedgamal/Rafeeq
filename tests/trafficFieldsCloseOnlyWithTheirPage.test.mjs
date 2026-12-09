import test from 'node:test'
import assert from 'node:assert/strict'
import {BUILTIN} from '../src/data/services.js'

// The traffic records' open fields close one way only: the official page is read, the sentence that answers the
// field is recorded with the day it was read, and the field leaves unresolvedFields. Where the page publishes no
// number or no duration, «not published» is the answer, with the same evidence behind it - never a guess.
const READ='9 ديسمبر 2026'
const closed={
  'vehicle-first-license':['current-tariff','unit-implementation','one-window-changes','online-route','duration'],
  'vehicle-ownership-transfer':['current-tariff','unit-implementation','online-route','duration','transfer-deadline'],
  'vehicle-data-certificate':['current-tariff','exact-unit','online-route','duration'],
  'vehicle-license-lost':['current-tariff','online-route','duration'],
  'car-license-renewal':['inspection-requirements','fees','duration'],
  'vehicle-inspection-renew':['current-tariff','individual-inspection','duration'],
  // 9 Dec 2026 reading: the two licence channels and the practice licence close on the pages read that day.
  // training (driving), ordinary-unit-requirements (lost licence) and appointment-availability (units) stay
  // open on purpose: no published page answers them, and the record must not look complete.
  'lost-driving-license':['fees','delivery','duration','individual-application-eligibility'],
  'driving':['current-tariff','delivery-time','medical-provider','online-completion','unit-implementation'],
  'driving-renew':['current-tariff','delivery-time','drug-test-applicability','medical-provider','online-completion','unit-implementation'],
  'cairo-giza-traffic-units':['unit-locations','mobile-unit-locations','unit-specific-services','hours','current-tariff'],
  'practice-license':['current-tariff','delivery-time-and-method','authenticated-workflow','individual-eligibility','which-conditions-apply-to-this-service'],
}

test('every field closed on the 9 Dec reading carries the page and the day it was read',()=>{
  for (const [id,fields] of Object.entries(closed)) {
    const svc=BUILTIN.find(s=>s.id===id)
    assert.ok(svc,id+' is still in the catalogue')
    for (const f of fields) {
      assert.ok(!(svc.unresolvedFields||[]).includes(f),`${id}: ${f} left unresolved`)
      assert.ok(svc.checkedFields.includes(f),`${id}: ${f} is recorded as checked`)
      const p=svc.fieldProvenance[f]
      assert.ok(p,`${id}: ${f} carries its provenance`)
      assert.match(p,new RegExp(READ.replace('/','\\/')),`${id}: ${f} says when it was read`)
      assert.match(p,/traffic\.moi\.gov\.eg|ServiceID=|digital\.gov\.eg|psm\.gov\.eg|moi\.gov\.eg/ ,`${id}: ${f} names the page`)
    }
    assert.equal(svc.checkedAt,'2026-12-09',`${id} carries the day of the reading`)
    // The reading is stated once, in checkedAt and in each field's provenance. A note that repeats the day goes
    // stale the moment the page is read again, so it must not carry one - this line used to require «9 ديسمبر 2026».
    assert.doesNotMatch(svc.note,/(?:مقروءة|قراءة)\s+[٠-٩\d]/,`${id}: the note carries no hand-written read date`)
  }
})

test('no closed field invents a number the page does not publish',()=>{
  for (const [id,fields] of Object.entries(closed)) {
    const svc=BUILTIN.find(s=>s.id===id)
    for (const f of fields) {
      if (f!=='current-tariff'&&f!=='fees') continue
      assert.match(svc.fieldProvenance[f],/مفيش مبلغ منشور|مفيش مبلغ/,`${id}: the tariff answer is «nothing published»`)
      assert.ok(!/جنيه|مليم|ج\.م/.test(svc.fieldProvenance[f]),`${id}: the tariff provenance carries no amount`)
    }
  }
})
