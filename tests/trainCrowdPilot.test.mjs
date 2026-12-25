import test from 'node:test'
import assert from 'node:assert/strict'
import {trainCrowdEnabled,validateCrowdRequest,parseCrowdTimetable,reconcileCrowdRun,addCrowdSignal,publicCrowdView,handleTrainCrowd} from '../server/_trainCrowd.js'

const a='606534187276566625', b='606535390282645575', c='606535391364776008'
const start=Date.parse('2026-12-25T12:00:00+02:00')
const now=start+40*60_000
// Numeric long station ids intentionally not represented as JS numbers; test parser sees exact raw JSON digits.
const raw=`[{"name":"2000","startDate":"2026-12-25T12:00:00+02:00","points":[{"id":${a},"t":0,"st":0},{"id":${b},"t":30,"st":2},{"id":${c},"t":60,"st":1}]}]`
const req={action:'train_crowd_report',trainNumber:'2000',fromId:a,toId:c,departMs:start,arriveMs:start+92*60_000,stationId:b,previousStationId:a,previousObservedMinute:Math.floor(start/60_000)+2,observedMinute:Math.floor(now/60_000)}
const schedule=parseCrowdTimetable(raw), run=reconcileCrowdRun(schedule,req)
const env={TRAIN_CROWD_ENABLED:'1',TRAIN_CROWD_EDGE_LIMIT_READY:'1',TRAIN_CROWD_CLEANUP_READY:'1',TRAIN_CROWD_HMAC_SECRET:'fake-fixture-only-not-a-real-secret'}
test('disabled until all gates and secret; malformed input/coordinates/uid never valid',()=>{
  assert.equal(trainCrowdEnabled({}),false)
  assert.equal(trainCrowdEnabled({...env,TRAIN_CROWD_CLEANUP_READY:'0'}),false)
  assert.equal(trainCrowdEnabled(env),true)
  assert.equal(validateCrowdRequest({...req,lat:30},now),null)
  assert.equal(validateCrowdRequest({...req,uid:'user'},now),null)
  assert.equal(validateCrowdRequest({...req,observedMinute:req.observedMinute+1},now),null)
  assert.equal(validateCrowdRequest({...req,observedMinute:req.observedMinute-3},now),null)
  assert.ok(validateCrowdRequest(req,now))
})
test('long ids exact, uniquely matched whole run across boarding segments; ambiguous rejected',()=>{
  assert.deepEqual(schedule[0].stops.map(s=>s.id),[a,b,c])
  assert.ok(run)
  const read={...req,action:'train_crowd_read',fromId:b,departMs:start+32*60_000}
  delete read.stationId; delete read.observedMinute; delete read.previousStationId; delete read.previousObservedMinute
  assert.equal(reconcileCrowdRun(schedule,read).runId,run.runId)
  assert.equal(reconcileCrowdRun([...schedule,...schedule],req),null)
  assert.equal(reconcileCrowdRun(schedule,{...req,arriveMs:req.arriveMs+60_000}),null)
  assert.equal(parseCrowdTimetable(raw.replace('"t":30','"t":false')).length,0)
})
test('three independent reports, no single account published, stale or backwards denied',()=>{
  let row=addCrowdSignal(null,{run,request:req,participant:'1'.repeat(32),now})
  assert.deepEqual(publicCrowdView(row,now),{state:'schedule'})
  assert.equal(addCrowdSignal(row,{run,request:req,participant:'1'.repeat(32),now}),null)
  row=addCrowdSignal(row,{run,request:req,participant:'2'.repeat(32),now})
  assert.deepEqual(publicCrowdView(row,now),{state:'schedule'})
  row=addCrowdSignal(row,{run,request:req,participant:'3'.repeat(32),now})
  const publicRow=publicCrowdView(row,now)
  assert.deepEqual(publicRow,{state:'riders',stationId:b,observedMinute:Math.floor(req.observedMinute/5)*5,delayMinutes:10,source:'riders_aggregate'})
  assert.equal(JSON.stringify(publicRow).includes('tag'),false)
  assert.equal(publicCrowdView(row,now+11*60_000).state,'schedule')
  assert.equal(addCrowdSignal(row,{run:{...run,station:schedule[0].stops[0]},request:{...req,stationId:a},participant:'4'.repeat(32),now}),null)
})
function response(){
 return {statusCode:0,value:null,setHeader(){},status(n){this.statusCode=n;return this},json(v){this.value=v;return this}}
}
function fakeStore(){
 const data=new Map(), versions=new Map()
 return {data,gets:0,writes:0,async get(name){this.gets++;return {value:data.get(name)||null,precondition:data.has(name)?{updateTime:String(versions.get(name))}:{exists:false}}},
 async commit(items){for(const item of items){if(item.precondition.exists===false?data.has(item.name):String(versions.get(item.name))!==item.precondition.updateTime)return false}
 for(const item of items){data.set(item.name,item.value);versions.set(item.name,(versions.get(item.name)||0)+1);this.writes++}return true},
 async cleanup(){return 0}}
}
test('handler full mock budget, auth, privacy projection and no writes disabled',async()=>{
 const store=fakeStore(), disabled=response()
 const common={gate:{pilot:async()=>({ok:true})},getServiceAccount:()=>({project_id:'test-only'}),store,now:()=>now,loadSchedule:async()=>schedule,verifyUserToken:r=>({uid:r.headers.authorization.split(' ')[1],emailVerified:true,isAnonymous:false})}
 await handleTrainCrowd({body:req,headers:{}},disabled,{...common,env:{}})
 assert.equal(disabled.statusCode,503);assert.equal(store.gets,0);assert.equal(store.writes,0)
 const bodies=[]
 for(const account of ['mock-a','mock-b','mock-c']){
  const res=response()
  await handleTrainCrowd({body:req,headers:{authorization:'Bearer '+account}},res,{...common,env})
  assert.equal(res.statusCode,200)
  bodies.push(res.value)
 }
 assert.equal(bodies[0].state,'schedule');assert.equal(bodies[2].state,'riders')
 assert.equal(store.gets,9);assert.equal(store.writes,9)
 assert.equal(JSON.stringify([...store.data]).includes('mock-'),false)
 assert.equal(JSON.stringify(bodies).includes('tag'),false)
 const duplicate=response()
 await handleTrainCrowd({body:req,headers:{authorization:'Bearer mock-a'}},duplicate,{...common,env})
 assert.equal(duplicate.statusCode,429)
 assert.equal(store.gets,9)
})
test('conflict/auth/malformed fails closed, not successful or raw',async()=>{
 const store=fakeStore();store.commit=async()=>false
 const common={gate:{pilot:async()=>({ok:true})},getServiceAccount:()=>({project_id:'test-only'}),store,now:()=>now+1000,loadSchedule:async()=>schedule,env,verifyUserToken:()=>({uid:'unique-user',emailVerified:true,isAnonymous:false})}
 const conflict=response()
 await handleTrainCrowd({body:req,headers:{authorization:'Bearer conflict-test'}},conflict,common)
 assert.equal(conflict.statusCode,409);assert.equal(store.writes,0)
 const auth=response()
 await handleTrainCrowd({body:req,headers:{authorization:'Bearer unverified-test'}},auth,{...common,verifyUserToken:()=>({uid:'test',emailVerified:false,isAnonymous:false})})
 assert.equal(auth.statusCode,401)
 const bad=response()
 await handleTrainCrowd({body:{...req,coordinates:[30,31]},headers:{authorization:'Bearer malformed-test'}},bad,common)
 assert.equal(bad.statusCode,400)
})

