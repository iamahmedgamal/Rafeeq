import test from 'node:test'
import assert from 'node:assert/strict'
import {intercityDraft,intercityForm,intercitySchedulePairNotice} from '../src/admin/intercityEditor.js'

// The timetable is read for one line the same way the fare is: the bundled rows cite the line page or the route search
// response for that pair, and a schedule moves more often than a fare. So a save that moves from/to cannot leave the
// old timetable marked verified. The text stays as the person left it; the stamp goes, and the record keeps the pair
// it was read for. An admin who does not want that re-reads the timetable in the same save.
const row={
  id:'ic_gobus_alex',company:'جو باص (Go Bus)',from:'القاهرة',to:'الإسكندرية',route:'القاهرة ← الإسكندرية',
  schedule:'8 رحلات من 00:50 إلى 21:30 من عبد المنعم رياض لمحرم بك',duration:'3.5 ساعات',url:'https://go-bus.com/en',
  fare:'220-350 ج حسب الدرجة',fareVerifiedAt:'2026-12-09',fareSourceUrl:'https://go-bus.com/en',
  source:'https://go-bus.com/en',sourceDocumentDate:'2026-12-01',scheduleVerifiedAt:'2026-12-09',
}
const today='2026-12-10'
const form=over=>{const f=intercityForm(row);return{...f,sourceUrl:'https://go-bus.com/en',sourceDate:today,...over}}

test('moving the route keeps the timetable text and drops the day it was verified on',()=>{
  const after=intercityDraft(form({to:'الغردقة',route:'القاهرة ← الغردقة'}),row,today)
  assert.equal(after.schedule,row.schedule,'the timetable text is the person\'s to change, so it stays')
  assert.equal(after.duration,row.duration)
  assert.equal(after.scheduleVerifiedAt,undefined,'a timetable read for القاهرة ← الإسكندرية does not vouch for the new line')
  assert.deepEqual(after.contentEdit.schedulePairMoved,{from:'القاهرة',to:'الإسكندرية'},'the record keeps the pair the timetable was read for')
})

test('a timetable re-read in the same save carries no stamp from the old line',()=>{
  const after=intercityDraft(form({to:'الغردقة',route:'القاهرة ← الغردقة',schedule:'6 رحلات من 01:00 إلى 23:00'}),row,today)
  assert.equal(after.schedule,'6 رحلات من 01:00 إلى 23:00')
  assert.equal(after.scheduleVerifiedAt,undefined,'a rewritten timetable is not a verified one until someone reads it')
  assert.equal(after.contentEdit.schedulePairMoved,undefined,'the text was rewritten for this line, so there is no old pair to mark')
})

test('an edit that touches neither the route nor the timetable keeps the timetable stamp',()=>{
  const after=intercityDraft(form({url:'https://go-bus.com/en/book'}),row,today)
  assert.equal(after.scheduleVerifiedAt,row.scheduleVerifiedAt)
  assert.equal(after.contentEdit.schedulePairMoved,undefined)
})

test('a row with no timetable text records no pair for it',()=>{
  const bare={...row,schedule:'',duration:''}
  const after=intercityDraft({...intercityForm(bare),sourceUrl:'https://go-bus.com/en',sourceDate:today,to:'الغردقة',route:'القاهرة ← الغردقة'},bare,today)
  assert.equal(after.contentEdit.schedulePairMoved,undefined,'nothing was read for the old line, so there is nothing to un-verify')
})

test('the form says the timetable was read for the old line before anything is saved',()=>{
  const notice=intercitySchedulePairNotice(form({to:'الغردقة',route:'القاهرة ← الغردقة'}),row)
  assert.match(notice,/القاهرة/)
  assert.match(notice,/الإسكندرية/)
  assert.match(notice,/غير موثقة/)
  assert.equal(intercitySchedulePairNotice(form({}),row),'','no route move, nothing to say')
  assert.equal(intercitySchedulePairNotice(form({to:'الغردقة',schedule:'6 رحلات من 01:00'}),row),'','the timetable was rewritten in this save, so it is answered for')
})
