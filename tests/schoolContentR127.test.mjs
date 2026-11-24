import test from 'node:test'
import assert from 'node:assert/strict'
import{validateOverrideItem}from'../src/utils/appContent.js'
import{mergeSchoolTextOverrides}from'../src/utils/schoolContent.js'
import{validateEditableAppContent}from'../server/_appContentPublication.js'
import{SCHOOL_FLOWS}from'../src/data/schoolFlows.js'
const row={kind:'schoolFlow',itemId:'gov_first',patch:{steps:['LOCAL new step']},sourceUrl:'https://example.test/schools',sourceDate:'2026-11-23'}
test('school text publication accepts only known identities and strict scoped text',()=>{assert(validateEditableAppContent({schemaVersion:1,items:[row]}));for(const bad of [{...row,itemId:'unknown'},{...row,sourceDate:'2099-01-01'},{...row,sourceUrl:'https://user:pass@example.test'},{...row,patch:{docs:['changed']}},{...row,patch:{steps:[]}},{...row,patch:{steps:['x'.repeat(601)]}}])assert.equal(validateEditableAppContent({schemaVersion:1,items:[bad]}),null)})
test('school wizard overrides preserve exact document labels links and checklist indices',()=>{const copy=JSON.stringify(SCHOOL_FLOWS),out=mergeSchoolTextOverrides(SCHOOL_FLOWS,[row],'schoolFlow');assert.deepEqual(out[0].steps,['LOCAL new step']);assert.deepEqual(out[0].docs,SCHOOL_FLOWS[0].docs);assert.equal(out[0].id,SCHOOL_FLOWS[0].id);assert.deepEqual(out[0].contentSource.fields,['steps']);assert.equal(out[1],SCHOOL_FLOWS[1]);assert.equal(JSON.stringify(SCHOOL_FLOWS),copy)})
test('education guide text is distinct from wizard and malformed remote values cannot crash customer',()=>{const guide={...row,kind:'schoolGuide',itemId:'age-rules',patch:{title:'LOCAL title',points:['LOCAL point']}};assert(validateOverrideItem(guide));assert(validateEditableAppContent({schemaVersion:1,items:[guide]}));assert.equal(mergeSchoolTextOverrides(SCHOOL_FLOWS,[null,{kind:'schoolFlow',patch:null}],'schoolFlow')[0],SCHOOL_FLOWS[0]);assert.equal(mergeSchoolTextOverrides(SCHOOL_FLOWS,null,'schoolFlow')[0],SCHOOL_FLOWS[0])})
