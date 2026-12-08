import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Ahmed counted the misbaha on the phone (18:40) and said some counts buzz and some do not.
// Cause: the shared haptic path drops every call inside 350 ms of the last one, so a person
// counting faster than about three a second loses most of the taps. The misbaha is a deliberate
// counter, so its tap asks for the buzz unconditionally; the throttle stays for nested handlers.
const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}
let buzzes=0
Object.defineProperty(globalThis,'navigator',{value:{vibrate:()=>{buzzes++;return true}},configurable:true,writable:true})
const {haptic}=await import('../src/utils/haptics.js')

test('a throttled tap inside the window is dropped, which is the bug being fixed',()=>{
  store.clear();store.set('rfq_haptic_level','light');buzzes=0
  haptic(10)
  haptic(10)
  assert.equal(buzzes,1,'the second unforced tap inside 350 ms is swallowed')
})

test('a forced tap always buzzes, so every misbaha count is felt',()=>{
  store.clear();store.set('rfq_haptic_level','light');buzzes=0
  for(let i=0;i<16;i++)haptic(10,true)
  assert.equal(buzzes,16,'sixteen fast counts buzz sixteen times')
})

test('the user turning vibration off still wins over a forced tap',()=>{
  store.clear();buzzes=0
  store.set('rfq_haptic_level','off')
  haptic(10,true)
  assert.equal(buzzes,0,'إيقاف means no buzz, force or not')
})

test('the misbaha count is the control that asks for the buzz unconditionally',()=>{
  const source=readFileSync(new URL('../src/components/Worship.jsx',import.meta.url),'utf8')
  const start=source.indexOf('const bumpTasbeeh = ()')
  assert.ok(start>0,'bumpTasbeeh is still the misbaha counter')
  const body=source.slice(start,source.indexOf('\n  }',start))
  assert.match(body,/haptic\(10, true\)/,'bumpTasbeeh passes force')
})