test('reversed, off-segment and impossible motion fail; genuine late passage accepted',()=>{
 const make=(request,at=now)=>addCrowdSignal(null,{run:reconcileCrowdRun(schedule,request),request,participant:'1'.repeat(32),now:at})
 assert.equal(make({...req,previousStationId:c}),null)
 assert.equal(make({...req,previousStationId:'123'}),null)
 assert.equal(make({...req,stationId:c,previousObservedMinute:req.observedMinute-1}),null)
 const later=start+8*60*60_000
 const late={...req,observedMinute:Math.floor(later/60_000),previousObservedMinute:Math.floor(later/60_000)-40}
 assert.ok(validateCrowdRequest(late,later))
 assert.ok(make(late,later))
})
test('missing, stale or capped distributed gate blocks auth, schedule and database',async()=>{
 for(const gate of [null,{pilot:async()=>({ok:false,code:'cleanup_stale'})},{pilot:async()=>({ok:false,code:'limit'})}]){
  const r=response();let called=0
  const fail=()=>{called++;throw Error('must not reach upstream')}
  await handleTrainCrowd({body:req,headers:{authorization:'Bearer blocked-'+Math.random()}},r,{env,now:()=>now,gate,getServiceAccount:fail,verifyUserToken:fail,loadSchedule:fail})
  assert.equal(called,0);assert.equal(r.statusCode,gate?.pilot&&await gate.pilot().then(v=>v.code==='limit')?429:503)
 }
})
