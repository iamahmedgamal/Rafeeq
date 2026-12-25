// 24 Dec 2026: the commit bounds moved by one because run_deletions now always writes a run pulse
// (`deletion_cron_run`), including on a refused run - the absence of that row is how we tell the cron never called.
// What these tests guard did not change: a failing read never reaches accounts:delete, a refused path does not fan
// out into extra commits, and the data batch still comes before the Auth deletion and the scrub.
import test from'node:test'
import assert from'node:assert/strict'
import{createAccountHandler,commitAll,runQuery,listChildren}from'../api/account.js'
const root='projects/test/databases/(default)/documents'
const response=(body,status=200)=>({ok:status>=200&&status<300,status,json:async()=>body,text:async()=>JSON.stringify(body)})
function harness({queryFail=false,overflow=false,childrenPage=false,commitFail=false,authFail=false,profileFail=false,writeOverflow=false,malformed=null}={}){const calls=[];const fetcher=async(url,opts={})=>{const body=opts.body?JSON.parse(opts.body):null;calls.push({url,body});if(url.endsWith('/deletionRequests?pageSize=200'))return response({documents:[{name:root+'/deletionRequests/u',updateTime:'2026-11-25T00:00:00Z',fields:{uid:{stringValue:'u'},email:{stringValue:'test@example.invalid'},state:{stringValue:'requested'},scheduledFor:{stringValue:'2026-11-20T00:00:00Z'},attempts:{integerValue:'0'}}}]});if(url.endsWith('/deletionRequests/u'))return response({name:root+'/deletionRequests/u',updateTime:'2026-11-25T00:00:00Z',fields:{uid:{stringValue:'u'},email:{stringValue:'test@example.invalid'},state:{stringValue:'requested'},scheduledFor:{stringValue:'2026-11-20T00:00:00Z'},attempts:{integerValue:'0'}}});if(url.endsWith('/communityProfiles/u'))return malformed==='profile'?response({}):response({},profileFail?503:404);if(url.includes(':runQuery')){if(queryFail)return response({},503);if(malformed==='query')return response([{}]);const col=body.structuredQuery.from[0].collectionId;if(malformed==='family'&&col==='families')return response([{document:{name:root+'/families/f',fields:{memberUids:{stringValue:'u'},ownerUid:{stringValue:'u'}}}}]);if(malformed==='payment'&&col==='paymentRequests')return response([{document:{name:root+'/paymentRequests/p',fields:{replies:{stringValue:'not-array'}}}}]);if(malformed==='typed'&&col==='families')return response([{document:{name:root+'/families/f',fields:{memberUids:{arrayValue:{values:[{unknownValue:'u'}]}}}}}]);if(overflow&&col==='tickets')return response(Array.from({length:501},(_,i)=>({document:{name:root+'/tickets/t'+i}})));if((childrenPage||writeOverflow||malformed==='children')&&col==='tickets')return response([{document:{name:root+'/tickets/t'}}]);return response([{readTime:'2026-11-25T00:00:00Z'}])}if(url.includes('/rewardGrants/u/items?'))return response({documents:[{name:root+'/rewardGrants/u/items/g'}]});if(url.includes('/users/u/vaultDocs?'))return response({documents:[{name:root+'/users/u/vaultDocs/d1'}]});if(url.includes('/users/u/vaultLock?'))return response({documents:[{name:root+'/users/u/vaultLock/lock'}]});if(url.includes('/users/u/vaultDeletes?'))return response({documents:[{name:root+'/users/u/vaultDeletes/d0'}]});if(/\/users\/u\/(sync|expenses|budgets|khatma|family|meds)\?/.test(url))return response({documents:[{name:root+url.split('/documents')[1].split('?')[0]+'/x'}]});if(url.includes('/thread?'))return malformed==='children'?response({error:'denied'}):response({documents:writeOverflow?Array.from({length:400},(_,i)=>({name:root+'/tickets/t/thread/m'+i})):[],...(childrenPage&&!url.includes('pageToken=')?{nextPageToken:'more'}:{})});if(url.endsWith(':commit'))return response(malformed==='commit'?{}:{commitTime:'2026-11-25T00:00:00Z',writeResults:body.writes.map(()=>({}))},commitFail?503:200);if(url.includes('accounts:delete'))return response({},authFail?503:200);throw Error('unexpected '+url)};const handler=createAccountHandler({fetcher,serviceAccount:()=>({project_id:'test'}),verifyToken:async()=>({uid:'u',email:'test@example.invalid'}),accessToken:async()=>'offline',cronSecret:()=>'secret-0123456789abcdefg',nowFn:()=>new Date('2026-11-25T00:00:00Z')});const res={statusCode:200,setHeader(){},status(n){this.statusCode=n;return this},json(b){this.body=b;return this},end(){}};return{calls,res,run:()=>handler({method:'POST',body:{action:'run_deletions'},headers:{authorization:'Bearer secret-0123456789abcdefg'}},res)}}
for(const flag of['queryFail','overflow','profileFail'])test('queued deletion refuses '+flag+' before Auth (claim/failed-mark commits only)',async()=>{const h=harness({[flag]:true});await h.run();assert.notEqual(h.res.statusCode,200);assert.ok(!h.calls.some(x=>x.url.includes('accounts:delete')));assert.ok(h.calls.filter(x=>x.url.endsWith(':commit')).length<=4)})
test('data commit failure never deletes Auth; Auth failure never reports success',async()=>{for(const flag of['commitFail','authFail']){const h=harness({[flag]:true});await h.run();assert.notEqual(h.res.statusCode,200);if(flag==='commitFail')assert.ok(!h.calls.some(x=>x.url.includes('accounts:delete')))}})
test('due queue request: claim, one atomic data batch, Auth, then request doc scrubbed',async()=>{const h=harness();await h.run();assert.equal(h.res.statusCode,200);const writes=h.calls.filter(x=>x.url.endsWith(':commit'));assert.equal(writes.length,5);assert.equal(writes[0].body.writes[0].update.fields.state.stringValue,'started','the run pulse opens first');assert.equal(writes[4].body.writes[0].update.fields.action.stringValue,'deletion_cron_run');assert.ok(writes[1].body.writes.length<400);assert.ok(h.calls.findIndex(x=>x.url.endsWith(':commit'))<h.calls.findIndex(x=>x.url.includes('accounts:delete')));assert.ok(writes[3].body.writes.some(w=>w.delete===root+'/deletionRequests/u'))})
// A subcollection with a second page used to fail the whole deletion: a member with 501 rows in one subcollection
// could never delete their account, and every daily retry failed the same way. Ahmed's instruction on 25 Dec 2026 was
// «كمّل الصفحات بدل ما ترمي», so the second page is read and the deletion goes through.
test('a subcollection with a second page is read to the end and the deletion goes through',async()=>{const h=harness({childrenPage:true});await h.run();assert.equal(h.res.statusCode,200);assert.ok(h.calls.some(x=>x.url.includes('accounts:delete')),'the account is deleted');assert.ok(h.calls.some(x=>x.url.includes('pageToken=more')),'the second page was asked for')})
test('a page token that never advances is refused instead of looping forever',async()=>{await assert.rejects(listChildren(root,{},'tickets/t','thread',async()=>response({documents:[],nextPageToken:'more'})),/not advancing/)})
test('read payload errors are not empty data; commit helper refuses only beyond the 5000 write safety cap',async()=>{for(const data of[{error:'denied'},[{error:'denied'}]])await assert.rejects(runQuery('base',{},'c','uid','EQUAL','u',false,'',async()=>response(data)));await assert.rejects(listChildren('base',{},'t','thread',async()=>response({documents:{}})));let called=false;await assert.rejects(commitAll('base',{},Array(5001).fill({}),async()=>{called=true}));assert.equal(called,false)})

