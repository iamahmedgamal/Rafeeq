import test from 'node:test'
import assert from 'node:assert/strict'
import {mergeProductPages} from '../src/utils/productPages.js'
test('later remote page replaces bundled search match and repeated remote ID',()=>{
 const seed={id:'barcode',gtin:'001',name:'bundled'},old={id:'remote',name:'old'},fresh={id:'cloud-row',gtin:'001',name:'fresh'},latest={id:'remote',name:'latest'}
 const before=[seed,old],page=[fresh,latest]
 assert.deepEqual(mergeProductPages(before,page),page)
 assert.deepEqual(before,[seed,old]);assert.deepEqual(page,[fresh,latest])
})
test('overlapping pages keep distinct rows, last same-page value wins, absent identity does not merge',()=>{
 const first={id:'a'},last={id:'a',name:'updated'},b={id:'b'},c={id:'c'},x={name:'x'},y={name:'y'}
 assert.deepEqual(mergeProductPages([first,b],[c,last,x,y]),[b,c,last,x,y])
 assert.deepEqual(mergeProductPages([],[]),[])
})

test('loaded remote pages are not hidden by the initial bundled brand cap',async()=>{
 const fs=await import('node:fs');const s=fs.readFileSync(new URL('../src/components/ProductsDirectory.jsx',import.meta.url),'utf8')
 assert.match(s,/Math.max\(seedLimit,catalogLimit,records.length\)/)
 assert.equal((s.match(/append\?mergeProductPages\(previous,finalRows\)/g)||[]).length,2)
})
