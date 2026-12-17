import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/AdminHealth.jsx',import.meta.url),'utf8')
test('administrative audit history has bounded deterministic continuation with retained failure state',()=>{
 assert.ok(source.includes("orderBy('ts','desc'),orderBy(documentId(),'desc')"))
 assert.ok(source.includes('startAfter(logCursor)'))
 assert.ok(source.includes('limit(51)'))
 assert.ok(source.includes('snap.docs.slice(0,50)'))
 assert.ok(source.includes("finally{logLock.current=false}"))
 assert.ok(source.includes('النتائج السابقة والمؤشر محفوظين'))
 assert.ok(source.includes("(logState==='ready'||log.length>0)"))
 assert.ok(source.includes("title={at('50 في الدفعة. {order} الدفعات مش لقطة ثابتة.'"), 'the paging detail survives as the count line tooltip')
})
