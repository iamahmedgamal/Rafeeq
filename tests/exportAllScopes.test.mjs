import test from 'node:test'
import assert from 'node:assert/strict'
import {EXPORT_SOURCES} from '../server/_customerExportSchema.js'
import {loadExportPage,parseExportScope} from '../server/_customerExport.js'
import {toFsDoc} from '../server/_firebaseAdmin.js'
const project='fixture',root=`projects/${project}/databases/(default)/documents`,readTime='2026-11-24T12:00:00Z'
test('every export source projects only declared fields and excludes deleted records with one snapshot timestamp',async()=>{
 for(const [section,sources] of Object.entries(EXPORT_SOURCES))for(const [index,source] of sources.entries()){
  const path=source.group?`${source.group}/parent/${source.collection}/record`:`${source.collection}/record`,raw=Object.fromEntries(source.fields?.map(key=>[key,'fixture'])||[])
  Object.assign(raw,{uid:'member',status:'active',createdAt:'2026-11-24T10:00:00Z',password:'secret-marker',accessToken:'secret-marker',receiptData:'secret-marker',fcmToken:'secret-marker',unknown:'secret-marker'})
  delete raw.accountDeletedAt;delete raw.deletedAt;delete raw.deletedByUser
  const result=await loadExportPage({state:{scope:parseExportScope({section}),index,readTime},project,ds:'fixture',authToken:async()=>'fixture',fetcher:async(url,options)=>{
   if(source.auth)return Response.json({users:[{localId:'member',email:'member@example.test',passwordHash:'secret-marker',customAttributes:'secret-marker'}]})
   if(url.includes(':runQuery')){const body=JSON.parse(options.body);assert.equal(body.readTime,readTime);assert.equal(body.structuredQuery.limit,20);assert.deepEqual(new Set(body.structuredQuery.select.fields.map(x=>x.fieldPath)),new Set([...source.fields,'deletedAt','deletedByUser','status']));return Response.json([{document:{name:root+'/'+path,fields:toFsDoc(raw)}},{document:{name:root+'/'+path+'-deleted',fields:toFsDoc({...raw,deletedAt:'2026-11-24'})}}])}
   assert.ok(url.includes('readTime='));return Response.json({fields:toFsDoc({uid:'member'})})
  }})
  assert.equal(result.records.length,1,section+'/'+source.collection);assert.doesNotMatch(JSON.stringify(result.records),/secret-marker/);assert.equal(result.records[0].path,source.auth?'authAccounts/member':path)
 }
})
test('date filters exclude missing and invalid dates without assigning a current date',async()=>{const page=await loadExportPage({state:{scope:parseExportScope({section:'support',from:'2026-11-24',to:'2026-11-24'}),index:0,readTime},project,ds:'fixture',fetcher:async()=>Response.json([['missing',{}],['bad',{ts:'not-a-date'}],['before',{ts:'2026-11-23T23:59:59Z'}],['after',{ts:'2026-11-25T00:00:00Z'}],['inside',{ts:'2026-11-24T23:59:59Z'}]].map(([id,data])=>({document:{name:root+'/tickets/'+id,fields:toFsDoc(data)}})))});assert.deepEqual(page.records.map(x=>x.id),['inside'])})
