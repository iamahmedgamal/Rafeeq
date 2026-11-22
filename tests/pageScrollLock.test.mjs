import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { acquirePageScrollLock } from '../src/utils/pageScrollLock.js'

function documentFixture() {
  const style = () => {
    const data = new Map()
    return { getPropertyValue: key => data.get(key)?.value || '', getPropertyPriority: key => data.get(key)?.priority || '', setProperty: (key,value,priority='') => data.set(key,{value,priority}), removeProperty: key => data.delete(key) }
  }
  return { documentElement:{style:style()}, body:{style:style()} }
}
const overflow = doc => [doc.documentElement.style.getPropertyValue('overflow'),doc.body.style.getPropertyValue('overflow'),doc.body.style.getPropertyValue('overscroll-behavior')]

test('one modal locks html/body and restores every managed inline property',()=>{
  const doc=documentFixture(),release=acquirePageScrollLock(doc)
  assert.deepEqual(overflow(doc),['hidden','hidden','none'])
  release();assert.deepEqual(overflow(doc),['','',''])
})
test('overlapping dialogs remain locked until last owner, in either close order',()=>{
  for(const order of [[0,1],[1,0]]) {
    const doc=documentFixture(),owners=[acquirePageScrollLock(doc),acquirePageScrollLock(doc)]
    owners[order[0]]();assert.deepEqual(overflow(doc),['hidden','hidden','none'])
    owners[order[1]]();assert.deepEqual(overflow(doc),['','',''])
  }
})
test('double cleanup is safe and does not release another modal',()=>{
  const doc=documentFixture(),first=acquirePageScrollLock(doc),second=acquirePageScrollLock(doc)
  first();first();assert.deepEqual(overflow(doc),['hidden','hidden','none'])
  second();second();assert.deepEqual(overflow(doc),['','',''])
})
test('original values and important priorities are restored, not reset blindly',()=>{
  const doc=documentFixture();doc.body.style.setProperty('overflow','scroll','important');doc.documentElement.style.setProperty('overflow','auto');doc.body.style.setProperty('overscroll-behavior','contain','important')
  acquirePageScrollLock(doc)()
  assert.deepEqual(overflow(doc),['auto','scroll','contain'])
  assert.equal(doc.body.style.getPropertyPriority('overflow'),'important')
  assert.equal(doc.body.style.getPropertyPriority('overscroll-behavior'),'important')
})
test('StrictMode-style repeated setup/cleanup has no stale owner or hidden style',()=>{
  const doc=documentFixture()
  for(let i=0;i<20;i++) { const release=acquirePageScrollLock(doc);release() }
  assert.deepEqual(overflow(doc),['','',''])
  const release=acquirePageScrollLock(doc);assert.equal(overflow(doc)[0],'hidden');release();assert.deepEqual(overflow(doc),['','',''])
})
test('different documents do not share lock ownership',()=>{
  const a=documentFixture(),b=documentFixture(),ra=acquirePageScrollLock(a),rb=acquirePageScrollLock(b)
  ra();assert.deepEqual(overflow(a),['','','']);assert.deepEqual(overflow(b),['hidden','hidden','none']);rb()
})
test('assistant has one shared lock owner and only locks a rendered, available dialog',()=>{
  const source=fs.readFileSync(new URL('../src/components/AiAssistant.jsx',import.meta.url),'utf8')
  assert.match(source,/useModal\(visible,/)
  assert.match(source,/const visible = open && available/)
  assert.match(source,/if \(!available\) setOpen\(false\)/)
  assert.doesNotMatch(source,/style\.overflow|overscrollBehavior/)
})
