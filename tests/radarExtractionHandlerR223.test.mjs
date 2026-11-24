import test from 'node:test'
import assert from 'node:assert/strict'
import handler,{extractStructuredWebItems} from '../api/radar.js'
import {PUBLIC_PAGE_MAX_BYTES} from '../server/_publicPage.js'
const call=async(body)=>{const response={status(n){this.code=n;return this},json(value){this.value=value;return this},setHeader(){},end(){}};await handler({method:'POST',headers:{authorization:'Bearer synthetic-test'},body},response);return response}
test('actual extraction handler bounds pasted input and modes, rejects unsafe destinations without network and does not invent source',async()=>{
 const old=process.env.CRON_SECRET;process.env.CRON_SECRET='synthetic-test'
 try{
  assert.equal((await call({url:'http://127.0.0.1/'})).code,400)
  assert.equal((await call({rawText:'x'.repeat(PUBLIC_PAGE_MAX_BYTES+1)})).code,400)
  assert.equal((await call({rawText:'Fictional sufficiently long source text for review',targetMode:'unsupported'})).code,400)
  const response=await call({rawText:'Fictional sufficiently long source text for review',targetMode:'gov'});assert.equal(response.code,200);assert.equal(response.value.items.length,1);assert.equal(response.value.items[0].link,'');assert.equal(response.value.items[0].isVerifiedSource,false)
  assert.equal(extractStructuredWebItems('Fictional sufficiently long source text for review','gov','')[0].sourceUrl,'')
 }finally{if(old===undefined)delete process.env.CRON_SECRET;else process.env.CRON_SECRET=old}
})
