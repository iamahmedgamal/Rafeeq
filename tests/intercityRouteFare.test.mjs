import test from 'node:test'
import assert from 'node:assert/strict'
import {intercityDraft,intercityForm,intercityFarePairNotice} from '../src/admin/intercityEditor.js'
import {intercityFarePasses} from '../src/utils/intercityFareRule.js'

// A fare read for one line is evidence for that pair, not for the company's prices in general: 31 of the bundled
// fare texts name the line page or the route search response they came from, and the one reverse-direction pair in
// the data is priced differently in each direction. So a save that moves from/to cannot leave the old fare marked
// reviewed. The fare text itself is the person's to change, so it is kept; what goes is the stamp and the link that
// answered for the old pair, and the record says which pair the fare was read for.
const row={
  id:'ic_gobus_alex',company:'جو باص (Go Bus)',from:'القاهرة',to:'الإسكندرية',route:'القاهرة ← الإسكندرية',
  schedule:'كل ساعة تقريبًا',duration:'3 ساعات',url:'https://go-bus.com/',
  fare:'220-350 ج حسب الدرجة',currency:'EGP',fareVerifiedAt:'2026-12-09',fareSourceUrl:'https://go-bus.com/trips',
  source:'https://go-bus.com/',sourceDocumentDate:'2026-12-01',scheduleVerifiedAt:'2026-12-09',
}
const today='2026-12-10'
const form=over=>{const f=intercityForm(row);return{...f,sourceUrl:'https://go-bus.com/trips',sourceDate:today,...over}}

test('moving the route keeps the fare text and drops the verification it carried for the old pair',()=>{
  const after=intercityDraft(form({to:'الغردقة',route:'القاهرة ← الغردقة'}),row,today)
  assert.equal(after.fare,row.fare,'the fare field itself is the person\'s to change, so the text stays')
  assert.equal(after.fareVerifiedAt,undefined,'a fare read for القاهرة ← الإسكندرية does not vouch for the new line')
  assert.equal(after.fareSourceUrl,undefined,'the link answered for the old pair too')
  assert.deepEqual(after.contentEdit.farePairMoved,{from:'القاهرة',to:'الإسكندرية'},'the record keeps the pair the fare was read for')
  assert.equal(intercityFarePasses(after,{today}),true,'the row still reaches the app: it says its own fare is unverified')
  assert.equal(after.scheduleVerifiedAt,undefined,'the timetable was read for the old pair too, so a route move un-verifies it as well (patch 4)')
})

test('a fare re-read in the same save keeps its own new date and link',()=>{
  const after=intercityDraft(form({to:'الغردقة',route:'القاهرة ← الغردقة',fare:'500 ج',currency:'EGP'}),row,today)
  assert.equal(after.fare,'500 ج')
  assert.equal(after.fareVerifiedAt,today)
  assert.equal(after.fareSourceUrl,'https://go-bus.com/trips')
  assert.equal(after.contentEdit.farePairMoved,undefined,'a fresh read answers for the new line, so nothing is marked stale')
})

test('an edit that does not move the route keeps the fare day it was verified on',()=>{
  const after=intercityDraft(form({schedule:'كل نص ساعة'}),row,today)
  assert.equal(after.fareVerifiedAt,row.fareVerifiedAt)
  assert.equal(after.fareSourceUrl,row.fareSourceUrl)
  assert.equal(after.contentEdit.farePairMoved,undefined)
})

test('a priced row with no source and no pair-move note is still refused',()=>{
  const bare={...row,fareVerifiedAt:undefined,fareSourceUrl:undefined,contentEdit:{sourceUrl:'https://go-bus.com/'}}
  assert.equal(intercityFarePasses(bare,{today}),false,'nothing may take a sourced fare off screen by claiming a price it cannot back')
})

test('the form says the fare was read for the old line before anything is saved',()=>{
  const notice=intercityFarePairNotice(form({to:'الغردقة',route:'القاهرة ← الغردقة'}),row)
  assert.match(notice,/القاهرة/)
  assert.match(notice,/الإسكندرية/)
  assert.match(notice,/غير موثقة/)
  assert.equal(intercityFarePairNotice(form({}),row),'','no route move, nothing to say')
  assert.equal(intercityFarePairNotice(form({to:'الغردقة',fare:'500 ج'}),row),'','the fare was re-read in this save, so it is answered for')
})
