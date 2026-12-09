import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getTicketReceiptKey } from '../src/utils/tickets.js'
const source=readFileSync('src/App.jsx','utf8')
const ticketWrite=readFileSync('src/utils/ticketWrite.js','utf8')
const start=source.indexOf('function Support(')
const support=source.slice(start,source.indexOf('\nfunction ',start+1))
// التعاقد اتغير: الرد بقى بيمر على ticketWrite.js، والملف ده هو اللي بيعمل الـbatch الواحد
// وبيقرا الرد من السيرفر قبل ما يرجّع نجاح. التست بيقرا الاتنين مع بعض عشان يفضل بيثبت نفس الحاجة.
test('owner support reply atomically saves the message and reopens the active ticket',()=>{
 const reply=support.slice(support.indexOf('const reply='),support.indexOf('const box='))
 const helper=ticketWrite.slice(ticketWrite.indexOf('export async function writeTicketReply'),ticketWrite.indexOf('export const TICKET_NOT_CONFIRMED'))
 assert.match(reply,/await writeTicketReply\(\{db,ticketId:cur\.id,text\}\);setDraft\(''\)/)
 assert.match(helper,/writeBatch\(db\)/);assert.match(helper,/batch\.set\(/);assert.match(helper,/batch\.update\(/)
 assert.match(helper,/await batch\.commit\(\)/)
 assert.match(helper,/readBack\(fs, threadRef\)/,'a resolved commit is not proof the thread document exists: the read-back decides')
 assert.match(ticketWrite,/getDocFromServer/,'and the read-back is a server read, not the cache')
 assert.doesNotMatch(reply,/await addDoc|await updateDoc/)
})
test('support creates and replies are locked against rapid repeats and show failed sends without clearing drafts',()=>{
 assert.match(support,/if\(pending\.current\)return/)
 assert.match(support,/pending\.current\|\|!text/)
 assert.match(support,/disabled=\{busy\|\|!draft\.trim\(\)\}/)
 assert.match(support,/maxLength=\{900\}/)
 assert.match(support,/النص لسه موجود/)
})
test('support history distinguishes server, cached, loading and failed reads and cannot show a prior owner source',()=>{
 assert.match(source,/source\.uid===u\?\.uid\?source/)
 assert.match(source,/state:snapshot\.metadata\.fromCache\?'cached':'ready'/)
 assert.match(support,/!tickets\.length&&!nw&&listState==='ready'/)
 assert.match(support,/listState==='error'/);assert.match(support,/threadSource\.ticketId===sel\?threadSource\.items:\[\]/)
 assert.doesNotMatch(support,/countryName='🇪🇬 مصر'/)
})
test('read receipts make one automatic attempt per reply and expose an explicit retry on failure',()=>{
 assert.match(support,/receiptAttempts\.current\.has\(receiptKey\)/)
 assert.match(support,/receiptAttempts\.current\.add\(receiptKey\)/)
 assert.match(support,/\{unreadUser:false\}/)
 assert.match(support,/setReceiptRevision\(value=>value\+1\)/)
 assert.doesNotMatch(support,/cur\.status==='open'/)
})
test('receipt keys cover the owner on open, answered and closed tickets, never a different owner',()=>{
 for(const status of ['open','answered','closed']){
  const ticket={id:'one',uid:'mine',status,unreadUser:true,updatedAt:{seconds:1,nanoseconds:2}}
  assert.ok(getTicketReceiptKey(ticket,'mine'))
  assert.equal(getTicketReceiptKey(ticket,'other'),null)
  assert.equal(getTicketReceiptKey(ticket,null),null)
  assert.equal(getTicketReceiptKey({...ticket,unreadUser:false},'mine'),null)
  assert.equal(getTicketReceiptKey({...ticket,unreadUser:'true'},'mine'),null)
 }
})
test('a new staff reply or manual retry gets a new key, while an optimistic rollback retains its key',()=>{
 const ticket={id:'one',uid:'mine',unreadUser:true,updatedAt:{seconds:1,nanoseconds:2}}
 const key=getTicketReceiptKey(ticket,'mine')
 assert.equal(key,getTicketReceiptKey({...ticket},'mine'))
 assert.notEqual(key,getTicketReceiptKey({...ticket,updatedAt:{seconds:1,nanoseconds:3}},'mine'))
 assert.notEqual(key,getTicketReceiptKey(ticket,'mine',1))
 assert.equal(getTicketReceiptKey(null,'mine'),null)
})
