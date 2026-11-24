import test from 'node:test'
import assert from 'node:assert/strict'
import {parseVaultDays,vaultDaysSnapshot,commitVaultDays} from '../src/admin/vaultAlertSettings.js'
test('vault days parse without silent zero/filter and keep empty separate from disable',()=>{
 assert.deepEqual(parseVaultDays('30،15,0,15'),[30,15,0]);assert.deepEqual(parseVaultDays(''),[])
 for(const value of ['30,','bad','-1','1.5','9007199254740992'])assert.throws(()=>parseVaultDays(value))
 assert.deepEqual(vaultDaysSnapshot({}),{});assert.deepEqual(vaultDaysSnapshot({vaultAlertDays:[]}),{vaultAlertDays:[]})
})
test('vault days isolate field, reject stale and use atomic settings/audit',async()=>{
 let current={vaultAlertDays:[30,1],unrelated:{keep:true}},writes=[]
 const transaction={get:async()=>({exists:()=>true,data:()=>current}),set:(...args)=>writes.push(args)},args={transaction,ref:'settings',auditRef:'audit',expected:{vaultAlertDays:[30,1]},after:[15,0],actor:'synthetic',timestamp:'now'}
 await commitVaultDays(args);assert.deepEqual(writes[0],['settings',{vaultAlertDays:[15,0]},{merge:true}]);assert.deepEqual(writes[1][1].before,args.expected)
 writes=[];current={vaultAlertDays:[7]};await assert.rejects(()=>commitVaultDays(args));assert.equal(writes.length,0)
})
