import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogGuideValue} from '../server/_catalogGuideSafety.js'
test('guide import source replaces old editor attribution only for changed text scope',()=>{
 const before={q:'Question',a:'Old answer',age:'Family',contentEdit:{sourceUrl:'https://example.test/old',sourceDate:'2026-01-01',fields:['q'],verification:'unconfirmed'}}
 const value=catalogGuideValue({q:'Question',a:'New answer',source:'https://example.test/new',verifiedAt:'2026-02-01'},before)
 assert.deepEqual(value.contentEdit,{sourceUrl:'https://example.test/new',sourceDate:'2026-02-01',fields:['a'],verification:'unconfirmed'})
 assert.equal(value.age,undefined);assert.equal(before.contentEdit.sourceUrl,'https://example.test/old')
})
