import test from 'node:test'
import assert from 'node:assert/strict'
import {SERVICE_RESEARCH as R} from '../src/data/serviceResearch.js'
import {repairServiceResearch} from '../scripts/repair-service-research.mjs'
import {normalizeOptions} from '../src/utils/serviceTemplate.js'
test('fee and duration claims carry direct provenance, missing evidence stays empty',()=>{
 for(const [id,types] of Object.entries(R))for(const row of types)for(const o of row.options){
  if(!o.source){assert.equal(o.feeEgp,null,id);assert.equal(o.feeRangeEgp,null,id);assert.equal(o.duration,'',id)}
  if(o.feeState==='official')assert.ok(new URL(o.source).hostname.endsWith('.gov.eg'),id)
  if(o.duration)assert.ok(['official','estimate'].includes(o.durationState),id)
  if(o.durationState==='estimate'&&o.duration){
   // The hedge is a badge, not part of the value. The old contract kept «(تقدير)» inside the duration string;
   // the duration lane moved it into durationTag so the value keeps the page's own wording. So the tag is what
   // an estimate must carry, and the value itself must stay clean of it.
   // Example of a value this now pins: notary is «في نفس الوقت», which is the chamber's own wording
   // (cairochamber.org.eg Page.aspx?Id=132: «مدة أداء الخدمه فى الشهر العقاري في نفس الوقت بعد سداد الرسوم»).
   const i=row.options.indexOf(o)
   assert.equal(normalizeOptions({options:row.options},null,[])[i].durationTag,'تقدير',id)
   assert.ok(!/تقدير|غير مؤكد/.test(o.duration),id)
  }
 }
})
test('old driving press totals cannot override current channel-specific guidance',()=>{
 for(const id of ['driving','driving-renew','lost-driving-license'])for(const row of R[id]){
  assert.deepEqual(row.docs,[]);assert.deepEqual(row.steps,[]);assert.equal(row.where,'');assert.equal(row.warning,'')
  for(const o of row.options){
   assert.equal(o.feeEgp,null)
   // A duration here is allowed only when the authority itself published it. The repair clears anything else on
   // every run, so a press figure that survives this assertion would be a figure the pipeline cannot hold.
   const fromAuthority=[o.source,o.sourceUrl,o.verdictSource].some(u=>{try{return new URL(u).hostname.endsWith('.gov.eg')}catch{return false}})
   if(!fromAuthority)assert.equal(o.duration,'',id)
   else if(o.duration)assert.ok(['official','estimate'].includes(o.durationState),id)
  }
 }
})
test('research correction is idempotent and preserves original input',()=>{
 const before=JSON.stringify(R);assert.deepEqual(repairServiceResearch(R),R);assert.equal(JSON.stringify(R),before)
})
