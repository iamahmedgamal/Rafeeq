import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
for(const name of ['AdminSchools','AdminFamilyGuides','AdminTransitRecords'])test(name+' retains failed-page context with explicit retry and safe read-only rows',()=>{
 const s=fs.readFileSync(new URL('../src/admin/'+name+'.jsx',import.meta.url),'utf8')
 assert.match(s,/failedRequest=useRef\(null\)/)
 assert.match(s,/failedRequest.current=\{append\};setState\('error'\)/)
 assert.match(s,/setState\('ready'\);failedRequest.current=null/)
 assert.match(s,/if\(failedRequest.current\)load\(failedRequest.current.append\)/)
 assert.match(s,/state==='ready'\|\|rows.length>0/)
 assert.match(s,/const choose=row=>\{if\(state!=='ready'/)
 assert.match(s,/disabled=\{state!=='ready'\|\|historyReview\|\|busy/)
 assert.match(s,/onClick=\{\(\)=>load\(true\)\}/)
})
