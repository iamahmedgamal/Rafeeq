import test from 'node:test'
import assert from 'node:assert/strict'
import {busForm,busDraft,validBoundBus} from '../src/admin/hubEditor.js'
import {mergeBusCatalog} from '../src/utils/busCatalog.js'
const before={type:'bus',no:'نقل جماعي 49',targetNo:'نقل جماعي 49',route:'Fictional old route',source:'https://source.example/historical',sourceDocumentDate:'2026-03-12',verifiedAt:'2026-11-20',note:'Keep',fare:'historic',fareVerifiedAt:'2026-11-20',custom:{keep:true}}
const form={...busForm(before),route:'Fictional A – Fictional B',sourceUrl:'https://source.example/manual',sourceDate:'2026-11-24'}
test('bound bus route editing retains exact target and original evidence without transferring old verification',()=>{
 assert.equal(validBoundBus(before),true);const after=busDraft(form,before,'2026-11-24');for(const key of ['no','targetNo','source','sourceDocumentDate','custom','fare'])assert.deepEqual(after[key],before[key]);assert.equal(after.fareVerifiedAt,before.fareVerifiedAt,'this editor does not touch the fare, so its verified day stays')
 const base=[{no:before.no,route:'Bundled route',fareVerifiedAt:'2026-11-20',scheduleVerifiedAt:'2026-11-20'},{no:'M7',route:'Other operator'}],merged=mergeBusCatalog(base,[after]);assert.equal(merged.length,2);assert.equal(merged[0].route,after.route);assert.equal(merged[0].contentEdit.sourceUrl,form.sourceUrl);assert.equal(merged[0].reviewedAt,'');assert.equal(merged[0].fareVerifiedAt,undefined);assert.equal(merged[0].scheduleVerifiedAt,undefined);assert.equal(merged[1].route,'Other operator');assert.equal(mergeBusCatalog(base)[0].route,'Bundled route')
})
test('bound bus editor and reader refuse mismatched identities, missing historical provenance and malformed manual evidence',()=>{
 for(const patch of [{targetNo:'M7',no:'M7'},{targetNo:'نقل جماعي 9999',no:'نقل جماعي 9999'},{no:'نقل جماعي 50'},{source:''},{sourceDocumentDate:'2026-02-30'}])assert.throws(()=>busDraft(form,{...before,...patch},'2026-11-24'))
 const after=busDraft(form,before,'2026-11-24'),base=[{no:before.no,route:'Bundled route'}];for(const contentEdit of [{...after.contentEdit,sourceUrl:'javascript:invalid'},{...after.contentEdit,fields:['targetNo']},{...after.contentEdit,sourceDate:'2099-01-01'}])assert.equal(mergeBusCatalog(base,[{...after,contentEdit}])[0].route,'Bundled route')
})
