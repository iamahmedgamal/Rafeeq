import test from 'node:test'
import assert from 'node:assert/strict'
import {validServiceRequestCases,serviceRequestCasesPatch,mergeServiceRequestCases} from '../src/utils/serviceRequestCases.js'
import {commitServiceChange} from '../src/admin/serviceHistory.js'
const row={id:'custom-cloud-one',name:'حالة سحابية',docs:['ورقة موثقة'],steps:['خطوة المصدر'],note:'دليل للمراجعة فقط',sourceUrl:'https://example.gov.eg/guide',sourceDate:'2026-11-20'}
test('cloud parent cases require full strict schema unique stable ids and sourced dated content',()=>{
 assert.equal(validServiceRequestCases([row]),true);assert.deepEqual(serviceRequestCasesPatch('cloud-parent',[row]),[row])
 for(const value of [[{...row,extra:'no'}],[row,row],[{...row,id:'original'}],[{...row,sourceUrl:'http://example.gov.eg'}],[{...row,sourceDate:'2099-01-01'}],Array(21).fill(row),[{...row,docs:[]}],null])assert.equal(validServiceRequestCases(value),false)
 assert.throws(()=>serviceRequestCasesPatch('id-card',[row]))
})
test('customer nested cases only exist on currently present cloud parent, never inherit parent fee or stale checklist ticks',()=>{
 const base={'id-card':[{id:'base',name:'builtin'}]},services=[{id:'cloud-parent',requestCases:[row],fees:[{price:500}]}]
 const result=mergeServiceRequestCases(base,services),entry=result['cloud-parent'][0];assert.equal(entry.customVariant,true);assert.equal(entry.fees[0].state,'unconfirmed');assert.doesNotMatch(JSON.stringify(entry.fees),/500/)
 assert.deepEqual(mergeServiceRequestCases(base,[]),base);assert.deepEqual(mergeServiceRequestCases(base,[{id:'id-card',requestCases:[row]}]),base)
 assert.equal(mergeServiceRequestCases(base,[{id:'cloud-parent',requestCases:[{...row,sourceUrl:'bad'}]}])['cloud-parent'],undefined)
 const changed=mergeServiceRequestCases(base,[{id:'cloud-parent',requestCases:[{...row,sourceDate:'2026-11-21'}]}]);assert.notEqual(entry.documentKeys[0],changed['cloud-parent'][0].documentKeys[0]);assert.deepEqual(base,{'id-card':[{id:'base',name:'builtin'}]})
})
test('service transaction preserves parent+children exact history; deletion atomic callback and malformed save/staleparent rejects',async()=>{
 const parent={name:'Parent',requestCases:[row],sentinel:{keep:true}},writes=[]
 const transaction={get:async ref=>({exists:()=>ref.id==='parent',data:()=>parent}),set:(ref,value)=>writes.push([ref.id,value]),delete:ref=>writes.push([ref.id,null])}
 const args={transaction,currentRef:{id:'parent'},versionRef:{id:'version'},auditRef:{id:'audit'},expected:parent,after:null,action:'delete',actor:'synthetic',timestamp:'synthetic-time'}
 await commitServiceChange(args);assert.equal(writes[0][1],null);assert.deepEqual(writes[1][1].before,parent);assert.equal(writes.length,3)
 writes.length=0;await assert.rejects(commitServiceChange({...args,after:{...parent,requestCases:[{...row,extra:'invalid'}]},action:'save'}));assert.equal(writes.length,0)
 await assert.rejects(commitServiceChange({...args,expected:{name:'stale'}}));assert.equal(writes.length,0)
})
test('nested logistics is separately sourced, all money remains unconfirmed, no unknown fields or future dates',()=>{
 const logistics={online:'تقديم في المكتب',duration:'حسب المكتب',fees:[{label:'رسم وارد بالمصدر',price:'75',state:'unconfirmed'}],sourceUrl:'https://example.gov.eg/logistics',sourceDate:'2026-11-20'}
 const value={...row,logistics};assert.equal(validServiceRequestCases([value]),true)
 const base=mergeServiceRequestCases({},[{id:'cloud-parent',requestCases:[row]}])['cloud-parent'][0],current=mergeServiceRequestCases({},[{id:'cloud-parent',requestCases:[value]}])['cloud-parent'][0]
 assert.equal(current.fees[0].price,'75');assert.equal(current.fees[0].state,'unconfirmed');assert.deepEqual(current.documentKeys,base.documentKeys);assert.equal(current.logisticsSource.url,logistics.sourceUrl)
 for(const bad of [{...logistics,sourceDate:'2099-01-01'},{...logistics,extra:'no'},{...logistics,fees:[{label:'fee',price:'75',state:'current'}]},{...logistics,fees:[]},{...logistics,sourceUrl:'http://invalid.example'}])assert.equal(validServiceRequestCases([{...row,logistics:bad}]),false)
})
