import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogRecordId} from '../src/admin/catalogIdentity.js'
test('exact catalog identity rejects paths/control chars and preserves unicode',()=>{for(const id of ['', '.', '..','a/b','https://example.test/x','x\n','x'.repeat(1501),'س'.repeat(751)])assert.throws(()=>catalogRecordId(id));assert.equal(catalogRecordId(' سجل-٢ '),'سجل-٢')})
test('exact result display and edit gate tolerate malformed fields without converting them',async()=>{
 const {catalogText,catalogLookupEditable:editable}=await import('../src/admin/catalogIdentity.js')
 assert.equal(catalogText({x:1},['bad'],null,'safe'),'safe');assert.equal(catalogText({}), '');assert.equal(catalogText(NaN,Infinity,12),12)
 const hub={type:'hub',hub:'موقف',routes:['وجهة'],note:''};assert.equal(editable(hub,'transitData'),true)
 for(const k of ['name','type','route','line','no','hub','company','area','gov','note'])for(const malformed of [{bad:true},['bad']])assert.equal(editable({...hub,[k]:malformed},'transitData'),false,k)
 for(const data of [{...hub,routes:[{}]},{...hub,contentEdit:{sourceUrl:{}}},{...hub,contentEdit:[]},{...hub,contentEdit:{sourceDate:[]}}])assert.equal(editable(data,'transitData'),false)
 assert.equal(editable({type:'train',no:'1',stops:['a','b']},'transitData'),true);assert.equal(editable({type:'train',no:'1',stops:[{}]},'transitData'),false)
 assert.equal(editable({name:'مدرسة',area:'حي'},'schoolsCatalog'),true);assert.equal(editable({name:'مدرسة',schoolEdit:{sourceDate:[]}},'schoolsCatalog'),false);assert.equal(editable({items:[]},'schoolsCatalog'),false)
 assert.equal(editable({company:'شركة',route:'مسار'},'intercityData'),true);assert.equal(editable({company:{},route:'مسار'},'intercityData'),false)
})
test('collection editor lifetime and list-loading fences remain explicit',async()=>{
 const {readFileSync}=await import('node:fs');const transit=readFileSync(new URL('../src/admin/AdminTransitRecords.jsx',import.meta.url),'utf8'),schools=readFileSync(new URL('../src/admin/AdminSchools.jsx',import.meta.url),'utf8')
 assert.match(transit,/<TransitCollectionEditor key=\{props.collectionName\}/)
 for(const source of [transit,schools])assert.match(source,/<CatalogExactLookup[^>]+disabled=\{historyReview\|\|busy\|\|state==='loading'/)
 const parent=readFileSync(new URL('../src/AdminTransit.jsx',import.meta.url),'utf8');assert.match(parent,/<AdminTransitRecords[^>]*\bcanEdit\b[^>]*collectionName="transitData"/);assert.match(parent,/<AdminTransitRecords[^>]*\bcanEdit\b[^>]*collectionName="intercityData"/)
})
test('family exact lookup permits supported QA only without coercing legacy fields',async()=>{
 const {catalogLookupEditable:e}=await import('../src/admin/catalogIdentity.js')
 assert.equal(e({type:'qa',q:'Question',a:'Answer',extra:{kept:true}},'familyGuides'),true)
 for(const row of [...[false,0,''].map(type=>({type,q:'Q',a:'A'})),{q:{bad:true},a:'Answer'},{q:'Q',a:['A']},{type:'medical',q:'Q',a:'A'},{q:'Q',a:'A',age:[]},{q:'Q',a:'A',contentEdit:{sourceDate:{bad:true}}}])assert.equal(e(row,'familyGuides'),false)
 const source=(await import('node:fs')).readFileSync(new URL('../src/admin/AdminFamilyGuides.jsx',import.meta.url),'utf8');assert.match(source,/<CatalogExactLookup collectionName="familyGuides"/);assert.match(source,/canEdit&&catalogLookupEditable\(row.data,'familyGuides'\)/)
})

test('family serializer keeps unknown root but replaces source metadata rather than retaining old authority',async()=>{
 const {familyGuideForm,familyGuideDraft}=await import('../src/admin/familyGuideEditor.js')
 const before={type:'qa',q:'Q',a:'Old',age:'Family',extra:{keep:true},contentEdit:{customNote:'keep metadata',sourceUrl:'https://example.test/old',sourceDate:'2026-01-01',verification:'official',fields:['q']}}
 const form={...familyGuideForm(before),a:'New',sourceUrl:'https://example.test/new',sourceDate:'2026-11-25'}
 const result=familyGuideDraft(form,before,'2026-11-26');assert.deepEqual(result.extra,{keep:true});assert.equal(result.contentEdit.customNote,undefined);assert.equal(result.contentEdit.verification,'unconfirmed');assert.equal(result.contentEdit.sourceUrl,form.sourceUrl);assert.deepEqual(result.contentEdit.fields,['a']);assert.equal(before.a,'Old')
 for(const type of [false,0,''])assert.throws(()=>familyGuideDraft(form,{...before,type},'2026-11-26'))
})
