import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { canTellLinkType, isOnWifi, readConnection, subscribeConnection } from '../src/utils/mushafWifi.js'
import { AUTO_OFF_KEY, MUSHAF_PAGES, createMushafRunner, mushafLinkNoteShown } from '../src/utils/mushafOffline.js'
import { buildQfaZip, zipFetch } from './qfaZipFixture.mjs'
import { downloadMushafRange } from '../src/utils/mushafCache.js'

const settle = async (n = 6) => {
  for (let i = 0; i < n; i++) await new Promise(r => setImmediate(r))
}

function fakeStore() {
  const m = new Map()
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
    _m: m
  }
}

function fakeNav(type, extra = {}) {
  const conn = { type, addEventListener() {}, removeEventListener() {}, ...extra }
  return { onLine: true, connection: conn, _conn: conn }
}

// Same contract as downloadMushafRange: skip what is already stored, stop between pages when
// shouldContinue says so, and report progress after every page.
function fakeDownloader(stored, fetched, { onPage } = {}) {
  return async (from, to, onProgress, signal, options = {}) => {
    const total = to - from + 1
    let done = 0
    let skipped = 0
    let failed = 0
    for (let p = from; p <= to; p++) {
      if (signal?.aborted) break
      if (options.shouldContinue && !options.shouldContinue(p)) break
      if (stored.has(p)) {
        skipped++
        done++
        onProgress?.({ done, total, current: p, failed, skipped })
        continue
      }
      onPage?.(p)
      fetched.push(p)
      stored.add(p)
      done++
      onProgress?.({ done, total, current: p, failed, skipped })
    }
    return { done, total, failed, skipped }
  }
}

test('the gate is connection.type === wifi and nothing else', () => {
  assert.equal(isOnWifi(fakeNav('wifi')), true)
  for (const type of ['cellular', 'ethernet', 'none', 'bluetooth', 'wimax', 'other', 'unknown', '']) {
    assert.equal(isOnWifi(fakeNav(type)), false, `type ${type}`)
  }
  // effectiveType is a throughput class: it reads '4g' on Wi-Fi too, so it can never decide this.
  assert.equal(isOnWifi({ onLine: true, connection: { effectiveType: '4g' } }), false)
  assert.equal(isOnWifi({ onLine: true, connection: { type: '4g' } }), false)
  // iOS Safari and Firefox do not implement the interface at all.
  assert.equal(isOnWifi({ onLine: true }), false)
  assert.equal(isOnWifi(null), false)
  assert.equal(readConnection(fakeNav('cellular')).reported, true)
  assert.equal(readConnection({ onLine: true, connection: {} }).reported, false)
})

test('connection changes and the online/offline pair reach the listener, and unsubscribe stops them', () => {
  const listeners = {}
  const add = k => f => {
    listeners[k] = f
  }
  const remove = k => f => {
    if (listeners[k] === f) delete listeners[k]
  }
  const conn = { type: 'wifi', addEventListener: (k, f) => add(k)(f), removeEventListener: (k, f) => remove(k)(f) }
  const win = { addEventListener: (k, f) => add(k)(f), removeEventListener: (k, f) => remove(k)(f) }
  const nav = { onLine: true, connection: conn }
  const seen = []
  const off = subscribeConnection(info => seen.push(info.type), nav, win)
  conn.type = 'cellular'
  listeners.change()
  listeners.offline()
  assert.deepEqual(seen, ['cellular', 'cellular'])
  off()
  assert.deepEqual(Object.keys(listeners), [])
})

test('first open on Wi-Fi downloads once; cellular and unknown never start it', async () => {
  const store = fakeStore()
  const stored = new Set()
  const fetched = []
  const progress = []
  const run = createMushafRunner({ store, nav: () => fakeNav('wifi'), win: () => null, download: fakeDownloader(stored, fetched), count: async () => stored.size })
  run.subscribe(s => progress.push(s))
  run.watch()
  await settle()
  assert.equal(fetched.length, MUSHAF_PAGES, 'the whole mushaf downloads by itself')
  assert.deepEqual(fetched.slice(0, 3), [1, 2, 3])
  assert.equal(run.getState().phase, 'complete')
  assert.ok(progress.some(s => s.busy && s.total === MUSHAF_PAGES && s.done > 0), 'the run reports progress while it goes')
  // A second open with everything already stored does nothing.
  run.watch()
  await settle()
  assert.equal(fetched.length, MUSHAF_PAGES)

  for (const type of ['cellular', 'unknown']) {
    const stored2 = new Set()
    const fetched2 = []
    const run2 = createMushafRunner({ store: fakeStore(), nav: () => fakeNav(type), win: () => null, download: fakeDownloader(stored2, fetched2), count: async () => stored2.size })
    run2.watch()
    await settle()
    assert.equal(fetched2.length, 0, `${type} must not download`)
    assert.equal(run2.getState().busy, false)
  }
})

