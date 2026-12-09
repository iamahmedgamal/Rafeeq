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
  'vehicle-inspection-renew':['current-tariff','individual-inspection','duration','trial-implementation'],
  // 9 Dec 2026 reading: the two licence channels and the practice licence close on the pages read that day.
  // The four fields no official page answers are answered the same way - «not published on the official site»,
  // with the page and the day in fieldProvenance - so none of them stands open on the record.
  'lost-driving-license':['fees','delivery','duration','individual-application-eligibility','ordinary-unit-requirements'],
  'driving':['current-tariff','delivery-time','medical-provider','online-completion','unit-implementation','training'],
  'driving-renew':['current-tariff','delivery-time','drug-test-applicability','medical-provider','online-completion','unit-implementation'],
  'cairo-giza-traffic-units':['unit-locations','mobile-unit-locations','unit-specific-services','hours','current-tariff','appointment-availability'],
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

test('a field the official site does not publish is flagged, so no counter reads it as an answered value',()=>{
  const flagged={'driving':['training'],'cairo-giza-traffic-units':['appointment-availability']}
  for (const [id,fields] of Object.entries(flagged)) {
    const svc=BUILTIN.find(s=>s.id===id)
    for (const f of fields) {
      assert.equal((svc.notPublished||{})[f],true,`${id}: ${f} carries the not-published flag`)
      assert.ok(svc.fieldProvenance[f],`${id}: ${f} keeps the page and the day it was read`)
      assert.ok(!(svc.unresolvedFields||[]).includes(f),`${id}: ${f} is not left open`)
    }
  }
  // The flag never stands in for a value: nothing may carry it without also being a checked field.
  for (const svc of BUILTIN) {
    for (const f of Object.keys(svc.notPublished||{})) {
      assert.ok(svc.checkedFields.includes(f),`${svc.id}: ${f} is flagged and checked`)
    }
  }
})
