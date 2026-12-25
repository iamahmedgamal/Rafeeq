import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {emptyState,gateDecision,PILOT_LIMIT} from '../workers/train-crowd-gate/src/gate.js'
import {TrainCrowdGate} from '../workers/train-crowd-gate/src/index.js'
import {trainCrowdGate} from '../server/_trainCrowdGate.js'
const t=Date.parse('2026-12-25T23:57:00Z'), ticket='00000000-0000-0000-0000-000000000000'
test('cleanup heartbeat required, expires, replays fail and cleanup in progress closes gate',()=>{
 let state=emptyState()
 assert.equal(gateDecision(state,'pilot',t).ok,false)
 state=gateDecision(state,'cleanup',t,ticket).state
 assert.equal(gateDecision(state,'pilot',t).ok,false)
 assert.equal(gateDecision(state,'cleanup_ok',t,'wrong').ok,false)
 assert.equal(gateDecision(state,'cleanup_ok',t+6*60_000,ticket).ok,false)
 state=gateDecision(state,'cleanup_ok',t,ticket).state
 assert.equal(gateDecision(state,'cleanup_ok',t,ticket).ok,false)
 assert.equal(gateDecision(state,'pilot',t+30*60_000).ok,false)
 assert.equal(gateDecision(state,'pilot',t-1).ok,false)
 state=gateDecision(state,'cleanup',t+10*60_000,ticket).state
 assert.equal(gateDecision(state,'pilot',t+10*60_000).ok,false)
})
test('rolling cap survives midnight and retains partially overlapping hour',()=>{
 let s=gateDecision(emptyState(),'cleanup',t,ticket).state
 s=gateDecision(s,'cleanup_ok',t,ticket).state
 for(let i=0;i<PILOT_LIMIT;i++)s=gateDecision(s,'pilot',t).state
 assert.equal(gateDecision(s,'pilot',t+5*60_000).code,'limit')
 const near=t+24*3_600_000-60_000
 s=gateDecision(s,'cleanup',near,ticket).state
 s=gateDecision(s,'cleanup_ok',near,ticket).state
 assert.equal(gateDecision(s,'pilot',near).code,'limit')
 assert.equal(gateDecision(s,'pilot',t+25*3_600_000).code,'cleanup_stale')
 const fresh=t+25*3_600_000
 s=gateDecision(s,'cleanup',fresh,ticket).state
 s=gateDecision(s,'cleanup_ok',fresh,ticket).state
 assert.equal(gateDecision(s,'pilot',fresh).ok,true)
})
test('actual SQLite adapter shared by two callers, concurrent cap and restart',async()=>{
 const db=new DatabaseSync(':memory:')
 const storage={sql:{exec(q,...args){const p=db.prepare(q);return q.startsWith('SELECT')?p.all(...args):[p.run(...args)]}},
 transactionSync(f){db.exec('BEGIN IMMEDIATE');try{const r=f();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}}
 const a=new TrainCrowdGate({storage}), b=new TrainCrowdGate({storage})
 const bind=object=>trainCrowdGate({idFromName:n=>n,get:n=>({fetch:(u,init)=>object.fetch(new Request(u,init))})})
 const x=bind(a), y=bind(b)
 assert.equal((await x.pilot()).ok,false)
 const p=await y.cleanup(); assert.equal(p.ok,true)
 assert.equal((await x.cleanupOk(p.ticket)).ok,true)
 const decisions=await Promise.all(Array.from({length:PILOT_LIMIT+5},(_,i)=>(i%2?x:y).pilot()))
 assert.equal(decisions.filter(v=>v.ok).length,PILOT_LIMIT)
 assert.equal(decisions.filter(v=>v.code==='limit').length,5)
 assert.equal((await bind(new TrainCrowdGate({storage})).pilot()).code,'limit')
 assert.equal(trainCrowdGate(null),null)
 db.close()
})
