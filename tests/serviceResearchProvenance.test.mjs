import test from 'node:test'
import assert from 'node:assert/strict'
import {SERVICE_RESEARCH as R} from '../src/data/serviceResearch.js'
import {repairServiceResearch} from '../scripts/repair-service-research.mjs'
test('fee and duration claims carry direct provenance, missing evidence stays empty',()=>{
 for(const [id,types] of Object.entries(R))for(const row of types)for(const o of row.options){
  if(!o.source){assert.equal(o.feeEgp,null,id);assert.equal(o.feeRangeEgp,null,id);assert.equal(o.duration,'',id)}
  if(o.feeState==='official')assert.ok(new URL(o.source).hostname.endsWith('.gov.eg'),id)
  if(o.duration)assert.ok(['official','estimate'].includes(o.durationState),id)
  if(o.durationState==='estimate'&&o.duration)assert.match(o.duration,/تقدير/,id)
 }
})
test('old driving press totals cannot override current channel-specific guidance',()=>{
 for(const id of ['driving','driving-renew','lost-driving-license'])for(const row of R[id]){
  assert.deepEqual(row.docs,[]);assert.deepEqual(row.steps,[]);assert.equal(row.where,'');assert.equal(row.warning,'')
  for(const o of row.options){assert.equal(o.feeEgp,null);assert.equal(o.duration,'')}
 }
})
test('research correction is idempotent and preserves original input',()=>{
 const before=JSON.stringify(R);assert.deepEqual(repairServiceResearch(R),R);assert.equal(JSON.stringify(R),before)
})
