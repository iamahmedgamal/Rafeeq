import test from 'node:test'
import assert from 'node:assert/strict'
import { FAMILY_VACCINES } from '../src/data/family.js'
import { mergeFamilyVaccineOverrides } from '../src/utils/appContent.js'
import { validateEditableAppContent } from '../server/_appContentPublication.js'
const item={kind:'familyVaccines',itemId:'v_flu',patch:{name:'Synthetic flu label',place:'Synthetic place'},sourceUrl:'https://example.test/source',sourceDate:'2026-11-22'}
test('family descriptive publication accepts existing IDs and rejects schedule, dose and verification edits',()=>{
 assert.ok(validateEditableAppContent({schemaVersion:1,items:[item]}))
 assert.equal(validateEditableAppContent({schemaVersion:1,items:[{...item,itemId:'unknown'}]}),null)
 for(const key of ['months','dose','age','unverified','id','optional'])assert.equal(validateEditableAppContent({schemaVersion:1,items:[{...item,patch:{...item.patch,[key]:'changed'}}]}),null)
})
test('family read merge preserves stages, safety flags, dose structure, original data and record IDs',()=>{
 const before=structuredClone(FAMILY_VACCINES),result=mergeFamilyVaccineOverrides(FAMILY_VACCINES,[item])
 assert.deepEqual(FAMILY_VACCINES,before)
 assert.deepEqual(result.map(s=>[s.stage,s.months,s.mandatory.map(x=>x.id),s.optional.map(x=>[x.id,x.unverified])]),before.map(s=>[s.stage,s.months,s.mandatory.map(x=>x.id),s.optional.map(x=>[x.id,x.unverified])]))
 const row=result.flatMap(s=>s.optional).find(r=>r.id==='v_flu');assert.equal(row.name,'Synthetic flu label');assert.equal(row.unverified,true);assert.deepEqual(row.contentSource,{url:item.sourceUrl,date:item.sourceDate})
})
