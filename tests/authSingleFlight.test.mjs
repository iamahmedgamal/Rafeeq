import test from 'node:test'
import assert from 'node:assert/strict'
import {createAuthSingleFlight} from '../src/utils/authSingleFlight.js'
test('25 concurrent initial callers share one identity and restore avoids sign-in',async()=>{
 let calls=0,resolve;const auth={currentUser:null,authStateReady:async()=>{}}
 const ensure=createAuthSingleFlight(auth,()=>{calls++;return new Promise(r=>{resolve=r})})
 const requests=Array.from({length:25},ensure);await new Promise(resolve=>setTimeout(resolve,0));assert.equal(calls,1)
 const user={uid:'local-single'};auth.currentUser=user;resolve({user});assert.ok((await Promise.all(requests)).every(v=>v===user));assert.equal(await ensure(),user);assert.equal(calls,1)
})
test('rejected attempt permits retry and restored user suppresses anonymous signup',async()=>{
 let calls=0;const auth={currentUser:null,authStateReady:async()=>{}}
 const ensure=createAuthSingleFlight(auth,async()=>{calls++;if(calls===1)throw Error('offline');return {user:{uid:'retry'}}})
 await assert.rejects(ensure());assert.equal((await ensure()).uid,'retry');assert.equal(calls,2)
 const existing={uid:'restored'};const restore={currentUser:null,authStateReady:async()=>{restore.currentUser=existing}}
 assert.equal(await createAuthSingleFlight(restore,()=>{throw Error('unexpected')})(),existing)
})
