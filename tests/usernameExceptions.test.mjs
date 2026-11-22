import test from 'node:test'
import assert from 'node:assert/strict'
import { adminUsername, profileUsername, isStoredUsername, isReservedUsername, usernameMentions, RESERVED_USERNAMES } from '../src/utils/usernames.js'
import { usernameClaimWrites } from '../server/_usernameClaims.js'
import { toFsDoc } from '../server/_firebaseAdmin.js'

test('admin username accepts1 through64 ASCII characters with no silent truncation or invalid stripping',()=>{
 for(const name of ['a','ab','admin', 'u'.repeat(64)])assert.equal(adminUsername(name),name)
 assert.equal(adminUsername(' LONG_Name '),'long_name')
 for(const name of ['', 'a'.repeat(65),'two words','bad/name','اسم',null,42])assert.equal(adminUsername(name),null)
})
test('existing short/long assigned names survive unrelated own-profile changes, not new ordinary claims',()=>{
 for(const current of ['a','ab','u'.repeat(64)]){
  assert.deepEqual(profileUsername(current,current),{ok:true,username:current,retained:true})
  assert.deepEqual(profileUsername(undefined,current),{ok:true,username:current,retained:true})
 }
 assert.equal(profileUsername('ab','ordinary').ok,false)
 assert.equal(profileUsername('x'.repeat(64),'ordinary').ok,false)
 assert.equal(profileUsername('newname','ordinary').username,'newname')
 assert.equal(isStoredUsername('bad/name'),false)
})
test('mentions preserve exact short/64-character identities and do not route long tokens to a prefix account',()=>{
 const long='u'.repeat(64),invalid='v'.repeat(65),text=`Hi @a, @${long}! mail person@ordinary.test @${invalid}`
 assert.deepEqual(usernameMentions(text).handles,['a',long])
 assert.equal(usernameMentions(text).parts.map(p=>p.text).join(''),text)
 assert.deepEqual(usernameMentions('@same @SAME').handles,['same'])
 assert.equal(usernameMentions('@a @b @c @d @e @f').handles.length,5)
})
test('reserved names cover core roles, spoof variants and premium patterns without reserving personal names',()=>{
 assert.ok(RESERVED_USERNAMES.length>80)
 for(const name of ['admin','_admin2','rafeeq_team','support123','aaa','11111','123456','abcdef','vip','my_custom'])assert.equal(isReservedUsername(name,['my_custom']),true)
 for(const name of ['ahmedgamal','mohamedali','family_helper','metrofan'])assert.equal(isReservedUsername(name),false)
})
const args={base:'http://local.invalid/documents',headers:{},projectId:'local',uid:'mine',previous:'before',next:'after',nowIso:'2026-11-22T12:00:00Z'}
test('registry preconditions protect new claim and old-name deletion, without deleting another owner',async()=>{
 for(const oldOwner of ['mine','other']){
  const fetcher=async url=>url.endsWith('/after')?Response.json({}, {status:404}):Response.json({fields:toFsDoc({uid:oldOwner}),updateTime:'previous-version'})
  const result=await usernameClaimWrites({...args,fetcher});assert.equal(result.ok,true)
  const claim=result.writes.at(-1);assert.equal(claim.currentDocument.exists,false)
  const deletion=result.writes.find(w=>w.delete);assert.equal(!!deletion,oldOwner==='mine')
  if(deletion)assert.equal(deletion.currentDocument.updateTime,'previous-version')
 }
})
test('unavailable or already-owned registry entry cannot become an availability claim',async()=>{
 for(const fetcher of [async()=>Response.json({}, {status:503}),async()=>Response.json({fields:toFsDoc({uid:'other'}),updateTime:'x'})]){
  const result=await usernameClaimWrites({...args,fetcher});assert.equal(result.ok,false);assert.equal(result.writes,undefined)
 }
})
