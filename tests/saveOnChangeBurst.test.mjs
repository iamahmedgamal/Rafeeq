import test from 'node:test'
import assert from 'node:assert/strict'
import { createSaveOnChange } from '../src/utils/saveOnChange.js'
test('a completed edit during upload schedules the next upload', async () => {
  let release, started, calls=0
  const entered = new Promise(r=>{started=r})
  const blocked = new Promise(r=>{release=r})
  const save = createSaveOnChange({run:async()=>{calls++; if(calls===1){started();await blocked} return {ok:true}}})
  const first = save('expenses')
  await entered
  const second = save('expenses')
  assert.equal(first,second)
  release()
  await second
  assert.equal(calls,2)
})
