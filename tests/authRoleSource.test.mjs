import test from 'node:test'
import assert from 'node:assert/strict'
import {watchAuthRole,STAFF_ROLE_WAIT_MS} from '../src/admin/authRoleSource.js'
function setup(){let auth,authError,role,error,stopRole=0,stopAuth=0,id=0;const timers=new Map(),states=[];const stop=watchAuthRole({watchAuth:(next,err)=>{auth=next;authError=err;return()=>stopAuth++},watchRole:(email,next,err)=>{role=next;error=err;return()=>stopRole++},isOwner:email=>email==='owner@test.invalid',onState:s=>states.push(s),setTimer:fn=>{timers.set(++id,fn);return id},clearTimer:id=>timers.delete(id)});return{states,timers,stop,auth:u=>auth(u),authError:()=>authError(),role:()=>role,error:()=>error,counts:()=>({stopRole,stopAuth}),tick:()=>{for(const [id,f]of [...timers]){timers.delete(id);f()}}}}
const user={uid:'staff',email:'staff@test.invalid',emailVerified:true},snap=(value,cached=false)=>({metadata:{fromCache:cached},data:()=>value})
test('staff role wait times out fail-closed, cached and late snapshots cannot grant access',()=>{
 assert.equal(STAFF_ROLE_WAIT_MS,15000);const x=setup();x.auth(user);const old=x.role();old(snap({role:'superadmin'},true));assert.equal(x.states.at(-1).loading,true);x.tick();assert.equal(x.states.at(-1).error,'unavailable');assert.equal(x.states.at(-1).role,null);old(snap({role:'owner'}));assert.equal(x.states.at(-1).role,null);assert.equal(x.counts().stopRole,1);x.stop()
})
test('fresh server role succeeds, missing role is denied not unavailable, errors stay distinct',()=>{
 const x=setup();x.auth(user);x.role()(snap({role:'editor',perms:{services:true}}));assert.equal(x.states.at(-1).role,'editor');assert.equal(x.timers.size,0);x.auth(user);x.role()(snap(undefined));assert.equal(x.states.at(-1).error,null);assert.equal(x.states.at(-1).role,null);x.auth(user);x.error()();assert.equal(x.states.at(-1).error,'unavailable');x.stop()
})
test('identity switch, teardown and pending auth timeout ignore old callbacks',()=>{
 const x=setup();x.auth(user);const old=x.role();x.auth(null);old(snap({role:'owner'}));assert.equal(x.states.at(-1).role,null);assert.equal(x.states.at(-1).loading,false);x.auth({...user,email:'owner@test.invalid'});assert.equal(x.states.at(-1).role,'owner');x.stop();const n=x.states.length;old(snap({role:'owner'}));x.auth(user);assert.equal(x.states.length,n);assert.equal(x.timers.size,0);assert.equal(x.counts().stopAuth,1)
 const y=setup();y.tick();assert.equal(y.states.at(-1).error,'unavailable');y.auth(user);y.role()(snap({role:'editor'}));assert.equal(y.states.at(-1).role,'editor');y.stop()
})
test('unverified identity never starts privileged role resolution and auth failure is retriable error',()=>{
 const x=setup();x.auth({...user,emailVerified:false});assert.equal(x.role(),undefined);assert.equal(x.states.at(-1).role,null);x.authError();assert.equal(x.states.at(-1).error,'unavailable');x.stop()
})

test('a granted owner is an owner without a staff record, and a revocation ends the session', async () => {
  const { watchAuthRole } = await import('../src/admin/authRoleSource.js')
  const states = []
  const revoked = []
  let grantNext = null
  const stop = watchAuthRole({
    watchAuth: next => { next({ email: 'granted.owner@example.test', emailVerified: true }); return () => {} },
    watchRole: (email, next) => { next({ metadata: { fromCache: false }, data: () => null }); return () => {} },
    watchGrant: (email, next) => { grantNext = next; return () => {} },
    isOwner: () => false,
    onRevoked: email => revoked.push(email),
    onState: state => states.push(state),
    setTimer: () => 1,
    clearTimer: () => {}
  })
  grantNext({ metadata: { fromCache: false }, data: () => ({ active: true }) })
  assert.equal(states.at(-1).role, 'owner')
  grantNext({ metadata: { fromCache: false }, data: () => ({ active: false }) })
  assert.equal(states.at(-1).role, null)
  assert.deepEqual(revoked, ['granted.owner@example.test'])
  stop()
})

test('a missing grant row is "no grant", not a failure: the staff record still decides', async () => {
  const { watchAuthRole } = await import('../src/admin/authRoleSource.js')
  const states = []
  let grantNext = null
  const stop = watchAuthRole({
    watchAuth: next => { next({ email: 'staffer@example.test', emailVerified: true }); return () => {} },
    watchRole: (email, next) => { next({ metadata: { fromCache: false }, data: () => ({ role: 'admin', perms: { tickets: true } }) }); return () => {} },
    watchGrant: (email, next) => { grantNext = next; return () => {} },
    isOwner: () => false,
    onRevoked: () => { throw new Error('nothing was revoked') },
    onState: state => states.push(state),
    setTimer: () => 1,
    clearTimer: () => {}
  })
  grantNext({ metadata: { fromCache: false }, data: () => undefined })
  assert.equal(states.at(-1).role, 'admin')
  assert.equal(states.at(-1).error, null)
  stop()
})

test('a root owner never reads a grant row at all', async () => {
  const { watchAuthRole } = await import('../src/admin/authRoleSource.js')
  const states = []
  let grants = 0
  const stop = watchAuthRole({
    watchAuth: next => { next({ email: 'iamahmedgamal.ag@gmail.com', emailVerified: true }); return () => {} },
    watchRole: () => { throw new Error('a root owner must not need a staff record'); },
    watchGrant: () => { grants += 1; return () => {} },
    isOwner: () => true,
    onState: state => states.push(state),
    setTimer: () => 1,
    clearTimer: () => {}
  })
  assert.equal(states.at(-1).role, 'owner')
  assert.equal(grants, 0)
  stop()
})