test('a stop is a decision: it ends the run and no later open starts the download again', async () => {
  const store = fakeStore()
  const stored = new Set()
  const fetched = []
  let run
  const download = fakeDownloader(stored, fetched, { onPage: () => { if (fetched.length === 3) run.stop() } })
  run = createMushafRunner({ store, nav: () => fakeNav('wifi'), win: () => null, download, count: async () => stored.size })
  run.watch()
  await settle()
  // The page in flight when the stop lands is stored; nothing after it is fetched.
  assert.ok(fetched.length >= 3 && fetched.length <= 4, `stopped after ${fetched.length} pages`)
  assert.ok(fetched.length < MUSHAF_PAGES)
  assert.equal(store.getItem(AUTO_OFF_KEY), '1')
  assert.equal(run.getState().busy, false)
  assert.equal(run.getState().phase, 'stopped')

  const fetched2 = []
  const reopened = createMushafRunner({ store, nav: () => fakeNav('wifi'), win: () => null, download: fakeDownloader(stored, fetched2), count: async () => stored.size })
  reopened.watch()
  await settle()
  assert.deepEqual(fetched2, [], 'the next open respects the stop')
  // Asking for the whole mushaf by hand lifts it again.
  reopened.setAutoAllowed(true)
  reopened.watch()
  await settle()
  assert.ok(fetched2.length > 0)
})

test('stopping a manual download is not a decision about the automatic one', async () => {
  const store = fakeStore()
  const stored = new Set()
  const fetched = []
  let run
  const download = fakeDownloader(stored, fetched, { onPage: () => { if (fetched.length === 2) run.stop() } })
  run = createMushafRunner({ store, nav: () => fakeNav('wifi'), win: () => null, download, count: async () => stored.size })
  await run.start({ from: 1, to: 604 })
  assert.equal(store.getItem(AUTO_OFF_KEY), null, 'a stopped manual run must not turn the automatic one off')
  assert.equal(run.getState().phase, 'stopped')
  const before = fetched.length
  run.watch()
  await settle()
  assert.equal(stored.size, MUSHAF_PAGES, 'the automatic run still runs after a manual stop')
  assert.equal(fetched.length, MUSHAF_PAGES)
  assert.ok(fetched.length > before)
})

test('a run that loses Wi-Fi stops on the spot and resumes where it stopped when Wi-Fi returns', async () => {
  const store = fakeStore()
  const stored = new Set()
  const fetched = []
  let change = null
  const nav = fakeNav('wifi', { addEventListener: (k, f) => { if (k === 'change') change = f }, removeEventListener: () => {} })
  const download = fakeDownloader(stored, fetched, {
    onPage: p => {
      if (p === 3) nav._conn.type = 'cellular'
    }
  })
  const run = createMushafRunner({ store, nav: () => nav, win: () => null, download, count: async () => stored.size })
  run.watch()
  await settle()
  assert.deepEqual(fetched, [1, 2, 3], 'page 4 was never fetched on mobile data')
  assert.equal(run.getState().phase, 'waiting-wifi')
  assert.equal(store.getItem(AUTO_OFF_KEY), null, 'a Wi-Fi drop is not a decision to stop')

  nav._conn.type = 'wifi'
  change()
  await settle()
  assert.equal(stored.size, MUSHAF_PAGES)
  assert.equal(fetched.length, MUSHAF_PAGES)
  assert.deepEqual(fetched.filter(p => p <= 3), [1, 2, 3], 'nothing already stored was downloaded twice')
})

test('the real page loop honours the gate and skips stored pages when it resumes', async () => {
  const realCaches = globalThis.caches
  const realFetch = globalThis.fetch
  const entries = new Map()
  const cache = {
    async match(key) {
      const url = typeof key === 'string' ? key : key.url
      return entries.get(url)
    },
    async put(key, res) {
      const url = typeof key === 'string' ? key : key.url
      entries.set(url, res)
    },
    async delete(key) {
      entries.delete(typeof key === 'string' ? key : key.url)
    },
    async keys() {
      return [...entries.keys()].map(url => ({ url }))
    }
  }
  const calls = []
  globalThis.caches = { open: async () => cache, delete: async () => true }
  globalThis.fetch = zipFetch(buildQfaZip([1, 2, 3, 4, 5, 6]), calls)
  try {
    let wifi = true
    const first = await downloadMushafRange(1, 6, p => {
      if (p.done === 3) wifi = false
    }, null, { attempts: 1, shouldContinue: () => wifi })
    assert.equal(first.done, 3)
    assert.equal(entries.size, 3, 'the loop stopped at the gate, with three pages stored')
    const afterFirst = calls.length

    const second = await downloadMushafRange(1, 6, null, null, { attempts: 1, shouldContinue: () => true })
    assert.equal(second.done, 6)
    assert.equal(second.skipped, 3, 'the three stored pages were skipped, not re-downloaded')
    assert.ok(calls.length > afterFirst, 'the remaining pages were read from the archive')
    assert.equal(entries.size, 6)
  } finally {
    globalThis.caches = realCaches
    globalThis.fetch = realFetch
  }
})

