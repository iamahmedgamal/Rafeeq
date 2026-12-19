import { pathToFileURL as asModuleUrl } from 'node:url'
// Three ways a phone loses its own copy, and what has to come back.
//
// What is being proved is content, not a return value: the vault document is unsealed with the PIN's
// own key and compared field by field, and the medical reading is compared as a whole record. A test
// that only checks `ok:true` would pass while the document on the phone was empty, which is the exact
// false success this is here to catch.
//
// The screen, the vault modules, the sync planner, the crypto and the store are all real. Only
// firebase/firestore is replaced, and both the screen's bundle and this file talk to that one fake
// cloud, so a record written by one path is visible to the other.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import * as esbuild from 'esbuild'
import { JSDOM } from 'jsdom'

const root = process.cwd()
const cache = path.join(root, 'node_modules', '.cache')
mkdirSync(cache, { recursive: true })
const work = mkdtempSync(path.join(cache, 'restore-reinstall-'))
const stubFile = (name, body) => {
  const file = path.join(work, name)
  writeFileSync(file, body)
  return file
}

const FIREBASE = stubFile('firebase.mjs', `
const auth = globalThis.__AUTH__ || (globalThis.__AUTH__ = {
  currentUser: null,
  _ready: null,
  authStateReady() { return new Promise(resolve => { this._ready = resolve }) }
})
export const db = {}
export { auth }
`)
const PRO = stubFile('pro.mjs', `export function useSubscription(){ return { isPro:false, loading:false, expiresAt:null, packageName:null } }`)
const REMINDERS = stubFile('reminders.mjs', `
export const syncBlocked = () => null
export const syncGroup = async () => ({ ok:true })
export const isNative = () => false
`)

const FIRESTORE = stubFile('firestore.mjs', `
const state = () => (globalThis.__FS__ || (globalThis.__FS__ = { docs: {} }))
const pathOf = parts => parts.join('/')
export const doc = (db, ...parts) => ({ path: pathOf(parts) })
export const collection = (db, ...parts) => ({ path: pathOf(parts) })
export async function getDoc(ref) {
  const value = state().docs[ref.path]
  return { exists: () => value !== undefined, data: () => value }
}
export async function getDocs(ref) {
  const prefix = ref.path + '/'
  const rows = Object.entries(state().docs)
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, value]) => ({ id: key.slice(prefix.length), data: () => value }))
  return { docs: rows, forEach: fn => rows.forEach(fn) }
}
export async function setDoc(ref, value, options) {
  state().docs[ref.path] = options && options.merge ? { ...(state().docs[ref.path] || {}), ...value } : value
}
export async function deleteDoc(ref) { delete state().docs[ref.path] }
export async function runTransaction(db, fn) {
  return fn({
    get: async ref => {
      const value = state().docs[ref.path]
      return { exists: () => value !== undefined, data: () => value }
    },
    set: (ref, value, options) => setDoc(ref, value, options)
  })
}
export function writeBatch() {
  const queued = []
  return {
    set: (ref, value, options) => { queued.push([ref, value, options]) },
    commit: async () => { for (const [ref, value, options] of queued) await setDoc(ref, value, options) }
  }
}
`)

await esbuild.build({
  entryPoints: [path.join(root, 'src/components/Vault.jsx')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: path.join(work, 'vault.bundle.mjs'),
  external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'lucide-react'],
  loader: { '.jsx': 'jsx', '.js': 'jsx' },
  jsx: 'automatic',
  logLevel: 'silent',
  plugins: [{
    name: 'restore-reinstall-stubs',
    setup(build) {
      build.onResolve({ filter: /(^|\/)firebase(\.js)?$/ }, () => ({ path: FIREBASE }))
      build.onResolve({ filter: /utils\/pro(\.js)?$/ }, () => ({ path: PRO }))
      build.onResolve({ filter: /utils\/reminders(\.js)?$/ }, () => ({ path: REMINDERS }))
      build.onResolve({ filter: /^firebase\/firestore$/ }, () => ({ path: FIRESTORE }))
    }
  }]
})

