import test from 'node:test'
import assert from 'node:assert/strict'
import {commitRadarDecision,radarServiceAfter} from '../src/admin/radarDecision.js'
const change={serviceId:'fixture',newInfo:'Fictional proposed note',officialSourceUrl:'https://source.example/record',reviewStatus:'pending'},service={name:'Fictional service',fees:[{label:'Fee',price:'Old'}],verifiedAt:'2026-01-01',source:'Prior source',link:'https://prior.example',checkedFields:['fees']}
test('radar note publication preserves structured service fields and prior verification provenance',()=>{const after=radarServiceAfter(service,change,'change','staff');for(const key of ['fees','verifiedAt','source','link','checkedFields'])assert.deepEqual(after[key],service[key]);assert.equal(after.radarNote.verification,'unconfirmed');assert.equal(after.radarNote.sourceUrl,change.officialSourceUrl);assert.equal(after.lastChangeNote,change.newInfo)})
test('radar decisions compare reviewed change and service with atomic version and audit and no implicit verification date',async()=>{
 let live=service,proposal=change;const writes=[],transaction={get:async ref=>ref.id==='change'?{exists:()=>!!proposal,data:()=>proposal}:ref.id==='service'?{exists:()=>!!live,data:()=>live}:{exists:()=>false},set:(ref,data)=>writes.push([ref,data]),update:(ref,data)=>writes.push([ref,data])},args={transaction,changeRef:{id:'change'},serviceRef:{id:'service'},versionRef:{id:'version'},auditRef:{id:'audit'},expectedChange:change,expectedService:service,effectiveService:service,status:'approved',actor:'staff',timestamp:'fixture',at:'fixture'}
 await commitRadarDecision(args);assert.equal(writes.length,4);assert.equal(writes.find(([r])=>r.id==='change')[1].lastVerified,undefined);assert.deepEqual(writes.find(([r])=>r.id==='version')[1].previousCloud,service)
 for(const altered of [{...service,name:'Concurrent' },null]){live=altered;writes.length=0;await assert.rejects(commitRadarDecision(args));assert.equal(writes.length,0)}live=service;proposal={...change,newInfo:'Concurrent'};await assert.rejects(commitRadarDecision(args));assert.equal(writes.length,0)
})
import {commitRadarRollback} from '../src/admin/radarDecision.js'
test('radar rollback exact full snapshots, atomic audit, absence restoration and refusal of legacy/newer data',async()=>{
 const after=radarServiceAfter(service,change,'change','staff'),version={schemaVersion:2,after,previousCloud:service},approved={...change,reviewStatus:'approved'},writes=[]
 let current=after,v=version,c=approved
 const args={transaction:{get:async r=>({exists:()=>true,data:()=>r.id==='version'?v:r.id==='service'?current:c}),set:(r,d)=>writes.push(['set',r.id,d]),delete:r=>writes.push(['delete',r.id]),update:(r,d)=>writes.push(['update',r.id,d])},serviceRef:{id:'service'},changeRef:{id:'change'},versionRef:{id:'version'},auditRef:{id:'audit'},expectedVersion:version,expectedService:after,expectedChange:approved,actor:'staff',timestamp:'now'}
 await commitRadarRollback(args);assert.equal(writes.length,3);assert.deepEqual(writes[0],['set','service',service]);writes.length=0
 current={...after,note:'Newer'};await assert.rejects(commitRadarRollback({...args,expectedService:current}));assert.equal(writes.length,0);current=after
 v={...version,schemaVersion:1};await assert.rejects(commitRadarRollback({...args,expectedVersion:v}));assert.equal(writes.length,0)
 v={...version,previousCloud:null};await commitRadarRollback({...args,expectedVersion:v});assert.deepEqual(writes[0],['delete','service'])
})
