import { pathToFileURL as asModuleUrl } from 'node:url'
// What the vault screen opens, and what it says.
//
// This renders the real component: it bundles src/components/Vault.jsx with esbuild, gives it a jsdom
// window and a fake IndexedDB, and reads the text a person would see once the session has settled.
//
// It replaces `vaultScopeOrder`, which checked the same thing by running regexes over the source text.
// That test stayed green while the screen told a user who already had a PIN and documents
// «ابدأ إعداد الخزنة», because the source it matched on was right and the screen was not.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import * as esbuild from 'esbuild'
import { JSDOM } from 'jsdom'

const root = process.cwd()
// The bundle has to sit inside the project so `lucide-react` resolves from node_modules.
const cache = path.join(root, 'node_modules', '.cache')
mkdirSync(cache, { recursive: true })
const work = mkdtempSync(path.join(cache, 'vault-screen-'))
const stubFile = (name, body) => {
  const file = path.join(work, name)
  writeFileSync(file, body)
  return file
}

// The three modules that reach for Firebase or the phone are replaced, so the screen can run in node.
// `auth` lives on globalThis so this file and the bundle share one instance.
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
// firebase/firestore is replaced so the screen can be driven without a network. The real
// vaultCloud module stays in the bundle: what is faked is only the database underneath it, so
// pullCloudLock, planCloudLock and the refusal paths run for real.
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
    .map(([, value]) => ({ data: () => value }))
  return { docs: rows, forEach: fn => rows.forEach(fn) }
}
export async function setDoc(ref, value) { state().docs[ref.path] = value }
export async function deleteDoc(ref) { delete state().docs[ref.path] }
export async function runTransaction(db, fn) {
  return fn({ set: (ref, value) => { state().docs[ref.path] = value } })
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
    name: 'vault-screen-stubs',
    setup(build) {
      build.onResolve({ filter: /(^|\/)firebase(\.js)?$/ }, () => ({ path: FIREBASE }))
      build.onResolve({ filter: /utils\/pro(\.js)?$/ }, () => ({ path: PRO }))
      build.onResolve({ filter: /utils\/reminders(\.js)?$/ }, () => ({ path: REMINDERS }))
      build.onResolve({ filter: /^firebase\/firestore$/ }, () => ({ path: FIRESTORE }))
    }
  }]
})

let React, createRoot, Vault

// A fresh window per test: the component reads globals at call time, so they can be replaced.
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
// esbuild bundle and the IndexedDB read take longer than any number picked in advance, so the test read
// half-painted text and failed at random. Poll for a still screen instead, with a hard ceiling so a real
// hang fails loudly with what the screen actually said.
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

// A phone with nothing on it: the account is signed in, nothing is stored, and the cloud copy is the
// only thing that can bring the vault back.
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
const findButton = (w, pattern) => [...w.document.querySelectorAll('button')].find(button => pattern.test(button.textContent))
async function click(w, pattern) {
  const button = findButton(w, pattern)
  assert.ok(button, `no button matching ${pattern}; screen said: ${screenText(w).slice(0, 400)}`)
  button.click()
  await settled(w, `the screen after clicking ${pattern}`)
}

const GOOD_META = { salt: 'c2FsdA==', iterations: 1000, verifier: { iv: 'aXY=', ct: 'Y3Q=' } }
const lockPath = uid => `users/${uid}/vaultLock/lock`
// What the account's lock document holds, as the cloud would return it. `null` means no document.
function seedCloudLock(uid, meta) {
  globalThis.__FS__ = { docs: {} }
  if (meta !== null) globalThis.__FS__.docs[lockPath(uid)] = meta
}

test('a signed-in phone with no vault offers to restore the lock from the cloud', async () => {
  const dom = await openWindow()
  const w = await mountAndSettle(dom, { uid: 'accB' })

  assert.match(screenText(w), /استعيد القفل من السحابة/, `the new phone never offered the cloud restore; screen said: ${screenText(w).slice(0, 500)}`)
})

test('a signed-out phone is not offered a cloud restore', async () => {
  const dom = await openWindow()
  const w = await mountAndSettle(dom, null)

  assert.ok(!/استعيد القفل من السحابة/.test(screenText(w)), 'a signed-out session was offered a restore from an account it does not have')
})

// A damaged copy must change nothing on the phone: the person stays on setup, and no lock is written.
test('a damaged cloud lock is refused, says so, and leaves the phone on setup', async () => {
  const dom = await openWindow()
  seedCloudLock('accC', { salt: '', iterations: 1000, verifier: { iv: 'aXY=', ct: 'Y3Q=' } })
  const w = await mountAndSettle(dom, { uid: 'accC' })

  await click(w, /استعيد القفل من السحابة/)

  assert.match(screenText(w), /تالف/, `the damaged copy was not named; screen said: ${screenText(w).slice(0, 500)}`)
  assert.match(screenText(w), /ابدأ إعداد الخزنة/, 'the setup screen went away after a damaged copy')
  assert.equal(w.localStorage.getItem('rfq_vault_v2::accC'), null, 'a damaged copy was written to the phone as a lock')
})

// A good copy installs the lock and asks for the PIN; nothing is opened without it.
test('a restored lock brings up the PIN screen instead of setup', async () => {
  const dom = await openWindow()
  seedCloudLock('accD', GOOD_META)
  const w = await mountAndSettle(dom, { uid: 'accD' })

  await click(w, /استعيد القفل من السحابة/)

  assert.match(screenText(w), /الخزنة مقفولة/, `the restored lock did not come up; screen said: ${screenText(w).slice(0, 500)}`)
  assert.ok(w.localStorage.getItem('rfq_vault_v2::accD'), 'the restored lock was not stored on the phone')
})

// An imported lock on a phone that had none can be undone, so a wrong copy never traps anyone.
test('an imported lock can be removed, and the phone goes back to setup', async () => {
  const dom = await openWindow()
  seedCloudLock('accE', GOOD_META)
  const w = await mountAndSettle(dom, { uid: 'accE' })
  await click(w, /استعيد القفل من السحابة/)

  await click(w, /امسح القفل المستورد/)

  assert.match(screenText(w), /ابدأ إعداد الخزنة/, `the phone did not go back to setup; screen said: ${screenText(w).slice(0, 500)}`)
  assert.equal(w.localStorage.getItem('rfq_vault_v2::accE'), null, 'the imported lock was left on the phone')
})