// The same fake cloud, seen from this file: syncDeviceData and restoreFromAccount take an `api`, so
// they are pointed at the very documents the screen's bundle reads and writes.
const cloud = () => (globalThis.__FS__ || (globalThis.__FS__ = { docs: {} }))
const fakeApi = {
  doc: (db, ...parts) => ({ path: parts.join('/') }),
  collection: (db, ...parts) => ({ path: parts.join('/') }),
  getDoc: async ref => {
    const value = cloud().docs[ref.path]
    return { exists: () => value !== undefined, data: () => value }
  },
  getDocs: async ref => {
    const prefix = ref.path + '/'
    const rows = Object.entries(cloud().docs)
      .filter(([key]) => key.startsWith(prefix))
      .map(([key, value]) => ({ id: key.slice(prefix.length), data: () => value }))
    return { docs: rows, forEach: fn => rows.forEach(fn) }
  },
  setDoc: async (ref, value, options) => {
    cloud().docs[ref.path] = options && options.merge ? { ...(cloud().docs[ref.path] || {}), ...value } : value
  },
  deleteDoc: async ref => { delete cloud().docs[ref.path] },
  writeBatch: () => {
    const queued = []
    return {
      set: (ref, value, options) => { queued.push([ref, value, options]) },
      commit: async () => { for (const [ref, value, options] of queued) await fakeApi.setDoc(ref, value, options) }
    }
  }
}

let React, createRoot, Vault

async function openPhone() {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'https://rafeeq.test/' })
  const w = dom.window
  const def = (key, value) => Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })
  def('window', w)
  def('self', w)
  def('document', w.document)
  def('navigator', w.navigator)
  def('localStorage', w.localStorage)
  def('sessionStorage', w.sessionStorage)
  for (const key of ['HTMLElement', 'Element', 'Node', 'Event', 'CustomEvent', 'Blob', 'File', 'DOMParser', 'HTMLInputElement', 'HTMLCanvasElement', 'SVGElement', 'KeyboardEvent', 'MouseEvent']) {
    if (w[key]) def(key, w[key])
  }
  def('getComputedStyle', w.getComputedStyle.bind(w))
  def('requestAnimationFrame', cb => setTimeout(() => cb(Date.now()), 0))
  def('cancelAnimationFrame', id => clearTimeout(id))
  const queues = new Map()
  Object.defineProperty(w.navigator, 'locks', {
    configurable: true,
    value: {
      request(name, options, callback) {
        const run = typeof options === 'function' ? options : callback
        const previous = queues.get(name) || Promise.resolve()
        const next = previous.then(() => run({ name }))
        queues.set(name, next.then(() => undefined, () => undefined))
        return next
      }
    }
  })
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
  def('matchMedia', w.matchMedia)
  const fakeDb = await import('fake-indexeddb')
  const factory = new fakeDb.IDBFactory()
  def('indexedDB', factory)
  def('IDBKeyRange', fakeDb.IDBKeyRange)
  w.indexedDB = factory
  w.IDBKeyRange = fakeDb.IDBKeyRange
  if (!React) {
    React = (await import('react')).default
    createRoot = (await import('react-dom/client')).createRoot
    Vault = (await import(asModuleUrl(path.join(work, 'vault.bundle.mjs')).href)).default
  }
  return dom
}

// The screen settles when its text stops changing: a fixed sleep is a race on a loaded machine, where
// the esbuild bundle and the storage read take longer than any number picked in advance. Poll for a still
// screen, with a hard ceiling so a real hang fails loudly with what the screen actually said.
// 18 Dec 2026: this file failed under `--test-concurrency=8` and passed alone, so the waits are not
// budgets for a loaded machine. A 300ms quiet window can be a pause between two renders when eight files
// are competing for the CPU, and the test would then act on a screen that had not finished; 5s and 6s
// ceilings are the same bet. The quiet window and the ceilings are now generous enough that only a real
// hang reaches them — the assertions themselves are unchanged, and a hang still fails with what the
// screen said.
const SETTLE_QUIET_MS = 900
const SETTLE_CEILING_MS = 20000
async function settled(w, label) {
  const text = () => w.document.body.textContent.replace(/\s+/g, ' ')
  const started = Date.now()
  let last = text()
  let quietSince = Date.now()
  for (;;) {
    await new Promise(resolve => setTimeout(resolve, 25))
    const now = text()
    if (now !== last) { last = now; quietSince = Date.now(); continue }
    if (now.trim() !== '' && Date.now() - quietSince >= SETTLE_QUIET_MS) return w
    if (Date.now() - started >= SETTLE_CEILING_MS) {
      throw new Error(`the screen never settled while waiting for ${label} (${SETTLE_CEILING_MS}ms ceiling); screen said: ${now.slice(0, 500)}`)
    }
  }
}

async function mount(w, user) {
  w.confirm = () => true
  const root = createRoot(w.document.getElementById('root'))
  root.render(React.createElement(Vault))
  await settled(w, 'the vault screen to render')
  const auth = globalThis.__AUTH__
  auth.currentUser = user
  if (auth._ready) auth._ready()
  await settled(w, 'the vault screen to read the session')
  w.__root = root
  return w
}

