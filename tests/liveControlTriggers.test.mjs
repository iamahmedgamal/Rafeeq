import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { watchLiveControlTriggers } from '../src/utils/liveControlClient.js'

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')

const fakeTargets = () => {
  const listeners = new Map()
  const make = (name) => ({
    addEventListener: (type, fn) => listeners.set(name + ':' + type, fn),
    removeEventListener: (type) => listeners.delete(name + ':' + type),
  })
  const fire = (key) => { const fn = listeners.get(key); if (fn) fn() }
  return { doc: make('doc'), win: make('win'), listeners, fire }
}

test('a switch is re-checked when the app returns, when the window takes focus, and when the phone comes back online', () => {
  const { doc, win, listeners, fire } = fakeTargets()
  let calls = 0
  watchLiveControlTriggers({ doc, win, onChange: () => { calls += 1 } })
  assert.deepEqual([...listeners.keys()].sort(), [
    'doc:visibilitychange', 'win:focus', 'win:online', 'win:pageshow',
  ])
  for (const key of ['doc:visibilitychange', 'win:focus', 'win:pageshow', 'win:online']) fire(key)
  assert.equal(calls, 4)
})

test('the detach function removes every listener it added', () => {
  const { doc, win, listeners } = fakeTargets()
  const detach = watchLiveControlTriggers({ doc, win, onChange: () => {} })
  assert.equal(listeners.size, 4)
  detach()
  assert.equal(listeners.size, 0)
})

test('a missing document or window is not a crash', () => {
  assert.doesNotThrow(() => watchLiveControlTriggers({})())
  assert.doesNotThrow(() => watchLiveControlTriggers({ doc: {}, win: {}, onChange: () => {} })())
  assert.doesNotThrow(() => watchLiveControlTriggers())
})

test('the app uses these triggers for the kill switch, and the network coming back is one of them', () => {
  const config = read('../src/utils/publishedConfig.js')
  assert.ok(config.includes('watchLiveControlTriggers'), 'the live control branch must use the shared triggers')
  assert.ok(config.includes("win:typeof window==='undefined'?null:window"), 'the window triggers must be wired, not only the document')
  assert.ok(!config.includes("document.addEventListener('visibilitychange',onVisible)"), 'the visibility-only listener must be gone')
  const client = read('../src/utils/liveControlClient.js')
  assert.ok(client.includes("add(win, 'online')"), 'coming back online must trigger a re-check')
})
