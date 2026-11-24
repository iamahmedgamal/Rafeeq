import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const s=fs.readFileSync(new URL('../src/admin/ProductHistory.jsx',import.meta.url),'utf8')
test('product decision history is identity-bound and paged without claiming complete restoration',()=>{
 assert.match(s,/collection\(db,'products',productId,'history'\)/);assert.match(s,/orderBy\(documentId\(\)\)/);assert.match(s,/startAfter\(cursor\)/);assert.match(s,/limit\(26\)/);assert.match(s,/slice\(0,25\)/)
 assert.match(s,/request!==epoch.current/);assert.match(s,/new Map/);assert.match(s,/مش نسخة كاملة/);assert.match(s,/مفيش استعادة تلقائية/)
 assert.match(s,/row.listed===true/);assert.match(s,/row.listed===false/)
})
