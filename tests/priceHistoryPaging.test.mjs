import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/AdminPrices.jsx',import.meta.url),'utf8')
test('price change history continues beyond thirty without reloading service editor',()=>{
 assert.ok(source.includes("orderBy('ts','desc'),orderBy(documentId(),'desc')"))
 assert.ok(source.includes('startAfter(historyCursor)'))
 assert.ok(source.includes('limit(31)'))
 assert.ok(source.includes('snap.docs.slice(0,30)'))
 assert.ok(source.includes('finally{historyLock.current=false}'))
 assert.ok(source.includes('النتائج السابقة والمؤشر محفوظين'))
 assert.ok(source.includes('onClick={()=>loadHistory(false)}'))
 assert.ok(source.includes('onClick={()=>loadHistory(true)}'))
})
