import {test} from 'node:test'
import assert from 'node:assert/strict'
import {setCommunityBookmark} from '../server/_communityBookmark.js'
import {parseAdminPoints,validAdminPointsReason} from '../src/utils/adminPoints.js'
const base='https://example.invalid/firestore',uid='member',postId='post'
const original={fields:{uid:{stringValue:uid},postId:{stringValue:postId}},updateTime:'2026-12-26T00:00:00Z'}
const post={fields:{status:{stringValue:'active'},uid:{stringValue:'author'}}}
async function run(seq,bookmarked){
 const calls=[]
 const result=await setCommunityBookmark({base,headers:{},uid,postId,bookmarked,nowIso:'2026-12-26T00:00:00Z',fetcher:async(url,options)=>{calls.push({url,options});assert.ok(seq.length);const [status,json]=seq.shift();return {status,ok:status>=200&&status<300,json:async()=>json}}})
 assert.equal(seq.length,0)
 return {result,calls}
}
test('GET upstream fail does not create bookmark',async()=>{const {result,calls}=await run([[503]]);assert.equal(result.status,503);assert.equal(calls.length,1)})
test('failed DELETE never reports saved state',async()=>{const {result,calls}=await run([[200,original],[403]]);assert.equal(result.status,503);assert.match(calls[1].url,/currentDocument.updateTime=/)})
test('failed PATCH never reports success',async()=>{const {result}=await run([[404],[200,post],[503]],true);assert.equal(result.status,503)})
test('cannot save nonexistent or hidden post',async()=>{assert.equal((await run([[404],[404]],true)).result.status,404);assert.equal((await run([[404],[200,{fields:{status:{stringValue:'hold'},uid:{stringValue:'other'}}}]],true)).result.status,404)})
test('explicit repeated save/unsave idempotent',async()=>{assert.equal((await run([[200,original]],true)).result.body.bookmarked,true);assert.equal((await run([[404]],false)).result.body.bookmarked,false)})
test('legacy toggle success checked with conditional write',async()=>{const {result,calls}=await run([[404],[200,post],[200]]);assert.equal(result.body.bookmarked,true);assert.match(calls[2].url,/currentDocument.exists=false/);assert.equal((await run([[200,original],[200]])).result.body.bookmarked,false)})
test('concurrency conflict and wrong document fail closed',async()=>{assert.equal((await run([[404],[200,post],[412]],true)).result.status,409);assert.equal((await run([[200,{...original,fields:{...original.fields,uid:{stringValue:'other'}}}]],false)).result.status,409)})
test('reject fractional and malformed points, keep valid legacy numeric strings',()=>{for(const value of [null,true,false,'', 'bad', '1.5',1.5,-1,1e7+1,Infinity,NaN,{},'1e3'])assert.equal(parseAdminPoints(value),null);for(const value of [0,12,1e7,'12',' 42 '])assert.equal(parseAdminPoints(value),Number(value))})
test('reason must be an actual nonblank string',()=>{for(const value of [null,{},123,'  ','ab'])assert.equal(validAdminPointsReason(value),false);assert.equal(validAdminPointsReason('manual correction'),true)})
