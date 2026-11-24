import test from 'node:test'
import assert from 'node:assert/strict'
import {reviewSchoolSample} from '../server/_schoolAutomation.js'
test('school comparison binds exact unique identities, not names, and reports fields without publishing values',()=>{
 const imported=[{id:'same',name:'Fictional changed',fees:'200'},{id:'duplicate',name:'A'},{id:'duplicate',name:'B'},{id:'other',name:'Shared name'}],current=[{id:'same',name:'Fictional previous',fees:'100'},{id:'duplicate',name:'C'},{id:'unmatched',name:'Shared name'}],copy=JSON.stringify([imported,current])
 const r=reviewSchoolSample(imported,current);assert.deepEqual(r.candidates,[{schoolId:'same',fields:['name','fees']}]);assert.equal(r.summary.ambiguousCount,1);assert.equal(r.summary.unmatched,1);assert.equal(JSON.stringify([imported,current]),copy);assert.ok(!JSON.stringify(r).includes('200'))
})
test('school comparison rejects malformed/oversized snapshots and does not hide unsupported field data as success candidates',()=>{
 assert.throws(()=>reviewSchoolSample(null,[]));assert.throws(()=>reviewSchoolSample(Array(1001).fill({id:'x'}),[]));assert.throws(()=>reviewSchoolSample([null],[]));const r=reviewSchoolSample([{id:'x',name:{invalid:true}}],[{id:'x',name:'name'}]);assert.equal(r.summary.unsupported,1);assert.equal(r.candidates.length,0)
})
