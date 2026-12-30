import { pathToFileURL as asModuleUrl } from 'node:url'
// The cloud copy on the real screen: turning it on, and what comes down when the vault is opened.
//
// The module tests prove what the merge counts. This proves what a person sees: that a document which
// only exists in the cloud appears in their list, and that a document changed on another phone is
// reported on screen instead of being overwritten in silence. The bundle keeps the real Vault.jsx, the
// real vaultCloud module and the real storage and crypto; only firebase/firestore is replaced, so the
// path from a Firestore document to a row on the screen runs for real.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import * as esbuild from 'esbuild'
import { JSDOM } from 'jsdom'

const root = process.cwd()
const cache = path.join(root, 'node_modules', '.cache')
mkdirSync(cache, { recursive: true })
const work = mkdtempSync(path.join(cache, 'vault-merge-'))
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

// Only the database underneath vaultCloud is faked. Every vault module the screen uses stays real.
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
    name: 'vault-merge-stubs',
    setup(build) {
      build.onResolve({ filter: /(^|\/)firebase(\.js)?$/ }, () => ({ path: FIREBASE }))
      build.onResolve({ filter: /utils\/pro(\.js)?$/ }, () => ({ path: PRO }))
      build.onResolve({ filter: /utils\/reminders(\.js)?$/ }, () => ({ path: REMINDERS }))
      build.onResolve({ filter: /^firebase\/firestore$/ }, () => ({ path: FIRESTORE }))
    }
  }]
})

let React, createRoot, Vault

async function openWindow() {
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
  // A phone's WebView has navigator.locks; jsdom does not. Without it the screen falls back to a single
  // "busy" flag and refuses any second operation, which is a state no real Android build is in.
  const queues = new Map()
  const locks = {
    request(name, options, callback) {
      const run = typeof options === 'function' ? options : callback
      const previous = queues.get(name) || Promise.resolve()
      const next = previous.then(() => run({ name }))
      queues.set(name, next.then(() => undefined, () => undefined))
      return next
    }
  }
  Object.defineProperty(w.navigator, 'locks', { value: locks, configurable: true })
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
  def('matchMedia', w.matchMedia)
  const fakeDb = await import('fake-indexeddb')
  def('indexedDB', fakeDb.indexedDB)
  def('IDBKeyRange', fakeDb.IDBKeyRange)
  w.indexedDB = fakeDb.indexedDB
  w.IDBKeyRange = fakeDb.IDBKeyRange
  if (!React) {
    React = (await import('react')).default
    createRoot = (await import('react-dom/client')).createRoot
    Vault = (await import(asModuleUrl(path.join(work, 'vault.bundle.mjs')).href)).default
  }
  return dom
}

// The screen settles when its text stops changing. A fixed sleep is a race on a loaded machine: the
// esbuild bundle and the IndexedDB read take longer than any number picked in advance. Poll for a still
// screen, with a hard ceiling so a real hang fails loudly instead of timing out the whole file.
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

async function mountAndSettle(dom, user) {
  const w = dom.window
  w.confirm = () => true
  createRoot(w.document.getElementById('root')).render(React.createElement(Vault))
  await settled(w, 'the vault screen to render')
  const auth = globalThis.__AUTH__
  auth.currentUser = user
  if (auth._ready) auth._ready()
  await settled(w, 'the vault screen to read the session')
  return w
}

const screenText = w => w.document.body.textContent.replace(/\s+/g, ' ')
// The screen paints before the merge resolves, so a fixed sleep is a race. Poll for the text instead.
async function waitFor(w, pattern, ms = 5000) {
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
const OLDER = '2026-12-09T07:00:00.000Z'
const NEWER = '2026-12-09T09:00:00.000Z'

// A phone that already has a vault: a real lock, and one sealed document in the real store.
// The account is a parameter because fake-indexeddb is one database per process: two tests on the same
// account would share a vault, and the second one would be reading the first one's documents.
async function phoneWithVault(UID) {
  const dom = await openWindow()
  const { createVaultMeta, sealDoc } = await import('../src/utils/vaultCrypto.js')
  const { VAULT_KEY_NAMES, vaultKey } = await import('../src/utils/vaultScope.js')
  const { VAULT_DOCUMENTS, vaultTransaction } = await import('../src/utils/vaultStorage.js')
  const { key, meta } = await createVaultMeta(PIN, 1000)
  dom.window.localStorage.setItem(vaultKey(VAULT_KEY_NAMES.meta, UID), JSON.stringify(meta))
  const sealed = await sealDoc(key, { id: 'v_mine', createdAt: 1, title: 'مستندي', cat: 'هوية' })
  await vaultTransaction(VAULT_DOCUMENTS, 'readwrite', store => store.put({ ...sealed, updatedAt: LOCAL_TIME }), UID)
  return { dom, key }
}

async function unlock(w) {
  const field = w.document.querySelector(`input[aria-label="${PIN_FIELD}"]`)
  assert.ok(field, `no PIN field; screen said: ${screenText(w).slice(0, 400)}`)
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value').set
  setter.call(field, PIN)
  field.dispatchEvent(new w.Event('input', { bubbles: true }))
  await settled(w, 'the PIN field to take the digits')
  const form = w.document.querySelector('form')
  assert.ok(form, 'the PIN screen has no form to submit')
  form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }))
  await settled(w, 'the vault to open after the PIN')
}

