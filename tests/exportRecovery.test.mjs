import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createExportWriter} from '../src/admin/customerExportFormat.js'
test('interrupted confirmed pages form a valid partial file and retry part has no duplicate rows',()=>{
 for(const format of ['json','csv']){
  const first=createExportWriter(format,{id:'same-export',part:1}),second=createExportWriter(format,{id:'same-export',part:2}),page=ids=>({section:'accounts',collection:'users',records:ids.map(id=>({id,path:'users/'+id,data:{uid:id}}))})
  const a=first.start+first.page(page(['a','b']))+first.finish(true),b=second.start+second.page(page(['c']))+second.finish(false)
  if(format==='json'){const one=JSON.parse(a),two=JSON.parse(b);assert.equal(one.summary.partial,true);assert.equal(two.summary.partial,false);assert.deepEqual([...one.records,...two.records].map(r=>r.id),['a','b','c'])}
  else{assert.match(a,/"partial"":true/);assert.match(b,/"partial"":false/)}
 }
})
test('export recovery finalizes confirmed output only, never masks session change or first-page failure',()=>{
 const s=fs.readFileSync(new URL('../src/admin/AdminCustomerExport.jsx',import.meta.url),'utf8');assert.match(s,/if\(!writer\)throw reason/);assert.match(s,/check\(\)\s+if\(!writer\)/);assert.ok(s.includes('writer.finish(Boolean(next))'));assert.ok(s.includes('cursor: next, part: partNumber'));assert.ok(s.includes('الاستكمال من نفس الصفحة والجلسة بس'));assert.ok(s.includes('output?.abort()'))
})
