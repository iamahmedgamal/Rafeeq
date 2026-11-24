import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogTrainValue} from '../server/_catalogTrainSafety.js'
import {trainLeg} from '../src/utils/catalogBrowse.js'
const source={source:'https://example.test/manual',verifiedAt:'2026-03-01'}
test('train manual import cannot retain old schedule or price certification',()=>{
 const before={type:'train',no:'999',line:'A to B',dep:'10:00',arr:'11:00',stops:['A','B'],stopTimes:[{station:'A',departure:'10:00'},{station:'B',arrival:'11:00'}],scheduleSource:'https://example.gov.eg/old',scheduleVerifiedAt:'2026-02-01',priceVerifiedAt:'2026-02-01',fareVerifiedAt:'2026-02-01',price:'100'}
 const value=catalogTrainValue({type:'train',no:'999',line:'A to B',dep:'12:00',...source},before)
 assert.equal(value.scheduleVerifiedAt,null);assert.equal(value.priceVerifiedAt,null);assert.equal(value.fareVerifiedAt,null);assert.equal(value.currentOperationConfirmed,false)
 assert.deepEqual(value.contentEdit.fields,['dep']);assert.equal(value.contentEdit.verification,'unconfirmed')
 assert.equal(trainLeg({...before,...value},'الكل','الكل').scheduled,false)
 assert.equal(trainLeg({...before,...value},'الكل','الكل').dep,'12:00')
 assert.equal(before.scheduleVerifiedAt,'2026-02-01')
})
test('explicit complete source-bound stop-time import keeps its established reviewed schedule contract',()=>{
 const value=catalogTrainValue({type:'train',no:'999',stops:['A','B'],stopTimes:[{station:'A',departure:'12:00'},{station:'B',arrival:'13:00'}],scheduleSource:source.source,scheduleVerifiedAt:source.verifiedAt,...source})
 assert.equal(value.scheduleVerifiedAt,source.verifiedAt);assert.equal(trainLeg(value,'الكل','الكل').scheduled,true)
})