// A document that exists only in the cloud, sealed with this vault's own key.
async function cloudOnlyRow(key) {
  const { sealDoc } = await import('../src/utils/vaultCrypto.js')
  const sealed = await sealDoc(key, { id: 'v_cloud', createdAt: 2, title: 'من السحابة', cat: 'هوية' })
  return { ...sealed, updatedAt: OLDER }
}

test('a document that only exists in the cloud appears in the list when the vault is opened', async () => {
  const UID = 'accMergeCloudOnly'
  const { dom, key } = await phoneWithVault(UID)
  const cloudRow = await cloudOnlyRow(key)
  globalThis.__FS__ = { docs: { [`users/${UID}/vaultDocs/v_cloud`]: cloudRow } }
  const { setCloudEnabled } = await import('../src/utils/vaultCloud.js')
  setCloudEnabled(UID, true)

  const w = await mountAndSettle(dom, { uid: UID })
  await unlock(w)

  assert.ok(await waitFor(w, /من السحابة/), `the cloud document never reached the list; screen said: ${screenText(w).slice(0, 600)}`)
})

test('a document changed on another phone is reported on screen, and this phone keeps its own copy', async () => {
  const UID = 'accMergeConflict'
  const { dom, key } = await phoneWithVault(UID)
  const { sealDoc } = await import('../src/utils/vaultCrypto.js')
  // Same id, different ciphertext, and a time older than this phone's own: a change this phone cannot
  // reconcile. The screen must count it, not replace anything.
  const other = await sealDoc(key, { id: 'v_mine', createdAt: 1, title: 'اتغيّر على التليفون التاني', cat: 'هوية' })
  globalThis.__FS__ = { docs: { [`users/${UID}/vaultDocs/v_mine`]: { ...other, updatedAt: OLDER } } }
  const { setCloudEnabled } = await import('../src/utils/vaultCloud.js')
  setCloudEnabled(UID, true)

  const w = await mountAndSettle(dom, { uid: UID })
  await unlock(w)

  assert.ok(await waitFor(w, /مستند اتغيّر على جهاز تاني/), `the conflict was never shown; screen said: ${screenText(w).slice(0, 600)}`)
  assert.ok(!/اتغيّر على التليفون التاني/.test(screenText(w)), 'the other phone\'s copy replaced this phone\'s document')

  const { VAULT_DOCUMENTS, vaultTransaction } = await import('../src/utils/vaultStorage.js')
  const rows = await vaultTransaction(VAULT_DOCUMENTS, 'readonly', store => store.getAll(), UID)
  const mine = rows.find(row => row.id === 'v_mine')
  assert.equal(mine.updatedAt, LOCAL_TIME, 'the local row was overwritten by the older cloud copy')
})

test('turning the cloud copy on reports what the server refused to take', async () => {
  const UID = 'accMergeEnable'
  const { dom, key } = await phoneWithVault(UID)
  const { sealDoc } = await import('../src/utils/vaultCrypto.js')
  // The cloud already holds a newer copy of this document, so the upload is refused as a conflict.
  const newer = await sealDoc(key, { id: 'v_mine', createdAt: 1, title: 'أحدث', cat: 'هوية' })
  globalThis.__FS__ = { docs: { [`users/${UID}/vaultDocs/v_mine`]: { ...newer, updatedAt: NEWER } } }
  const { setCloudEnabled } = await import('../src/utils/vaultCloud.js')
  setCloudEnabled(UID, false)

  const w = await mountAndSettle(dom, { uid: UID })
  await unlock(w)
  assert.match(screenText(w), /فعّل النسخة السحابية/, `the cloud control is missing; screen said: ${screenText(w).slice(0, 600)}`)

  await click(w, /فعّل النسخة السحابية/)

  assert.ok(await waitFor(w, /مستند اتغيّر على جهاز تاني/), `the refused upload was not reported; screen said: ${screenText(w).slice(0, 600)}`)
  assert.ok(globalThis.__FS__.docs[`users/${UID}/vaultDocs/v_mine`].enc.ct === newer.enc.ct, 'the newer cloud copy was overwritten by this phone')
})