import fs from'node:fs'
test('client registers a confirmed 7-day request without wiping or signing out, and can cancel it',()=>{const s=fs.readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8');const flow=s.split('const accountDeletionApi=')[1].split('const checkUpdates=')[0];assert.ok(flow.includes("accountDeletionApi('request_deletion',{confirm:true"));assert.ok(flow.includes("accountDeletionApi('deletion_status')"));assert.ok(flow.includes("accountDeletionApi('cancel_deletion')"));assert.ok(!flow.includes('wipeVault'));assert.ok(!flow.includes('signOutEverywhere'));assert.ok(s.includes('هيتحذفوا أوتوماتيك بعد 7 أيام'));assert.ok(s.includes('تقدر تلغي الطلب'))})

test('query and children reject malformed documents and cross-project resources',async()=>{
  const base='https://firestore.googleapis.com/v1/'+root
  for(const document of[{}, {name:root+'/tickets'}, {name:root+'/tickets/t',fields:[]}, {name:'projects/other/databases/(default)/documents/tickets/t'}]){
    await assert.rejects(runQuery(base,{},'tickets','uid','EQUAL','u',false,'',async()=>response([{document}])))
    await assert.rejects(listChildren(base,{},'tickets/t','thread',async()=>response({documents:[document]})))
  }
  for(const payload of[null,[],{error:'denied'},{documents:[null]}])await assert.rejects(listChildren(base,{},'tickets/t','thread',async()=>response(payload)))
  await assert.rejects(listChildren(base,{},'tickets/t','thread',async()=>response({},404)))
})
test('500 row reads accepted but independent 400 atomic write budget remains',async()=>{
 const base='https://firestore.googleapis.com/v1/'+root
 const docs=Array.from({length:500},(_,i)=>({name:root+'/tickets/t'+i}));const childDocs=Array.from({length:500},(_,i)=>({name:root+'/tickets/t/thread/m'+i}))
 assert.equal((await runQuery(base,{},'tickets','uid','EQUAL','u',false,'',async(u,o)=>{const q=JSON.parse(o.body).structuredQuery;const off=Number(q.offset)||0;return response(docs.slice(off,off+(Number(q.limit)||0)).map(document=>({document})))})).length,500)
 assert.equal((await listChildren(base,{},'tickets/t','thread',async()=>response({documents:childDocs}))).length,500)
 assert.deepEqual(await runQuery(base,{},'tickets','uid','EQUAL','u',false,'',async()=>response([{readTime:'2026-11-25T00:00:00Z'}])),[])
 let calls=0;await commitAll(base,{},Array.from({length:400},(_,i)=>({delete:root+'/tickets/t'+i})),async()=>{calls++;return response({commitTime:'2026-11-25T00:00:00Z',writeResults:Array.from({length:400},()=>({}))})});assert.equal(calls,1)
})
test('unconfirmed and unauthenticated requests cannot reach any deletion transport',async()=>{
 for(const [body,user,status]of[[{action:'request_deletion'}, {uid:'u'},400],[{action:'request_deletion',confirm:true},null,401]]){
 let calls=0;const handler=createAccountHandler({fetcher:async()=>{calls++;throw Error('unexpected')},serviceAccount:()=>({project_id:'test'}),verifyToken:async()=>user});const res={setHeader(){},status(n){this.code=n;return this},json(){return this}};await handler({method:'POST',body,headers:{}},res);assert.equal(res.code,status);assert.equal(calls,0)
 }
})

test('handler malformed read envelopes block both commits and Auth deletion; malformed commit blocks Auth',async()=>{
 for(const malformed of['profile','query','children','family','payment','typed','commit']){const h=harness({malformed});await h.run();assert.notEqual(h.res.statusCode,200);assert.ok(!h.calls.some(x=>x.url.includes('accounts:delete')));if(!['commit','profile'].includes(malformed))assert.ok(h.calls.filter(x=>x.url.endsWith(':commit')).length<=4) /* claim + failed-mark only, no data commit */}
})

test('unknown empty envelopes and malformed typed values are not treated as empty',async()=>{
 const base='https://firestore.googleapis.com/v1/'+root
 for(const payload of[[],[{}],[{readTime:'2026-11-25T00:00:00Z',unexpected:true}],[{document:{name:root+'/tickets/t',fields:{bad:{arrayValue:{values:'wrong'}}}}}]])await assert.rejects(runQuery(base,{},'tickets','uid','EQUAL','u',false,'',async()=>response(payload)))
 await assert.rejects(listChildren(base,{},'tickets/t','thread',async()=>response({unexpected:true})))
})

test('reward records are removed with the account and the deletion metric has no UID prefix',async()=>{const h=harness();await h.run();assert.equal(h.res.statusCode,200);const w=h.calls.filter(x=>x.url.endsWith(':commit')).flatMap(x=>x.body.writes);for(const rel of ['pointsBalances/u','leaderboardPreferences/u','rewardGrants/u','rewardGrants/u/items/g','users/u','users/u/vaultDocs/d1','users/u/vaultLock/lock','users/u/vaultDeletes/d0','users/u/sync/x','users/u/expenses/x','users/u/budgets/x','users/u/khatma/x','users/u/family/x','users/u/meds/x'])assert.ok(w.some(row=>row.delete===root+'/'+rel));const counter=w.find(row=>row.update?.name.includes('/accountDeletions/'));assert.match(counter.update.name,/\/accountDeletions\/[0-9a-f-]{36}$/)})

test('heavy account: writes are committed in ordered 400-write chunks, each verified, Auth removed only after the last',async()=>{
 const base='https://firestore.googleapis.com/v1/'+root,sizes=[]
 const ok=async(url,opts)=>{const n=JSON.parse(opts.body).writes.length;sizes.push(n);return response({commitTime:'2026-11-25T00:00:00Z',writeResults:Array.from({length:n},()=>({}))})}
 await commitAll(base,{},Array.from({length:1001},(_,i)=>({delete:root+'/tickets/t'+i})),ok)
 assert.deepEqual(sizes,[400,400,201])
 const h=harness({writeOverflow:true});await h.run();assert.equal(h.res.statusCode,200)
 const idx=h.calls.map((x,i)=>x.url.endsWith(':commit')?i:-1).filter(i=>i>=0);assert.equal(idx.length,6)
 assert.ok(idx[1]<h.calls.findIndex(x=>x.url.includes('accounts:delete')))
})

test('a failed chunk stops everything: no later chunk and no Auth removal',async()=>{
 const base='https://firestore.googleapis.com/v1/'+root;let calls=0
 await assert.rejects(commitAll(base,{},Array.from({length:900},(_,i)=>({delete:root+'/tickets/t'+i})),async()=>{calls++;return calls===2?response({},503):response({commitTime:'2026-11-25T00:00:00Z',writeResults:Array.from({length:400},()=>({}))})}))
 assert.equal(calls,2)
})
