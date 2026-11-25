import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogBusValue} from '../server/_catalogBusSafety.js'
test('ordinary bus text import clears inherited fare/schedule checks and stale editor source',()=>{
 const before={type:'bus',no:'Fixture',route:'Old route',fare:'100',fareVerifiedAt:'2026-01-01',contentEdit:{sourceUrl:'https://example.test/old'}}
 const value=catalogBusValue({type:'bus',no:'Fixture',route:'New route',source:'https://example.test/new',verifiedAt:'2026-02-01'},before)
 assert.equal(value.fareVerifiedAt,null);assert.equal(value.scheduleVerifiedAt,null);assert.equal(value.currentOperationConfirmed,false);assert.equal(value.contentEdit.sourceUrl,'https://example.test/new');assert.deepEqual(value.contentEdit.fields,['route']);assert.equal(before.fareVerifiedAt,'2026-01-01')
})
test('exact document-bound collective route correction keeps its established validation contract',()=>{
 const value={type:'bus',targetNo:'نقل جماعي 49',no:'نقل جماعي 49',route:'A – B',source:'https://example.test/document',sourceDocumentDate:'2026-02-01',verifiedAt:'2026-03-01'}
 assert.equal(catalogBusValue(value,{}),value)
})
