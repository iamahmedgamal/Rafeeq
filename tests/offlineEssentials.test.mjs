import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  isOfflineNow, subscribeOnlineStatus, offlineEssentials,
  OFFLINE_ESSENTIALS, OFFLINE_NEEDS_NET
} from '../src/utils/onlineStatus.js'

const VALID_TABS = ['home','services','transit','family','worship','bills','expenses','community','vault','cards','products','schools','emergency','abroad','goals','ask','inbox','suggest','profile']

test('isOfflineNow is false without a navigator and respects navigator.onLine', () => {
  const saved = globalThis.navigator
  try {
    Object.defineProperty(globalThis, 'navigator', { value: undefined, configurable: true })
    assert.equal(isOfflineNow(), false)
    Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true })
    assert.equal(isOfflineNow(), false)
    Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true })
    assert.equal(isOfflineNow(), true)
  } finally {
    Object.defineProperty(globalThis, 'navigator', { value: saved, configurable: true })
  }
})

test('subscribeOnlineStatus reports flips and unsubscribes cleanly', () => {
  const handlers = {}
  const removed = []
  const fakeWindow = {
    addEventListener: (ev, fn) => { handlers[ev] = fn },
    removeEventListener: (ev, fn) => { removed.push([ev, fn]) }
  }
  const saved = globalThis.window
  globalThis.window = fakeWindow
  try {
    const seen = []
    const unsub = subscribeOnlineStatus(v => seen.push(v))
    handlers.offline()
    handlers.online()
    handlers.offline()
    assert.deepEqual(seen, [true, false, true])
    unsub()
    assert.deepEqual(removed, [['online', handlers.online], ['offline', handlers.offline]])
  } finally {
    globalThis.window = saved
  }
  // without a window it is a safe no-op
  const saved2 = globalThis.window
  delete globalThis.window
  try { assert.doesNotThrow(() => subscribeOnlineStatus(() => {})()) } finally { globalThis.window = saved2 }
})

test('offline essentials contract: bilingual, unique, pointing at real tabs', () => {
  for (const list of [OFFLINE_ESSENTIALS, OFFLINE_NEEDS_NET]) {
    const ids = list.map(x => x.id)
    assert.equal(new Set(ids).size, ids.length, 'unique ids')
    for (const x of list) {
      assert.ok(x.ar && x.en, x.id + ' has both languages')
      assert.ok(VALID_TABS.includes(x.tab), x.id + ' points at a real tab: ' + x.tab)
    }
  }
  // the promised essentials are all present
  for (const id of ['prayer', 'mushaf', 'adhkar', 'transit', 'services']) {
    assert.ok(OFFLINE_ESSENTIALS.some(x => x.id === id), 'missing essential ' + id)
  }
  // community and the assistant must never be presented as offline-capable
  assert.ok(OFFLINE_NEEDS_NET.some(x => x.id === 'community'))
  assert.ok(OFFLINE_NEEDS_NET.some(x => x.id === 'ask'))
  const { works, needsNet } = offlineEssentials('en')
  assert.ok(works.every(x => x.label === OFFLINE_ESSENTIALS.find(e => e.id === x.id).en))
  assert.ok(needsNet.length === OFFLINE_NEEDS_NET.length)
})

test('App renders the shared offline notice and keeps no private copy of the listeners', () => {
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.ok(app.includes("import OfflineModeNotice from './components/OfflineModeNotice'"))
  assert.ok(app.includes('<OfflineModeNotice lang={lang}/>'))
  assert.ok(!app.includes("window.addEventListener('offline'"), 'App must not own offline listeners anymore')
  const notice = fs.readFileSync(new URL('../src/components/OfflineModeNotice.jsx', import.meta.url), 'utf8')
  assert.ok(notice.includes('useOnlineStatus'))
  assert.ok(notice.includes('OfflineBanner'))
})

test('offline coverage claims match what the app actually caches locally', () => {
  const prayer = fs.readFileSync(new URL('../src/utils/prayerSchedule.js', import.meta.url), 'utf8')
  assert.ok(prayer.includes('readCachedPrayerSchedule'), 'prayer times are cached on device')
  const mushaf = fs.readFileSync(new URL('../src/utils/mushafCache.js', import.meta.url), 'utf8')
  assert.ok(mushaf.includes('getCachedMushafBlobUrl') && mushaf.includes('downloadMushafRange'), 'mushaf pages are cached/downloadable')
  const refCache = fs.readFileSync(new URL('../src/utils/refCache.js', import.meta.url), 'utf8')
  assert.ok(refCache.includes("['services', 'transitData', 'intercityData', 'familyGuides']"), 'reference data is cached on device')
  // loadRefCollection falls back to cached docs when the network read fails
  assert.ok(refCache.includes('return cached ? cached.docs : null'), 'reference cache serves stale data while offline')
})
