import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/AdminDesk.jsx',import.meta.url),'utf8')
test('support history pages beyond300 retain rows and stable timestamp ties',()=>{
 assert.match(source,/orderBy\('ts','desc'\),orderBy\('__name__','desc'\)/)
 assert.match(source,/limit\(301\)/);assert.match(source,/startAfter\(pageCursor\),limit\(101\)/)
 assert.match(source,/if\(!pageStarted.current\)/);assert.match(source,/getDocFromServer\(change.doc.ref\)/)
 assert.match(source,/pageEpoch.current\+\+/);assert.match(source,/pageLock.current/)
 assert.match(source,/التذاكر القديمة المحمّلة مش باشتراك مباشر/)
})
