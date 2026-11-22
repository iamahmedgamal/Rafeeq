import test from 'node:test'
import assert from 'node:assert/strict'
import { withRequestDeadline } from '../src/utils/requestDeadline.js'
const wait = ms => new Promise(r => setTimeout(r,ms))
test('request deadline returns successful operation without aborting it',async()=>{
  let signal
  assert.equal(await withRequestDeadline(s=>{signal=s;return 42},20),42)
  await wait(30);assert.equal(signal.aborted,false)
})
test('request deadline releases a never-returning token or request',async()=>{
  let signal
  await assert.rejects(withRequestDeadline(s=>{signal=s;return new Promise(()=>{})},5),{name:'AbortError'})
  assert.equal(signal.aborted,true)
})
test('late token completion cannot launch a guarded mutation after timeout',async()=>{
  let mutations=0
  await assert.rejects(withRequestDeadline(async signal=>{await wait(35);if(signal.aborted)return;mutations++},5),{name:'AbortError'})
  await wait(45);assert.equal(mutations,0)
})
