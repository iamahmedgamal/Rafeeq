import assert from 'node:assert/strict'
import test from 'node:test'
import {cachedSchoolPayload,readSchoolSource,schoolBulkPayload,SCHOOL_MANAGED_LIMIT} from '../src/utils/schoolSourceRead.js'

test('school source read distinguishes successful empty data from failure and bounds held transport',async()=>{
 assert.deepEqual(await readSchoolSource(async()=>[]),{state:'ready',value:[]})
 assert.deepEqual(await readSchoolSource(async()=>{throw Object.assign(new Error('quota'),{code:'resource-exhausted'})}),{state:'failed',value:null})
 let resolve;const pending=new Promise(r=>{resolve=r});const result=await readSchoolSource(()=>pending,5);assert.equal(result.state,'failed');resolve(['late']);assert.equal(result.value,null)
 assert.deepEqual(await readSchoolSource(()=>['fresh']),{state:'ready',value:['fresh']})
 assert.equal(SCHOOL_MANAGED_LIMIT,100)
})
test('school bulk successful absence and explicit empty replace old cache; malformed data does not',()=>{
 assert.deepEqual(schoolBulkPayload({exists:()=>false}),{items:[],syncedAt:''})
 assert.deepEqual(schoolBulkPayload({exists:()=>true,data:()=>({items:[],syncedAt:'2026-11-23'})}),{items:[],syncedAt:'2026-11-23'})
 for(const items of [null,{},[null],[[]]])assert.throws(()=>schoolBulkPayload({exists:()=>true,data:()=>({items})}))
 assert.deepEqual(cachedSchoolPayload('{bad'),{items:[],syncedAt:''})
 assert.deepEqual(cachedSchoolPayload(JSON.stringify({items:[{id:'fictional',name:'fixture'}],syncedAt:23})),{items:[{id:'fictional',name:'fixture'}],syncedAt:''})
})
