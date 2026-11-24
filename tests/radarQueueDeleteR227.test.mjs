import test from 'node:test'
import assert from 'node:assert/strict'
import {commitRadarQueueDelete} from '../src/admin/radarQueueDelete.js'
const before={mode:'gov',title:'Fictional candidate',summary:'Reviewed body',status:'pending'}
test('radar removal atomically records exact reviewed snapshot and refuses missing/changed/knowledge records',async()=>{
 let current=before;const writes=[],transaction={get:async()=>({exists:()=>!!current,data:()=>current}),delete:ref=>writes.push(['delete',ref]),set:(ref,data)=>writes.push(['set',ref,data])},args={transaction,ref:{id:'fictional'},auditRef:{id:'audit'},expected:before,actor:'staff@example.test',timestamp:'fixture'}
 await commitRadarQueueDelete(args);assert.equal(writes.length,2);assert.equal(writes[1][2].before,before)
 for(const value of [null,{...before,title:'Concurrent change'},{...before,status:'published'},{...before,knowledgeCandidate:true}]){current=value;writes.length=0;await assert.rejects(commitRadarQueueDelete(args));assert.equal(writes.length,0)}
})
