import {test} from 'node:test'
import assert from 'node:assert/strict'
import {moderationCapabilities} from '../server/_communityCapabilities.js'
import {canUseCommunityAdmin} from '../src/utils/communityAdminAccess.js'
test('explicit grant independent of tickets, legacy restriction preserved',()=>{
  assert.equal(canUseCommunityAdmin({role:'admin',perms:{community:true}}),true)
  assert.equal(canUseCommunityAdmin({role:'community_mod',perms:{tickets:true}}),true)
  assert.equal(canUseCommunityAdmin({role:'community_mod',perms:{tickets:true,community:false}}),false)
  assert.equal(canUseCommunityAdmin({role:'admin',perms:{tickets:true}}),false)
})
test('self capability requests only community from the existing authority',async()=>{
 const req={body:{uid:'other',role:'owner'},headers:{authorization:'Bearer test'}}
 const result=await moderationCapabilities(req,async(actual,perm,options)=>{
  assert.equal(actual,req);assert.equal(perm,'community');assert.equal(options.communityMod,true);assert.equal(options.strictRead,true)
  return {ok:true,role:'community_mod',uid:'actual'}
 })
 assert.deepEqual(result,{status:200,body:{ok:true,canModerateCommunity:true}})
})
test('denial and unknown auth never grant',async()=>{
 assert.deepEqual(await moderationCapabilities({},async()=>({ok:false,status:403})),{status:200,body:{ok:true,canModerateCommunity:false}})
 assert.equal((await moderationCapabilities({},async()=>({ok:false,status:401}))).status,401)
 assert.equal((await moderationCapabilities({},async()=>({ok:false,status:503}))).status,503)
 assert.equal((await moderationCapabilities({},async()=>{throw Error('offline')})).status,503)
})