test('the app reads the gate in one place and shows the run', () => {
  for (const f of ['src/App.jsx', 'src/components/Worship.jsx', 'src/components/MushafOfflineBar.jsx', 'src/utils/mushafOffline.js']) {
    const src = fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
    assert.ok(!/effectiveType|saveData/.test(src), `${f} must not decide the gate from a throughput class or a preference`)
  }
  const wifi = fs.readFileSync(new URL('../src/utils/mushafWifi.js', import.meta.url), 'utf8')
  assert.ok(wifi.includes("type === WIFI") && wifi.includes("export const WIFI = 'wifi'"))
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  assert.ok(app.includes('startMushafAutoWatch()'), 'the app starts the watch at open')
  assert.ok(app.includes("tab==='worship'&&<Worship"), 'the progress bar is shown through the Worship section')
  const w = fs.readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  assert.ok(w.includes('startMushafRun') && w.includes('stopMushafRun'))
  assert.ok(!w.includes('downloadMushafRange'), 'one runner owns the download, so one stop and one progress source')
  const bar = fs.readFileSync(new URL('../src/components/MushafOfflineBar.jsx', import.meta.url), 'utf8')
  assert.ok(bar.includes('run.done') && bar.includes('run.total') && bar.includes('stopMushafRun'))
  assert.equal(MUSHAF_PAGES, 604)
})


test('a device that cannot report a link type is told apart from one that can', () => {
  for (const type of ['wifi', 'cellular', 'ethernet', 'none', 'bluetooth', 'wimax', 'other']) {
    assert.equal(canTellLinkType(fakeNav(type)), true, `type ${type} is a real answer`)
  }
  // 'unknown' is a reported value that says nothing, and iOS Safari and Firefox report nothing.
  assert.equal(canTellLinkType(fakeNav('unknown')), false)
  assert.equal(canTellLinkType(fakeNav('')), false)
  assert.equal(canTellLinkType({ onLine: true, connection: {} }), false)
  assert.equal(canTellLinkType({ onLine: true }), false)
  assert.equal(canTellLinkType(null), false)
})

test('the "cannot tell" sentence appears only when the device cannot tell and pages are missing', () => {
  // Offline is the case the note exists for now: online, the reader fetches the page and there is nothing to explain.
  const shown = (known, cachedPages, busy = false, online = false) => mushafLinkNoteShown({ known, cachedPages, busy, online })
  assert.equal(shown(false, 0), true, 'offline, cannot tell the link type and nothing stored: explain it')
  assert.equal(shown(false, 120), true, 'offline, cannot tell and a part stored: still explain it')
  assert.equal(shown(true, 0), false, 'the device can tell: say nothing')
  assert.equal(shown(true, 120), false)
  assert.equal(shown(false, MUSHAF_PAGES), false, 'nothing left to download: say nothing')
  assert.equal(shown(false, 0, true), false, 'a run is in flight: the bar speaks instead')
  assert.equal(shown(false, 0, false, true), false, 'online with nothing stored: the reader just reads the page')
  assert.equal(shown(true, 0, false, true), false, 'online: silent whatever else is true')
})

test('the download card renders that sentence and it is silent when the type is known', () => {
  const w = fs.readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  assert.ok(w.includes("import MushafLinkNote from './MushafLinkNote'"))
  assert.ok(w.includes('mushafLinkNoteShown({ known: linkKnown, cachedPages: cachedCount, busy: dlState.busy, online })'), 'the note is told whether the device is online')
  assert.ok(w.includes('useState(() => canTellLinkType())'), 'the first render already knows')
  assert.ok(w.includes('subscribeConnection(info => { setLinkKnown(info.tells); setOnline(info.online) })'), 'and it follows the connection, for both the link type and being online')
  const note = fs.readFileSync(new URL('../src/components/MushafLinkNote.jsx', import.meta.url), 'utf8')
  assert.ok(note.includes('if (!show) return null'), 'renders nothing unless it is shown')
  // The warning must name the card's one primary control, whatever it is called in that state, so it
  // cannot point at the weaker button underneath it.
  assert.ok(note.includes('«{label}»') && note.includes('{label: (label)}'), 'names the primary control by the label it is given')
  assert.ok(w.includes('label={mushafPrimaryLabel}'), 'and the card passes that label in')
  assert.ok(!note.includes('تحميل المصحف كاملاً'), 'never points at the secondary download button')
  assert.ok(note.includes('هتقرأ بعدها من غير نت'), 'says what happens after the download')
  assert.ok(!note.includes('السبب'), 'no separate reason line under it')
  assert.ok(w.includes('wt("هتبدأ من الفاتحة")'), 'with no bookmark the card says where reading starts')
  assert.ok(w.includes('wt("كمّل من {label}", {label: (wirdResumeLabel(readResume))})'), 'with a bookmark it says to carry on from that page')
  for (const word of ['connection.type', 'navigator', 'WebView', 'Wi-Fi API']) {
    assert.ok(!note.includes(word), `the sentence stays free of ${word}`)
  }
})