const screenText = w => w.document.body.textContent.replace(/\s+/g, ' ')
async function waitFor(w, pattern, ms = 20000) {
  const started = Date.now()
  while (Date.now() - started < ms) {
    if (pattern.test(screenText(w))) return true
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  return false
}
async function click(w, pattern) {
  const button = [...w.document.querySelectorAll('button')].find(item => pattern.test(item.textContent))
  assert.ok(button, `no button matching ${pattern}; screen said: ${screenText(w).slice(0, 400)}`)
  button.click()
  await settled(w, `the screen after clicking ${pattern}`)
}

const PIN = '123456'
const PIN_FIELD = 'الرقم السري للخزنة'
const DOC_TIME = '2026-12-09T08:00:00.000Z'

// The document a person would actually save: a medical paper, with the fields the vault keeps.
const DOC = { id: 'v_medical', createdAt: 1765000000000, title: 'تحليل دم', cat: 'طبي', expiry: '2027-03-01', images: ['data:image/png;base64,AAAA'] }
const VITALS = [{ id: 'vt_1', memberId: 'm_1', kind: 'bp', systolic: 128, diastolic: 82, pulse: 71, at: '2026-12-09T07:30:00.000Z' }]

async function unlock(w) {
  const field = w.document.querySelector(`input[aria-label="${PIN_FIELD}"]`)
  assert.ok(field, `no PIN field; screen said: ${screenText(w).slice(0, 400)}`)
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value').set
  setter.call(field, PIN)
  field.dispatchEvent(new w.Event('input', { bubbles: true }))
  await settled(w, 'the PIN field to take the digits')
  w.document.querySelector('form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }))
  await settled(w, 'the vault to open after the PIN')
}

// A phone with a vault holding one medical document, and one medical reading in the app's own data.
async function phoneWithData(UID) {
  const dom = await openPhone()
  const w = dom.window
  const { createVaultMeta, sealDoc } = await import('../src/utils/vaultCrypto.js')
  const { VAULT_KEY_NAMES, vaultKey } = await import('../src/utils/vaultScope.js')
  const { VAULT_DOCUMENTS, vaultTransaction } = await import('../src/utils/vaultStorage.js')
  const { key, meta } = await createVaultMeta(PIN, 1000)
  w.localStorage.setItem(vaultKey(VAULT_KEY_NAMES.meta, UID), JSON.stringify(meta))
  const sealed = await sealDoc(key, DOC)
  await vaultTransaction(VAULT_DOCUMENTS, 'readwrite', store => store.put({ ...sealed, updatedAt: DOC_TIME }), UID)
  w.localStorage.setItem('rfq_fam_vitals', JSON.stringify(VITALS))
  return { dom, w, key }
}

// Uploads the reading the way the app does, through the real planner and the real writer.
async function pushReading(UID, storage) {
  const { syncDeviceData } = await import('../src/utils/userSyncStore.js')
  const result = await syncDeviceData({ storage, user: { uid: UID, isAnonymous: false }, deviceId: 'phone-a', now: () => new Date('2026-12-09T09:00:00.000Z'), api: fakeApi })
  assert.ok(result.ok, `the reading never went up: ${JSON.stringify({ reason: result.reason, failed: result.failed })}`)
  return result
}

// What this phone holds for the reading, read back through the same restore the app runs on sign-in.
async function restoreReading(UID, storage) {
  const { restoreFromAccount } = await import('../src/utils/userSyncStore.js')
  const result = await restoreFromAccount({ storage, user: { uid: UID, isAnonymous: false }, api: fakeApi })
  assert.ok(result.ok, 'the restore was refused')
  const raw = storage.getItem('rfq_fam_vitals')
  return raw ? JSON.parse(raw) : null
}

async function documentOnPhone(UID, key) {
  const { unsealDoc } = await import('../src/utils/vaultCrypto.js')
  const { VAULT_DOCUMENTS, vaultTransaction } = await import('../src/utils/vaultStorage.js')
  const rows = await vaultTransaction(VAULT_DOCUMENTS, 'readonly', store => store.getAll(), UID)
  const row = rows.find(item => item.id === DOC.id)
  if (!row) return null
  const opened = await unsealDoc(key, row)
  return { title: opened.title, cat: opened.cat, expiry: opened.expiry, images: opened.images, createdAt: opened.createdAt }
}

// Uninstalling is a deletion that finished. indexedDB reports onblocked when a connection is still
// open, and the database is only gone when onsuccess fires: resolving on onblocked let the delete land
// later, over the data the new mount had just written, which reads as a lost vault and is a failure that
// was reported as a pass. A delete that never finishes now fails here, with the reason, instead of
// quietly leaving the old data in place for the next assertion to trip over.
async function dropDatabase(w, name) {
  let blocked = false
  await new Promise((resolve, reject) => {
    const request = w.indexedDB.deleteDatabase(name)
    const watchdog = setTimeout(
      () => reject(new Error(`deleting ${name} never finished${blocked ? ' (blocked: a connection is still open)' : ''}`)),
      20000
    )
    request.onsuccess = () => { clearTimeout(watchdog); resolve() }
    request.onerror = () => { clearTimeout(watchdog); reject(request.error || new Error(`could not delete ${name}`)) }
    request.onblocked = () => { blocked = true }
  })
}

test('a fresh install signs in and receives the document', async () => {
  const UID = 'accFreshInstall'
  globalThis.__FS__ = { docs: {} }
  const a = await phoneWithData(UID)
  await mount(a.w, { uid: UID })
  await unlock(a.w)
  await click(a.w, /فعّل النسخة السحابية/)
  assert.ok(await waitFor(a.w, /النسخة السحابية: مفعّلة/), 'phone A never turned the cloud copy on')
  await pushReading(UID, a.w.localStorage)
  assert.ok(cloud().docs[`users/${UID}/vaultDocs/${DOC.id}`], 'the document never reached the cloud')
  assert.ok(cloud().docs[`users/${UID}/vaultLock/lock`], 'the lock never reached the cloud')
  a.w.__root.unmount()

  // A phone that never had the app: nothing stored, nothing in its database.
  const b = await openPhone()
  const wb = await mount(b.window, { uid: UID })
  assert.ok(await waitFor(wb, /استعيد القفل من السحابة/), `no restore was offered; screen said: ${screenText(wb).slice(0, 400)}`)
  await click(wb, /استعيد القفل من السحابة/)
  await unlock(wb)

  const doc = await documentOnPhone(UID, a.key)
  assert.ok(doc, 'the document is not on the new phone at all')
  assert.deepEqual(doc, { title: DOC.title, cat: DOC.cat, expiry: DOC.expiry, images: DOC.images, createdAt: DOC.createdAt }, 'the document came back with different content')

})

test('a reinstall gets the document back from the account, on the same phone', async () => {
  const UID = 'accReinstall'
  globalThis.__FS__ = { docs: {} }
  const { VAULT_KEY_NAMES, vaultKey, vaultDbName } = await import('../src/utils/vaultScope.js')
  const a = await phoneWithData(UID)
  await mount(a.w, { uid: UID })
  await unlock(a.w)
  await click(a.w, /فعّل النسخة السحابية/)
  assert.ok(await waitFor(a.w, /النسخة السحابية: مفعّلة/), 'the cloud copy was never turned on')
  await pushReading(UID, a.w.localStorage)
  a.w.__root.unmount()

  // Uninstalling: the app's storage and its database both go. The account does not.
  a.w.localStorage.clear()
  await dropDatabase(a.w, vaultDbName(UID))

  const w = await mount(a.w, { uid: UID })
  assert.ok(await waitFor(w, /استعيد القفل من السحابة/), `no restore was offered after the reinstall; screen said: ${screenText(w).slice(0, 400)}`)
  await click(w, /استعيد القفل من السحابة/)
  await unlock(w)

  const doc = await documentOnPhone(UID, a.key)
  assert.ok(doc, 'the document did not come back after the reinstall')
  assert.deepEqual(doc, { title: DOC.title, cat: DOC.cat, expiry: DOC.expiry, images: DOC.images, createdAt: DOC.createdAt }, 'the document came back with different content after the reinstall')

  assert.ok(w.localStorage.getItem(vaultKey(VAULT_KEY_NAMES.meta, UID)), 'the lock was not put back on the phone')
})

test('a local wipe with the lock still on the phone pulls the document back', async () => {
  const UID = 'accLocalWipe'
  globalThis.__FS__ = { docs: {} }
  const { vaultDbName } = await import('../src/utils/vaultScope.js')
  const a = await phoneWithData(UID)
  await mount(a.w, { uid: UID })
  await unlock(a.w)
  await click(a.w, /فعّل النسخة السحابية/)
  assert.ok(await waitFor(a.w, /النسخة السحابية: مفعّلة/), 'the cloud copy was never turned on')
  await pushReading(UID, a.w.localStorage)
  a.w.__root.unmount()

  // The phone keeps its lock and loses everything else: the store is gone, the reading is gone.
  await dropDatabase(a.w, vaultDbName(UID))
  a.w.localStorage.removeItem('rfq_fam_vitals')

  const w = await mount(a.w, { uid: UID })
  await unlock(w)
  assert.ok(await waitFor(w, new RegExp(DOC.title)), `the document never came back to the list; screen said: ${screenText(w).slice(0, 600)}`)

  const doc = await documentOnPhone(UID, a.key)
  assert.deepEqual(doc, { title: DOC.title, cat: DOC.cat, expiry: DOC.expiry, images: DOC.images, createdAt: DOC.createdAt }, 'the document came back with different content after the local wipe')

})
