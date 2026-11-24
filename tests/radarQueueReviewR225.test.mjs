import test from 'node:test'
import assert from 'node:assert/strict'
import {assertReviewedRadarQueue,RADAR_QUEUE_DESTINATIONS} from '../src/admin/radarQueueReview.js'
const before={mode:'gov',title:'Fictional candidate',status:'pending',summary:'Fictional reviewed body',sourceUrl:'https://source.example/record',custom:{keep:true}}
test('radar publication binds every reviewed queue field, not only pending status',()=>{
 assert.doesNotThrow(()=>assertReviewedRadarQueue(before,before))
 for(const current of [null,{...before,status:'published'},{...before,title:'Changed'},{...before,summary:'Changed'},{...before,sourceUrl:'https://different.example/'},{...before,custom:{keep:false}}])assert.throws(()=>assertReviewedRadarQueue(current,before))
})
test('unsupported and separate knowledge publication flows do not enter general queue publication',()=>{for(const mode of Object.keys(RADAR_QUEUE_DESTINATIONS))assert.doesNotThrow(()=>assertReviewedRadarQueue({...before,mode},{...before,mode}));for(const row of [{...before,mode:'unknown'},{...before,knowledgeCandidate:true}])assert.throws(()=>assertReviewedRadarQueue(row,row))})
