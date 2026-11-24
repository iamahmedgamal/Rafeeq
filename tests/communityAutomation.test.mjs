import test from 'node:test'
import assert from 'node:assert/strict'
import {reviewCommunitySample} from '../server/_communityAutomation.js'
test('review sample flags exact long normalized duplicates without body disclosure or mutations',()=>{
 const text='Fictional repeated content that is long enough to warrant manual review only'
 const posts=[{id:'a',body:text},{id:'b',body:text.toUpperCase()},{id:'short',body:'hi'},{id:'hidden',body:text,hidden:true}]
 const original=JSON.stringify(posts),r=reviewCommunitySample(posts,[])
 assert.deepEqual(r.candidates.map(x=>x.postId),['a','b']);assert.equal(JSON.stringify(posts),original);assert.ok(!JSON.stringify(r).includes(text));assert.equal(r.summary.candidateCount,2)
})
test('review priorities preserve target identity and skip resolved/comments/unbound reports',()=>{
 const r=reviewCommunitySample([],[{id:'1',postId:'a',targetType:'post',reason:'spam'},{id:'2',postId:'z',targetType:'post',reason:'personal_info'},{id:'3',postId:'c',targetType:'comment',reason:'abuse'},{id:'4',postId:'d',targetType:'post',status:'resolved'},{id:'5',postId:'e'}])
 assert.deepEqual(r.candidates.map(x=>x.postId),['z','a']);assert.deepEqual(r.candidates[0].reportIds,['2'])
})
