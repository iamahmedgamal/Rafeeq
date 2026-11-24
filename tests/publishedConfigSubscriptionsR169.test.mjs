import test from 'node:test'
import assert from 'node:assert/strict'
import {createPublishedConfigSubscriptions} from '../src/utils/publishedConfigSubscriptions.js'
const tick=()=>new Promise(r=>setImmediate(r))
function setup(){const watches=[],timers=[],probes=[];let stops=0;const subscribe=createPublishedConfigSubscriptions({watch:(kind,next,fail)=>{watches.push({kind,next,fail});return()=>stops++},probe:kind=>new Promise((resolve,reject)=>probes.push({kind,resolve,reject})),setTimer:fn=>{const timer={fn,cleared:false};timers.push(timer);return timer},clearTimer:t=>{if(t)t.cleared=true}});return{subscribe,watches,timers,probes,stops:()=>stops}}
const snapshot=value=>({metadata:{fromCache:false},exists:()=>true,data:()=>value})
test('simultaneous public config consumers share one watch/probe and retain independent cleanup',async()=>{
 const s=setup(),a=[],b=[];const offA=s.subscribe('appContent',x=>a.push(x)),offB=s.subscribe('appContent',x=>b.push(x));assert.equal(s.watches.length,1);assert.equal(s.timers.length,1)
 s.timers[0].fn();await tick();assert.equal(s.probes.length,1);s.probes[0].resolve(snapshot({title:'fixture'}));await tick();assert.equal(a.length,1);assert.equal(b.length,1)
 offA();offA();assert.equal(s.stops(),0);s.watches[0].next(snapshot({title:'fresh'}));assert.equal(a.length,1);assert.equal(b.length,2);offB();assert.equal(s.stops(),1)
})
test('late consumers receive current event and do not create duplicate policy transports',()=>{
 const s=setup(),a=[],b=[];const off=s.subscribe('liveControl',x=>a.push(x));s.watches[0].next(snapshot({enabled:false}));const off2=s.subscribe('liveControl',x=>b.push(x));assert.equal(b[0].snapshot.data().enabled,false);assert.equal(s.watches.length,1);assert(s.timers[0].cleared);s.watches[0].next(snapshot({enabled:true}));assert.equal(b[1].snapshot.data().enabled,true);off();off2()
})
test('kinds remain isolated; final unmount discards late probe and remount gets fresh transport',async()=>{
 const s=setup(),events=[];const off=s.subscribe('entitlements',x=>events.push(x));const other=s.subscribe('cardTemplates',()=>{});s.timers[0].fn();await tick();off();s.probes[0].resolve(snapshot({stale:true}));await tick();assert.equal(events.length,0);const next=[];const end=s.subscribe('entitlements',x=>next.push(x));assert.equal(s.watches.length,3);assert.equal(next.length,0);s.watches[0].next(snapshot({stale:true}));assert.equal(next.length,0);s.watches[2].next(snapshot({fresh:true}));assert.equal(next.length,1);end();other()
})
test('cached watch events cannot count as server proof, errors fan out and no retry loop starts',async()=>{
 const s=setup(),a=[],b=[];const off=s.subscribe('appContent',x=>a.push(x)),off2=s.subscribe('appContent',x=>b.push(x));s.watches[0].next({...snapshot({cached:true}),metadata:{fromCache:true}});assert.equal(a.length,0);s.watches[0].fail({code:'permission-denied'});assert.equal(a[0].error.code,'permission-denied');assert.equal(b.length,1);assert(s.timers[0].cleared);await tick();assert.equal(s.probes.length,0);off();off2()
})
test('a delayed fallback failure cannot override a successful live server update',async()=>{
 const s=setup(),events=[];const off=s.subscribe('liveControl',x=>events.push(x));s.timers[0].fn();await tick();s.watches[0].next(snapshot({safe:true}));s.probes[0].reject(Error('late-failure'));await tick();assert.equal(events.length,1);assert.equal(events[0].snapshot.data().safe,true);off()
})

test('in-flight fallback cannot overwrite a subsequent permission denial',async()=>{
 const s=setup(),events=[];const off=s.subscribe('entitlements',x=>events.push(x));s.timers[0].fn();await tick();s.watches[0].fail({code:'permission-denied'});s.probes[0].resolve(snapshot({oldAllowed:true}));await tick();assert.equal(events.length,1);assert.equal(events[0].error.code,'permission-denied');off()
})
