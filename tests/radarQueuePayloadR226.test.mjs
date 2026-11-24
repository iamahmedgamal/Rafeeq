import test from 'node:test'
import assert from 'node:assert/strict'
import {radarQueuePayload} from '../src/admin/radarQueuePayload.js'
const input={mode:'gov',title:'Fictional service',summary:'Fictional candidate body',sourceUrl:'https://source.example/candidate',verifiedAt:'2099-01-01',fare:'Unverified price'},options={reviewer:'staff@example.test',timestamp:'synthetic'}
test('candidate publication does not invent source, verified date, fee, route or documents',()=>{const [row]=radarQueuePayload(input,options);assert.equal(row.data.verifiedAt,undefined);assert.equal(row.data.link,input.sourceUrl);assert.deepEqual(row.data.fees,[]);assert.deepEqual(row.data.docs,[]);assert.equal(row.data.contentEdit.verification,'unconfirmed');assert.equal(row.data.contentEdit.sourceDate,'');for(const patch of [{sourceUrl:''},{sourceUrl:'http://source.example'},{summary:''},{mode:'unknown'}])assert.throws(()=>radarQueuePayload({...input,...patch},options))})
test('transport and school candidates require their actual identities and never synthesize them',()=>{
 for(const mode of ['transit','trains','schools','family'])assert.throws(()=>radarQueuePayload({...input,mode},options))
 const [bus]=radarQueuePayload({...input,mode:'transit',no:'Fictional bus',route:'Fictional route'},options);assert.equal(bus.data.fare,undefined);assert.equal(bus.data.currentOperationConfirmed,false)
 const [train]=radarQueuePayload({...input,mode:'trains',no:'Fictional train',route:'Fictional line',stops:['A','B']},options);assert.equal(train.data.price,undefined);assert.equal(train.data.dep,'');assert.equal(train.data.sourceUrl,input.sourceUrl)
 const [school]=radarQueuePayload({...input,mode:'schools',area:'Fictional area'},options);assert.equal(school.data.verifiedAt,undefined)
})
