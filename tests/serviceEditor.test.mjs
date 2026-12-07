import test from 'node:test'
import assert from 'node:assert/strict'
import {serviceDraft,serviceForm,sameService,EMPTY_SERVICE_FORM} from '../src/admin/serviceEditor.js'
const row={name:'Old',online:'yes',docs:['doc'],steps:['step'],fees:[{label:'fee',price:'10',state:'current',extra:'keep'}],link:'https://example.test',source:'original',note:'note',checkedAt:'2026-11-23',checkedFields:['docs','special-review'],unresolvedFields:['fees'],sentinel:{keep:true}}
test('editor round trip preserves fields and metadata without inventing change',()=>{
 assert.equal(serviceDraft(serviceForm(row),row),null)
 const result=serviceDraft({...serviceForm(row),name:'New',source:'manual entry'},row)
 assert.deepEqual(result.patch.fees,row.fees);assert.equal(result.patch.source,undefined)
 assert.equal(result.patch.checkedAt,undefined);assert.equal(result.patch.sentinel,undefined)
 const merged={...row,...result.patch};assert.equal(merged.source,'original');assert.deepEqual(merged.sentinel,{keep:true})
 assert.deepEqual(merged.checkedFields,[]);assert.ok(merged.unresolvedFields.includes('special-review'))
 assert.equal(merged.contentEdit.source,'manual entry');assert.equal(merged.contentEdit.verification,'unconfirmed')
})
test('fee changes become unconfirmed; unchanged fee rows retain full metadata',()=>{
 const draft=serviceDraft({...serviceForm(row),fees:'fee:11',source:'https://www.gov.eg/fees'},row)
 assert.equal(draft.patch.fees[0].state,'unconfirmed');assert.ok(draft.patch.unresolvedFields.includes('current-tariff'))
 assert.equal(sameService(row,{...row,fees:[{...row.fees[0],state:'conflict'}]}),false)
})
test('malformed input and unsafe links fail, valid new identity has no false verification stamp',()=>{
 const form={...EMPTY_SERVICE_FORM,name:'New',source:'https://www.gov.eg/service',fees:'fee:0'}
 assert.equal(serviceDraft(form).patch.fees[0].state,'unconfirmed')
 for(const patch of[{name:''},{source:''},{fees:'missing colon'},{fees:':2'},{fees:'fee:'},{link:'javascript:alert(1)'}])assert.throws(()=>serviceDraft({...form,...patch}))
})

test('changed document order keeps historical checklist identity for unchanged text only',()=>{
 const old={...row,docs:['A','B','A'],documentKeys:['old-a','old-b','old-a2']}
 const draft=serviceDraft({...serviceForm(old),docs:'B\nC\nA\nA'},old)
 assert.equal(draft.patch.documentKeys[0],'old-b');assert.match(draft.patch.documentKeys[1],/^doc-/);assert.equal(draft.patch.documentKeys[2],'old-a');assert.equal(draft.patch.documentKeys[3],'old-a2')
 assert.throws(()=>serviceDraft({...serviceForm(row),name:'new'},{...row,fees:{bad:true}}))
})

test('editor catalog exposes bundled rows without fabricating a stored baseline',async()=>{
 const {serviceEditorCatalog,filterServiceEditorRows}=await import('../src/admin/serviceEditor.js')
 const builtin=[{id:'base',name:'شَهَادَة أصلية',docs:['A'],source:'original'},{id:'override',name:'Bundled',steps:['keep']}]
 const raw={name:'Remote',unknown:{keep:true}}
 const rows=serviceEditorCatalog(builtin,[{id:'override',data:raw},{id:'added',data:{name:'Added'}}])
 assert.equal(rows.length,3);assert.equal(rows[0].data,null);assert.notEqual(rows[0].effective,builtin[0])
 assert.deepEqual(rows[0].effective,builtin[0]);assert.equal(rows[1].data,raw);assert.deepEqual(rows[1].effective.steps,['keep'])
 assert.deepEqual(filterServiceEditorRows(rows,'شهادة','builtin').map(x=>x.id),['base'])
 assert.deepEqual(filterServiceEditorRows(rows,'override','remote').map(x=>x.id),['override'])
 assert.equal(filterServiceEditorRows(rows,'missing').length,0)
})
