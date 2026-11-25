import test from 'node:test'
import assert from 'node:assert/strict'
import {validateEditableAppContent} from '../server/_appContentPublication.js'
import {mergeVisaCreations} from '../src/utils/appContent.js'
import {VISA_GUIDES} from '../src/data/visaGuides.js'
import {mergeVisaDocumentOverrides} from '../src/utils/visaDocumentOverrides.js'
const row=()=>({kind:'visaCreate',countryId:'custom-test-land',typeId:'custom-test-type',patch:{country:'دولة اختبار',countryEn:'Test country',intro:'بيانات اصطناعية فقط',name:'تأشيرة اختبار',eligibility:'شروط اصطناعية لا تستخدم',docs:['ورقة اصطناعية'],steps:['خطوة اصطناعية'],where:['جهة اصطناعية'],caveats:['لا تستخدم للتقديم']},sourceUrl:'https://example.test/source',sourceDate:'2026-11-25'})
const doc=items=>({schemaVersion:1,items})
test('new country and visa type require full safe sourced payload and cannot replace builtins',()=>{
 assert.ok(validateEditableAppContent(doc([row()])))
 for(const delta of [{countryId:'missing'},{typeId:'work'},{sourceDate:'2099-01-01'},{sourceUrl:'https://u:p@example.test'},{patch:{...row().patch,costs:[]}},{patch:{name:'Incomplete'}}])assert.equal(validateEditableAppContent(doc([{...row(),...delta}])),null)
 const g=VISA_GUIDES[0];assert.ok(validateEditableAppContent(doc([{...row(),countryId:g.id,patch:{...row().patch,country:g.country,countryEn:g.countryEn}}])))
 assert.equal(validateEditableAppContent(doc([{...row(),countryId:g.id}])),null)
 assert.equal(validateEditableAppContent(doc([row(),{...row(),typeId:'custom-second',patch:{...row().patch,country:'Conflicting country'}}])),null)
})
test('new visa reader preserves originals and marks cost medical source scope unknown',()=>{
 const before=JSON.stringify(VISA_GUIDES),out=mergeVisaCreations(VISA_GUIDES,[row()]),g=out.at(-1),t=g.types[0]
 assert.equal(JSON.stringify(VISA_GUIDES),before);assert.deepEqual(out.slice(0,-1),VISA_GUIDES)
 assert.equal(g.id,row().countryId);assert.equal(t.costs[0].unknown,true);assert.equal(t.costs[0].amount,'غير متاح');assert.ok(t.medical.text.includes('غير موثقة'));assert.equal(t.contact,undefined);assert.equal(g.medicalCenters,undefined)
 const prep=mergeVisaDocumentOverrides(g.id,t,[]);assert.equal(prep.documents[0].text,'ورقة اصطناعية');assert.deepEqual(prep.documents[0].src,['created-custom-test-type']);assert.equal(prep.documents[0].issuer,null)
 assert.deepEqual(mergeVisaCreations(VISA_GUIDES,[]),VISA_GUIDES)
})
test('visa selection uses stable IDs and warns rather than silently sliding after removal',async()=>{
 const fs=await import('node:fs');const text=fs.readFileSync(new URL('../src/components/VisaGuide.jsx',import.meta.url),'utf8')
 assert.ok(text.includes('VISA_GUIDES.find(x=>x.id===ci)'));assert.ok(text.includes('g.types.find(x=>x.id===ti)'));assert.ok(text.includes('selectionRemoved&&'));assert.ok(text.includes('value={g.id}'));assert.ok(text.includes('value={t.id}'))
})
