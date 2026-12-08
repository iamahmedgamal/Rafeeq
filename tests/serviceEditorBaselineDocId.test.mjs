import test from 'node:test'
import assert from 'node:assert/strict'
import {serviceEditorBaseline,serviceForm,serviceDraft,serviceVerdictFees} from '../src/admin/serviceEditor.js'

// The id of a record is the document's name in the collection; the stored fields do not have to repeat it. The record
// below is the shape of services/dg-7ef66d52: one verdict row and no id field of its own.
const verdictRow={label:'رسم الخدمة',official:true,readAt:'2026-12-06',sourceReachable:true,sourceUrl:'https://digital.gov.eg/categories/terms/1',state:'not_published',verdictText:'صفحة مصر الرقمية بتعرض الوصف والمستندات، ومفيش رسم منشور.'}
const builtinRow={id:'dg-test-1',name:'خدمة قديمة',docs:['مستند'],steps:['خطوة'],fees:[],link:'https://digital.gov.eg/',source:'digital.gov.eg'}
const stored={checkedAt:'2026-12-06',checkedFields:['fees'],fees:[verdictRow]}

test('a stored document without its own id still merges into the editor baseline',()=>{
 const baseline=serviceEditorBaseline(builtinRow,stored)
 assert.equal(baseline.id,'dg-test-1')
 assert.equal(baseline.fees.length,1)
 assert.equal(baseline.fees[0].verdictText,verdictRow.verdictText)
 assert.equal(serviceForm(baseline).verdictText,verdictRow.verdictText)
})
test('a name-only save on such a record yields a draft instead of a fee-source refusal',()=>{
 const baseline=serviceEditorBaseline(builtinRow,stored)
 // The save the dashboard makes: the form, the merged baseline, and the record's own verdict rows passed through.
 const draft=serviceDraft({...serviceForm(baseline),name:'خدمة جديدة'},baseline,undefined,serviceVerdictFees(stored))
 assert.deepEqual(draft.changed,['name'])
 // The record's verdict row is written back exactly as it is, never replaced by an empty price list.
 assert.deepEqual(draft.patch.fees,[verdictRow])
})
test('a document that carries its own id merges exactly as before',()=>{
 const baseline=serviceEditorBaseline(builtinRow,{...stored,id:'dg-test-1'})
 assert.equal(baseline.fees[0].verdictText,verdictRow.verdictText)
 assert.deepEqual(serviceDraft({...serviceForm(baseline),name:'خدمة جديدة'},baseline,undefined,serviceVerdictFees({...stored,id:'dg-test-1'})).changed,['name'])
})
