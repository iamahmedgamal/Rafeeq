import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/admin/AdminProducts.jsx',import.meta.url),'utf8')
test('pending product suggestions have explicit stable pages instead of a hard100-record ceiling',()=>{
 assert.match(source,/where\('status','==','pending'\),orderBy\(documentId\(\)\)/)
 assert.match(source,/append&&pendingCursor\?\[startAfter\(pendingCursor\)\]/)
 assert.match(source,/limit\(51\).*slice\(0,50\)/)
 assert.match(source,/setPendingMore\(snapshot.docs.length>50\)/)
 assert.match(source,/new Map\(\[\.\.\.\(current.pending\?\.value\|\|\[\]\),\.\.\.value\]/)
 assert.doesNotMatch(source,/load\(pendingQuery,100\)/)
})
test('pending suggestions protect concurrent reads and retain loaded rows on denied append',()=>{
 assert.match(source,/if\(pendingLock.current\)return/)
 assert.match(source,/pending:current.pending\|\|\{state:'error',value:\[\]\}/)
 assert.match(source,/disabled=\{busy\|\|pendingBusy\}/)
 assert.match(source,/pageSuggestions\(false\)/)
 assert.match(source,/pageSuggestions\(true\)/)
 assert.match(source,/مش لقطة ثابتة/)
})
