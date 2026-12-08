import test from 'node:test'
import assert from 'node:assert/strict'
import {trainForm,trainDraft} from '../src/admin/trainEditor.js'
const before={type:'train',no:'fictional-000',trainClass:'Fictional class',line:'Fictional route',dep:'07:00',arr:'09:00',stops:['Fictional A','Fictional B'],stopTimes:[{station:'Fictional A',departure:'07:00'},{station:'Fictional B',arrival:'09:00'}],scheduleVerifiedAt:'2026-11-20',priceVerifiedAt:'2026-11-20',fareVerifiedAt:'2026-11-20',price:'100',source:'https://example.test/old',custom:{keep:true}}
const form={...trainForm(before),dep:'08:00',sourceUrl:'https://example.test/new',sourceDate:'2026-11-24'}
test('train text correction keeps number, stations, unknown fields and old provenance, and drops only the stamp whose field moved',()=>{
 const after=trainDraft(form,before,'2026-11-24');assert.equal(after.no,before.no);assert.deepEqual(after.stops,before.stops);assert.deepEqual(after.stopTimes,before.stopTimes);assert.deepEqual(after.custom,before.custom);assert.equal(after.source,before.source);assert.equal(after.scheduleVerifiedAt,undefined,'the times moved, so the times are no longer verified');assert.equal(after.priceVerifiedAt,'2026-11-20','the price did not move, so the day it was verified stays');assert.equal(after.fareVerifiedAt,'2026-11-20','the fare did not move, so the day it was verified stays');assert.equal(after.currentOperationConfirmed,false);assert.deepEqual(after.contentEdit.fields,['dep']);assert.equal(before.scheduleVerifiedAt,'2026-11-20')
})
test('a price correction stamps the price from its own read and leaves the times verified',()=>{
 const priceForm={...trainForm(before),price:'150',sourceUrl:'https://obs.enr.gov.eg/trains',sourceDate:'2026-11-24'}
 const after=trainDraft(priceForm,before,'2026-11-24')
 assert.equal(after.price,'150');assert.equal(after.priceVerifiedAt,'2026-11-24');assert.equal(after.priceSourceUrl,'https://obs.enr.gov.eg/trains')
 assert.equal(after.scheduleVerifiedAt,'2026-11-20','a price save does not un-verify the times')
 assert.deepEqual(after.contentEdit.fields,['price'])
})
test('train editor rejects wrong schema, silent clears, invalid source/date and no-op',()=>{
 for(const bad of [{...before,type:'bus'},{...before,stops:[]},{...before,no:3},{...before,dep:[]}])assert.throws(()=>trainDraft(form,bad,'2026-11-24'))
 for(const bad of [{...form,sourceUrl:'http://example.test'},{...form,sourceDate:'2026-11-25'},{...form,sourceDate:'2026-02-30'},{...form,arr:''},{...form,dep:before.dep}])assert.throws(()=>trainDraft(bad,before,'2026-11-24'))
})

import {enrSampleFor} from '../src/utils/enrSample.js'
test('historical price sample cannot attach to manually corrected train text',()=>{assert.equal(enrSampleFor({no:'965',stops:['القاهرة','المنصورة'],dep:'07:20 ص',contentEdit:{verification:'unconfirmed'}}),null)})
