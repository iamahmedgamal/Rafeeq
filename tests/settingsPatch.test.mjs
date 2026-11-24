import test from 'node:test'
import assert from 'node:assert/strict'
import {changedSettings,settingsFieldSnapshot,commitSettingsPatch} from '../src/admin/settingsPatch.js'
test('settings patch compares rendered baseline, so untouched defaults are not written',()=>{
 assert.deepEqual(changedSettings({notice:'',cost:39},{notice:'Fictional',cost:39}),{notice:'Fictional'})
 assert.deepEqual(settingsFieldSnapshot({other:1},['notice']),{})
 assert.deepEqual(changedSettings({x:1,y:2},{x:3,y:4},['x']),{x:3})
})
test('settings atomic patch rejects touched-field conflict and allows unrelated concurrent edits',async()=>{
 let current={notice:'old',unrelated:'concurrent'},writes=[]
 const transaction={get:async()=>({exists:()=>true,data:()=>current}),set:(...args)=>writes.push(args)},args={transaction,ref:'settings',auditRef:'audit',expected:{notice:'old'},after:{notice:'new'},actor:'fixture',timestamp:'now',section:'general'}
 await commitSettingsPatch(args);assert.deepEqual(writes[0],['settings',{notice:'new'},{merge:true}]);assert.deepEqual(writes[1][1].keys,['notice']);assert.deepEqual(writes[1][1].before,{notice:'old'})
 writes=[];current={notice:'concurrent'};await assert.rejects(()=>commitSettingsPatch(args));assert.equal(writes.length,0)
 await assert.rejects(()=>commitSettingsPatch({...args,after:{}}))
})
