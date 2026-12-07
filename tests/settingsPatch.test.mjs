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

test('fields this build no longer reads are deleted on the next settings save',async()=>{
 let current={notice:'old',adsEnabled:true,tariffsUpdatedAt:'نوفمبر 2026'},writes=[]
 const transaction={get:async()=>({exists:()=>true,data:()=>current}),set:(...args)=>writes.push(args)}
 const retire={adsEnabled:'DELETE',tariffsUpdatedAt:'DELETE'}
 await commitSettingsPatch({transaction,ref:'settings',auditRef:'audit',expected:{notice:'old'},after:{notice:'new'},actor:'fixture',timestamp:'now',section:'general',retire})
 const removed=writes.find(w=>w[1]&&Object.values(w[1]).includes('DELETE'))
 // only the keys that are actually on the document are written, and they are deleted rather than blanked
 assert.deepEqual(removed[1],{adsEnabled:'DELETE',tariffsUpdatedAt:'DELETE'})
 assert.deepEqual(writes.at(-1)[1].retired,['adsEnabled','tariffsUpdatedAt'])
})

test('a field that is already gone is not written again',async()=>{
 let current={notice:'old'},writes=[]
 const transaction={get:async()=>({exists:()=>true,data:()=>current}),set:(...args)=>writes.push(args)}
 await commitSettingsPatch({transaction,ref:'settings',auditRef:'audit',expected:{notice:'old'},after:{notice:'new'},actor:'fixture',timestamp:'now',section:'general',retire:{adsEnabled:'DELETE'}})
 assert.equal(writes.length,2)
 assert.deepEqual(writes.at(-1)[1].retired,[])
})
