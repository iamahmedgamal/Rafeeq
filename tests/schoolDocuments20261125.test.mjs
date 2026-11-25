import test from 'node:test'
import assert from 'node:assert/strict'
import {SCHOOL_FLOWS} from '../src/data/schoolFlows.js'
import {schoolDocumentId,schoolDocumentKey,mergeSchoolDocumentOverrides} from '../src/utils/schoolContent.js'
import {validateEditableAppContent} from '../server/_appContentPublication.js'
const flow=SCHOOL_FLOWS[0],base=flow.docs[0],row={kind:'schoolDocument',itemId:flow.id,rowId:schoolDocumentId(base,0),patch:{text:'ورقة اختبار اصطناعية',classification:'document',serviceId:'birth-cert'},sourceUrl:'https://example.test/school',sourceDate:'2026-11-25'},doc=x=>({schemaVersion:1,items:[x]})
test('school document editing rejects unknown identities unsafe sources fields service links and guidance links',()=>{
 assert.ok(validateEditableAppContent(doc(row)))
 for(const x of [{...row,rowId:'doc-0'},{...row,itemId:'missing'},{...row,sourceDate:'2099-01-01'},{...row,sourceUrl:'https://u:p@example.test'},{...row,patch:{...row.patch,serviceId:'missing'}},{...row,patch:{...row.patch,classification:'guidance'}},{...row,patch:{...row.patch,extra:'unsupported'}}])assert.equal(validateEditableAppContent(doc(x)),null)
 assert.ok(validateEditableAppContent(doc({...row,patch:{text:'تنبيه اختبار',classification:'guidance'}})))
})
test('school row revision cannot inherit old tick or old extraction link; absent override restores baseline',()=>{
 const before=JSON.stringify(SCHOOL_FLOWS),out=mergeSchoolDocumentOverrides(SCHOOL_FLOWS,[row]),changed=out[0].docs[0]
 assert.equal(JSON.stringify(SCHOOL_FLOWS),before);assert.equal(changed.label,row.patch.text);assert.notEqual(schoolDocumentKey(flow.id,0,changed),schoolDocumentKey(flow.id,0,base));assert.deepEqual(out[0].docs[1],flow.docs[1]);assert.deepEqual(mergeSchoolDocumentOverrides(SCHOOL_FLOWS,[]),SCHOOL_FLOWS)
 const guidance=mergeSchoolDocumentOverrides(SCHOOL_FLOWS,[{...row,patch:{text:'تنبيه',classification:'guidance'}}])[0].docs[0];assert.equal(guidance.serviceId,null);assert.equal(guidance.classification,'guidance')
 assert.notEqual(schoolDocumentId(base,0),schoolDocumentId({...base,label:base.label+' changed'},0))
})
test('new school documents append without touching originals, require custom identity and preserve independent revision keys',()=>{
 const add={...row,kind:'schoolDocumentCreate',rowId:'custom-extra-proof'},out=mergeSchoolDocumentOverrides(SCHOOL_FLOWS,[add]);assert.ok(validateEditableAppContent(doc(add)))
 assert.deepEqual(out[0].docs.slice(0,-1),flow.docs);assert.equal(out[0].docs.at(-1).createdId,'custom-extra-proof');assert.equal(out[1].docs.length,SCHOOL_FLOWS[1].docs.length)
 assert.equal(validateEditableAppContent(doc({...add,rowId:'builtin'})),null);assert.equal(validateEditableAppContent(doc({...add,itemId:'missing'})),null)
 assert.notEqual(schoolDocumentKey(flow.id,flow.docs.length,out[0].docs.at(-1)),schoolDocumentKey(flow.id,flow.docs.length,{...out[0].docs.at(-1),label:'Changed'}));assert.deepEqual(mergeSchoolDocumentOverrides(SCHOOL_FLOWS,[]),SCHOOL_FLOWS)
})
