import { pathToFileURL as asModuleUrl } from 'node:url'
// Two phones, one account: what device A puts in the cloud, device B gets when it opens its vault.
//
// This is the closest thing to the real thing without a device. Each window is a separate phone: its own
// jsdom, its own localStorage, and its own IndexedDB factory, so neither can see the other's vault. The
// only thing they share is the fake Firestore, which is what they would share in reality.
//
// The screen, the vault modules, the crypto and the storage are all real. Only firebase/firestore is
// replaced, so a document travels from one phone's store, through the cloud document, into the other
// phone's store and onto its list.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import * as esbuild from 'esbuild'
import { JSDOM } from 'jsdom'

const root = process.cwd()
const cache = path.join(root, 'node_modules', '.cache')
mkdirSync(cache, { recursive: true })
const work = mkdtempSync(path.join(cache, 'vault-two-device-'))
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

// One fake Firestore for both phones: this is the cloud they share.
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
  if (globalThis.__FS_DELAY__) await new Promise(resolve => setTimeout(resolve, globalThis.__FS_DELAY__))
  const prefix = ref.path + '/'
  const rows = Object.entries(state().docs)
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, value]) => ({ id: key.slice(prefix.length), data: () => value }))
  return { docs: rows, forEach: fn => rows.forEach(fn) }
}
export async function setDoc(ref, value) { state().docs[ref.path] = value }
export async function deleteDoc(ref) { delete state().docs[ref.path] }
export async function runTransaction(db, fn) {
  return fn({
    get: async ref => {
      const value = state().docs[ref.path]
      return { exists: () => value !== undefined, data: () => value }
    },
    set: (ref, value, options) => {
      state().docs[ref.path] = options && options.merge ? { ...(state().docs[ref.path] || {}), ...value } : value
    }
  })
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
    name: 'vault-two-device-stubs',
    setup(build) {
      build.onResolve({ filter: /(^|\/)firebase(\.js)?$/ }, () => ({ path: FIREBASE }))
      build.onResolve({ filter: /utils\/pro(\.js)?$/ }, () => ({ path: PRO }))
      build.onResolve({ filter: /utils\/reminders(\.js)?$/ }, () => ({ path: REMINDERS }))
      build.onResolve({ filter: /^firebase\/firestore$/ }, () => ({ path: FIRESTORE }))
    }
  }]
})

let React, createRoot, Vault

// A phone. `ownDatabase` gives it a private IndexedDB factory, so two phones never share a vault.
// `locks: false` is a WebView without Web Locks, which is the state the fallback path exists for.
async function openPhone({ ownDatabase = false, locks = true } = {}) {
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
  if (locks) {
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
  }
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
  def('matchMedia', w.matchMedia)
  const fakeDb = await import('fake-indexeddb')
  const factory = ownDatabase ? new fakeDb.IDBFactory() : fakeDb.indexedDB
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
// screen, with a hard ceiling so a real hang fails loudly with what the screen actually said. The waits
// that deliberately time a race (the __FS_DELAY__ windows below) are left alone: those are the test's
// subject, not a guess about how long a render takes.
const SETTLE_QUIET_MS = 300
const SETTLE_CEILING_MS = 5000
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
async function waitFor(w, pattern, ms = 6000) {
  const started = Date.now()
  while (Date.now() - started < ms) {
    if (pattern.test(screenText(w))) return true
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  return false
}
const findButton = (w, pattern) => [...w.document.querySelectorAll('button')].find(button => pattern.test(button.textContent))
async function click(w, pattern) {
  const button = findButton(w, pattern)
  assert.ok(button, `no button matching ${pattern}; screen said: ${screenText(w).slice(0, 400)}`)
  button.click()
  await settled(w, `the screen after clicking ${pattern}`)
}

const PIN = '123456'
const PIN_FIELD = 'الرقم السري للخزنة'
const LOCAL_TIME = '2026-12-09T08:00:00.000Z'

async function unlock(w, pin = PIN, during = null) {
  const field = w.document.querySelector(`input[aria-label="${PIN_FIELD}"]`)
  assert.ok(field, `no PIN field; screen said: ${screenText(w).slice(0, 400)}`)
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value').set
  setter.call(field, pin)
  field.dispatchEvent(new w.Event('input', { bubbles: true }))
  await settled(w, 'the PIN field to take the digits')
  const form = w.document.querySelector('form')
  assert.ok(form, 'the PIN screen has no form to submit')
  form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }))
  if (during) during()
  await settled(w, 'the vault to open after the PIN')
}

