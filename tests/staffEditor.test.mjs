import test from 'node:test'
import assert from 'node:assert/strict'
import {staffDraft,commitStaffChange} from '../src/admin/staffEditor.js'
const actor={email:'manager@example.test',role:'superadmin'},before={role:'admin',perms:{tickets:true,legacy:true},custom:{keep:true}}
test('staff edit keeps unknown grants/data and requires exact supported actor/target',()=>{
 const next=staffDraft({email:' TARGET@EXAMPLE.TEST ',role:'moderator',perms:{tickets:true}},before,actor)
 assert.equal(next.email,'target@example.test');assert.equal(next.after.perms.legacy,true);assert.deepEqual(next.after.custom,before.custom)
 for(const email of [actor.email,'iamahmedgamal.ag@gmail.com','rafeeqapp.eg@gmail.com','bad/email@example.test'])assert.throws(()=>staffDraft({email,role:'admin'},before,actor))
 for(const role of ['superadmin','community_mod','made-up'])assert.throws(()=>staffDraft({email:'target@example.test',role},before,actor))
 assert.throws(()=>staffDraft({email:'target@example.test',role:'admin'},{role:'superadmin'},actor))
 assert.throws(()=>staffDraft({email:'target@example.test',role:'admin'},{role:'admin',perms:[]},actor))
})
test('staff transaction rejects changed baseline and writes targeted audit atomically',async()=>{
 const writes=[],ref={id:'target@example.test'},auditRef={id:'audit'},tx={get:async()=>({exists:()=>true,data:()=>before}),set:(...x)=>writes.push(x),delete:(...x)=>writes.push(x)}
 await assert.rejects(()=>commitStaffChange({transaction:tx,ref,auditRef,expected:{role:'admin'},after:null,actor}));assert.equal(writes.length,0)
 await commitStaffChange({transaction:tx,ref,auditRef,expected:before,after:null,actor,timestamp:1});assert.equal(writes.length,2);assert.equal(writes[1][1].target,ref.id);assert.deepEqual(writes[1][1].before,before);assert.equal(writes[1][1].after,null)
})

test('users and AI grants are explicit and preserve unknown permissions',()=>{
 const allowed=staffDraft({email:'target@example.test',role:'admin',perms:{tickets:true,users:true,ai:true}},before,actor).after;assert.equal(allowed.perms.users,true);assert.equal(allowed.perms.ai,true);assert.equal(allowed.perms.legacy,true);
 const removed=staffDraft({email:'target@example.test',role:'admin',perms:{tickets:true,users:false,ai:false}},allowed,actor).after;assert.equal(removed.perms.users,false);assert.equal(removed.perms.ai,false);assert.equal(removed.perms.legacy,true);
})

test('the renamed owner address is protected like the other owner addresses', async () => {
  const { OWNER_EMAILS } = await import('../src/config.js')
  assert.ok(OWNER_EMAILS.includes('ahmedgamalhq@gmail.com'))
  const rules = (await import('node:fs')).readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  assert.equal((rules.match(/ahmedgamalhq@gmail\.com/g) || []).length, 2)
})
