import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Ahmed, 8 Dec: the vibration is not a nice thing. A fresh install must not buzz: off is the default, and the
// level the member picks in حسابي → «قوة الاهتزاز» is the only thing that turns it on.
const store=new Map()
globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}
const buzzes=[]
Object.defineProperty(globalThis,'navigator',{value:{vibrate:ms=>{buzzes.push(ms);return true}},configurable:true})

const {haptic,getHapticLevel,setHapticLevel}=await import('../src/utils/haptics.js')

test('a member who never touched the setting gets no vibration',()=>{
  store.clear()
  assert.equal(getHapticLevel(),'off')
  buzzes.length=0
  haptic(10,true)
  assert.deepEqual(buzzes,[],'the default must not vibrate')
})

test('turning it on from settings is what makes it vibrate',()=>{
  store.clear()
  assert.equal(setHapticLevel('light'),'light')
  assert.equal(getHapticLevel(),'light')
  buzzes.length=0
  haptic(10,true)
  assert.equal(buzzes.length,1,'the level the member chose is the one that fires')
})

test('turning it back off silences it again',()=>{
  store.clear()
  setHapticLevel('medium')
  assert.equal(setHapticLevel('off'),'off')
  buzzes.length=0
  haptic(10,true)
  assert.deepEqual(buzzes,[])
})

test('an unknown stored value falls back to off, not to a level nobody chose',()=>{
  store.clear()
  store.set('rfq_haptic_level','loud')
  assert.equal(getHapticLevel(),'off')
})

test('the setting the member sees still offers every level',()=>{
  const src=readFileSync(new URL('../src/utils/haptics.js',import.meta.url),'utf8')
  for(const id of ['off','light','medium','heavy']) assert.match(src,new RegExp(`id:'${id}'`))
})

test('nothing vibrates without asking this module for the level',()=>{
  for(const f of ['src/App.jsx','src/components/Worship.jsx']){
    const src=readFileSync(new URL('../'+f,import.meta.url),'utf8')
    assert.ok(!/navigator\.vibrate/.test(src),`${f} vibrates without asking the level`)
  }
})