// A phone that already has a vault of its own: a real lock and one sealed document in a private store.
async function phoneWithVault(uid, { ownDatabase = true, title = 'مستندي' } = {}) {
  const dom = await openPhone({ ownDatabase })
  const { createVaultMeta, sealDoc } = await import('../src/utils/vaultCrypto.js')
  const { VAULT_KEY_NAMES, vaultKey } = await import('../src/utils/vaultScope.js')
  const { VAULT_DOCUMENTS, vaultTransaction } = await import('../src/utils/vaultStorage.js')
  const { key, meta } = await createVaultMeta(PIN, 1000)
  dom.window.localStorage.setItem(vaultKey(VAULT_KEY_NAMES.meta, uid), JSON.stringify(meta))
  const sealed = await sealDoc(key, { id: 'v_doc', createdAt: 1, title, cat: 'هوية' })
  await vaultTransaction(VAULT_DOCUMENTS, 'readwrite', store => store.put({ ...sealed, updatedAt: LOCAL_TIME }), uid)
  return { dom, key }
}

test('a document saved on one phone is on the second phone after it restores the lock', async () => {
  const UID = 'accTwoDevice'
  globalThis.__FS__ = { docs: {} }
  const TITLE = 'شهادة من التليفون الأول'

  // Phone A: has a vault with one document, turns the cloud copy on, which uploads it.
  const a = await phoneWithVault(UID, { title: TITLE })
  const wa = await mount(a.dom.window, { uid: UID })
  await unlock(wa)
  await click(wa, /فعّل النسخة السحابية/)
  await waitFor(wa, /النسخة السحابية: مفعّلة/)

  const uploaded = globalThis.__FS__.docs[`users/${UID}/vaultDocs/v_doc`]
  assert.ok(uploaded, `phone A never uploaded its document; cloud holds: ${Object.keys(globalThis.__FS__.docs)}`)
  assert.ok(uploaded.enc && uploaded.enc.ct, 'what went up was not the sealed document')
  assert.ok(globalThis.__FS__.docs[`users/${UID}/vaultLock/lock`], 'phone A never uploaded the lock')
  assert.ok(!JSON.stringify(uploaded).includes(TITLE), 'the document title left the phone in the clear')
  wa.__root.unmount()

  // Phone B: same account, nothing on it, a different store. The cloud is the only way back.
  const b = await openPhone({ ownDatabase: true })
  const wb = await mount(b.window, { uid: UID })
  assert.ok(await waitFor(wb, /استعيد القفل من السحابة/), `phone B never offered the restore; screen said: ${screenText(wb).slice(0, 400)}`)
  await click(wb, /استعيد القفل من السحابة/)
  await unlock(wb)

  assert.ok(await waitFor(wb, new RegExp(TITLE)), `the document never reached the second phone; screen said: ${screenText(wb).slice(0, 600)}`)
})

