import test from 'node:test'
import assert from 'node:assert/strict'
import { editSupportReply } from '../server/_supportReplies.js'
import { fromFsDoc, toFsDoc } from '../server/_firebaseAdmin.js'
import { readFileSync } from 'node:fs'
const base='http://local.invalid/documents',prefix='projects/local/databases/(default)/documents/'
const initial={base,headers:{},projectId:'local',actor:{ok:true,email:'staff@example.test'},ticketId:'ticket',messageId:'reply',text:'New reply',expectedText:'Old reply',nowIso:'2026-11-22T11:45:00Z'}
function fake({message={},ticket={},commitStatus=200,commitBody={}}={}){
 const calls=[]
 const fetcher=async(url,init={})=>{
  calls.push({url,...init})
  if(url===base+':commit')return Response.json(commitBody, {status:commitStatus})
  if(url.endsWith(':runQuery'))return Response.json([{document:{name:prefix+'tickets/ticket/thread/reply'}}])
  return Response.json({name:prefix+(url.endsWith('/reply')?'tickets/ticket/thread/reply':'tickets/ticket'),updateTime:'2026-11-22T11:00:00Z',fields:toFsDoc(url.endsWith('/reply')?{by:'staff',staff:'staff@example.test',text:'Old reply',...message}:{uid:'customer',status:'closed',unreadUser:false,lastBy:'staff',lastReply:'Old reply',...ticket})})
 }
 return {fetcher,calls}
}
test('support edit changes only text/preview and atomically creates private original/replacement audit',async()=>{
 const f=fake(),r=await editSupportReply({...initial,...f});assert.equal(r.status,200)
 const writes=JSON.parse(f.calls.find(c=>c.url.endsWith(':commit')).body).writes
 assert.equal(writes.length,3)
 assert.deepEqual(fromFsDoc(writes[0].update),{text:'New reply'})
 assert.deepEqual(fromFsDoc(writes[1].update),{lastReply:'New reply'})
 assert.ok(writes[0].currentDocument.updateTime);assert.ok(writes[1].currentDocument.updateTime)
 const audit=fromFsDoc(writes[2].update);assert.equal(audit.previousText,'Old reply');assert.equal(audit.nextText,'New reply');assert.equal(audit.by,initial.actor.email)
 assert.ok(writes[2].update.name.includes('/auditLog/'));assert.equal(writes[2].currentDocument.exists,false)
 assert.deepEqual(writes[2].update.fields.ts,{timestampValue:initial.nowIso})
 assert.doesNotMatch(JSON.stringify(writes.slice(0,2)),/editedAt|editedBy|unreadUser|status|updatedAt/)
})
test('support editor never changes a customer message, another staff reply or unattributed legacy reply',async()=>{
 for(const message of [{by:'user'},{staff:'other@example.test'},{staff:null}]){
  const f=fake({message}),r=await editSupportReply({...initial,...f});assert.equal(r.status,403);assert.equal(f.calls.some(c=>c.url.endsWith(':commit')),false)
 }
})
test('stale support editor and invalid input do not write',async()=>{
 for(const patch of [{expectedText:'Stale'},{text:''},{text:'x'.repeat(901)},{ticketId:'bad/path'},{actor:{ok:false,email:'staff@example.test'}}]){
  const f=fake(),r=await editSupportReply({...initial,...f,...patch});assert.ok([400,403,409].includes(r.status));assert.equal(f.calls.some(c=>c.url.endsWith(':commit')),false)
 }
})
test('support edit keeps a user-owned list preview and reports atomic conflict instead of success',async()=>{
 const f=fake({ticket:{lastBy:'user'}}),r=await editSupportReply({...initial,...f});assert.equal(r.status,200)
 assert.equal(JSON.parse(f.calls.find(c=>c.url.endsWith(':commit')).body).writes.length,2)
 const conflict=fake({commitStatus:409});assert.equal((await editSupportReply({...initial,...conflict})).status,409)
})
test('Firestore HTTP400 stale-version preconditions are reported as a conflict',async()=>{
 const f=fake({commitStatus:400,commitBody:{error:{status:'FAILED_PRECONDITION'}}})
 assert.equal((await editSupportReply({...initial,...f})).status,409)
})
test('support edit uses tickets permission inside the existing endpoint, without adding a client edit rule',()=>{
 const source=readFileSync('api/community.js','utf8');assert.match(source,/action === 'admin_edit_support_reply' \? 'tickets'/)
 const rules=readFileSync('firestore.rules','utf8');const thread=rules.slice(rules.indexOf('match /thread/{mid}'),rules.indexOf('match /users/{uid}'))
 assert.doesNotMatch(thread,/allow update|allow write/)
})
