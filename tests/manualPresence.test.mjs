import test from'node:test'
import assert from'node:assert/strict'
import{presenceSample,currentPresenceCount,PRESENCE_LIMIT}from'../src/admin/presenceMetrics.js'
const now=Date.parse('2026-11-25T23:00:00Z')
test('presence uses unique account IDs and excludes future invalid absent and expired records',()=>{
 const s=presenceSample([{id:'one',ts:now},{id:'one',ts:now},{id:'two',ts:now-180000},{id:'old',ts:now-180001},{id:'future',ts:now+1},{id:'invalid',ts:'bad'},{ts:now},{id:'missing'}],now)
 assert.equal(currentPresenceCount(s,now),2);assert.equal(s.excluded,5);assert.equal(s.partial,false)
 assert.equal(currentPresenceCount(s,now+1),1);assert.equal(currentPresenceCount(s,now+180001),0)
 assert.equal(currentPresenceCount(s,now-1),null)
})
test('presence confirmed empty differs from unavailable and full sample is lower bound only with lookahead',()=>{
 assert.equal(currentPresenceCount(null,now),null);assert.equal(currentPresenceCount(presenceSample([],now),now),0)
 const rows=Array.from({length:PRESENCE_LIMIT+1},(_,i)=>({id:String(i),ts:now}))
 const exact=presenceSample(rows.slice(0,PRESENCE_LIMIT),now),partial=presenceSample(rows,now)
 assert.equal(exact.partial,false);assert.equal(partial.partial,true);assert.equal(partial.scanned,200);assert.equal(currentPresenceCount(partial,now),200)
})