test('when the list cannot be reloaded, the screen offers a refresh instead of going quiet', async () => {
  const UID = 'accTwoDeviceStale'
  const { dom, key } = await phoneWithVault(UID, { title: 'مستندي' })
  const { sealDoc } = await import('../src/utils/vaultCrypto.js')
  const { VAULT_KEY_NAMES, vaultKey } = await import('../src/utils/vaultScope.js')
  const cloudRow = await sealDoc(key, { id: 'v_cloud', createdAt: 2, title: 'من السحابة', cat: 'هوية' })
  globalThis.__FS__ = { docs: { [`users/${UID}/vaultDocs/v_cloud`]: { ...cloudRow, updatedAt: '2026-12-09T07:00:00.000Z' } } }
  const { setCloudEnabled } = await import('../src/utils/vaultCloud.js')
  setCloudEnabled(UID, true)

  const w = await mount(dom.window, { uid: UID })
  const metaKey = vaultKey(VAULT_KEY_NAMES.meta, UID)
  const realMeta = w.localStorage.getItem(metaKey)

  // The cloud is slow to answer, which leaves a window between the unlock and the merge it triggers. In
  // that window the vault's own identity changes, so the reload that follows the merge is refused: the
  // document is added to the store and the list cannot be reloaded to show it. This is the state the
  // refresh notice exists for.
  globalThis.__FS_DELAY__ = 500
  const field = w.document.querySelector(`input[aria-label="${PIN_FIELD}"]`)
  assert.ok(field, `no PIN field; screen said: ${screenText(w).slice(0, 400)}`)
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value').set
  setter.call(field, PIN)
  field.dispatchEvent(new w.Event('input', { bubbles: true }))
  await settled(w, 'the PIN field to take the digits')
  w.document.querySelector('form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }))
  await new Promise(resolve => setTimeout(resolve, 250))
  w.localStorage.setItem(metaKey, JSON.stringify({ v: 2, salt: 'c2FsdA==', iterations: 1000, verifier: { iv: 'aXY=', ct: 'Y3Q=' } }))
  globalThis.__FS_DELAY__ = 0

  assert.ok(await waitFor(w, /حدّث القايمة/, 8000), `no refresh was offered; screen said: ${screenText(w).slice(0, 700)}`)

  w.localStorage.setItem(metaKey, realMeta)
  await click(w, /حدّث القايمة/)

  assert.ok(await waitFor(w, /من السحابة/), `the refresh did not bring the merged document; screen said: ${screenText(w).slice(0, 700)}`)
})

test('a reload refused once is retried, and the list ends up right without offering a refresh', async () => {
  const UID = 'accTwoDeviceRetry'
  const { dom, key } = await phoneWithVault(UID, { title: 'مستندي' })
  const { sealDoc } = await import('../src/utils/vaultCrypto.js')
  const { VAULT_KEY_NAMES, vaultKey } = await import('../src/utils/vaultScope.js')
  const cloudRow = await sealDoc(key, { id: 'v_cloud', createdAt: 2, title: 'من السحابة', cat: 'هوية' })
  globalThis.__FS__ = { docs: { [`users/${UID}/vaultDocs/v_cloud`]: { ...cloudRow, updatedAt: '2026-12-09T07:00:00.000Z' } } }
  const { setCloudEnabled } = await import('../src/utils/vaultCloud.js')
  setCloudEnabled(UID, true)

  const w = await mount(dom.window, { uid: UID })
  const metaKey = vaultKey(VAULT_KEY_NAMES.meta, UID)
  const realMeta = w.localStorage.getItem(metaKey)

  // The cloud is slow, so the reload that follows the merge lands in a window this test controls: the
  // vault's identity is different when it makes its first attempt (refused) and back to normal well
  // before the retry, so exactly one attempt fails and the second one lands.
  globalThis.__FS_DELAY__ = 500
  const field = w.document.querySelector(`input[aria-label="${PIN_FIELD}"]`)
  assert.ok(field, `no PIN field; screen said: ${screenText(w).slice(0, 400)}`)
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value').set
  setter.call(field, PIN)
  field.dispatchEvent(new w.Event('input', { bubbles: true }))
  await settled(w, 'the PIN field to take the digits')
  w.document.querySelector('form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }))
  await new Promise(resolve => setTimeout(resolve, 250))
  w.localStorage.setItem(metaKey, JSON.stringify({ v: 2, salt: 'c2FsdA==', iterations: 1000, verifier: { iv: 'aXY=', ct: 'Y3Q=' } }))
  // The first reload attempt lands with the merge, around the delay above; the retry is 250ms later.
  // The identity goes back to normal between the two, so the first attempt is refused and the second lands.
  await new Promise(resolve => setTimeout(resolve, 450))
  w.localStorage.setItem(metaKey, realMeta)
  globalThis.__FS_DELAY__ = 0

  assert.ok(await waitFor(w, /من السحابة/), `the retry never brought the document; screen said: ${screenText(w).slice(0, 700)}`)
  assert.ok(!/حدّث القايمة/.test(screenText(w)), 'a refresh was offered even though the retry had already worked')
})
