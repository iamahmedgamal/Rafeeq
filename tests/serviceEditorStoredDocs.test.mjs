import test from 'node:test'
import assert from 'node:assert/strict'
import {storedRecordDocs} from '../src/admin/serviceEditor.js'
import {refusedFeeReplacements} from '../src/utils/serviceCatalog.js'

// The dashboard row keeps the document name beside the fields; the stored document does not repeat it. The refused-fee
// card reads stored rows as records, so a document without its own id used to be skipped and its refusal never showed.
const verdictRow={label:'رسم الخدمة',state:'not_published',verdictText:'مفيش رسم منشور.',sourceUrl:'https://digital.gov.eg/x'}
const builtin=[{id:'dg-test-1',name:'خدمة',fees:[{label:'رسم',price:'10',state:'current'}]}]
const stored={checkedAt:'2026-12-06',fees:[verdictRow]}

test('a stored row without its own id is named from the dashboard row',()=>{
 assert.deepEqual(storedRecordDocs([{id:'dg-test-1',data:stored}]),[{...stored,id:'dg-test-1'}])
 assert.deepEqual(storedRecordDocs([{id:'dg-test-2',data:null},{id:'dg-test-3'}]),[])
})

test('the refused-fee card sees a document that does not carry its own id',()=>{
 const listed=refusedFeeReplacements(builtin,storedRecordDocs([{id:'dg-test-1',data:stored}]))
 assert.equal(listed.length,1)
 assert.equal(listed[0].id,'dg-test-1')
 assert.equal(listed[0].reason,'no-priced-row')
})

test('reading the same row without its id is what hid the refusal',()=>{
 assert.deepEqual(refusedFeeReplacements(builtin,[stored]),[])
})
