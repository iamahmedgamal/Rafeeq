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
  await import('fake-indexeddb/auto')
  if (!React) {
    React = (await import('react')).default
    createRoot = (await import('react-dom/client')).createRoot
    Vault = (await import(asModuleUrl(path.join(work, 'vault.bundle.mjs')).href)).default
  }
  return dom
}

// A PIN, a finished intro and one chosen document, written under one scope.
const seedVault = (store, scope) => {
  store.setItem(`rfq_vault_v2::${scope}`, JSON.stringify({ salt: 'c2FsdA==', iterations: 1000, verifier: { iv: 'aXY=', ct: 'Y3Q=' } }))
  store.setItem(`rfq_vault_intro::${scope}`, '1')
  store.setItem(`rfq_vault_active::${scope}`, JSON.stringify(['doc-1']))
}

// The screen settles when its text stops changing: a fixed sleep is a race on a loaded machine, where the
// esbuild bundle and the storage read take longer than any number picked in advance. Poll for a still
// screen, with a hard ceiling so a real hang fails loudly with what the screen actually said.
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

// Mount the screen with nobody signed in yet, then settle the session on `user` and let the screen react.
async function mountAndSettle(dom, user) {
  const w = dom.window
  const reads = []
  const original = w.Storage.prototype.getItem
  w.Storage.prototype.getItem = function (key) { reads.push(String(key)); return original.call(this, key) }

  createRoot(w.document.getElementById('root')).render(React.createElement(Vault))
  await settled(w, 'the vault screen to render')

  reads.length = 0
  const auth = globalThis.__AUTH__
  auth.currentUser = user
  if (auth._ready) auth._ready()
  await settled(w, 'the vault screen to read the session')

  return { reads, text: w.document.body.textContent.replace(/\s+/g, ' ') }
}

test('an account that already has a PIN and documents is asked for its PIN, not for setup', async () => {
  const dom = await openWindow()
  seedVault(dom.window.localStorage, 'accA')

  const { reads, text } = await mountAndSettle(dom, { uid: 'accA' })

  assert.ok(!/ابدأ إعداد الخزنة/.test(text), 'the screen offered setup to an account that already has a vault')
  assert.match(text, /الخزنة مقفولة/, 'the locked vault did not come up for the signed-in account')
  assert.ok(reads.includes('rfq_vault_active::accA'), 'the account active documents were never read after the session settled')
  assert.ok(reads.includes('rfq_vault_intro::accA'), 'the account intro flag was never read after the session settled')
})

test('a signed-out person with a guest vault is asked for its PIN, and the account vault is untouched', async () => {
  const dom = await openWindow()
  const store = dom.window.localStorage
  seedVault(store, 'local')
  seedVault(store, 'accA')
  const before = store.getItem('rfq_vault_active::accA')

  const { text } = await mountAndSettle(dom, null)

  assert.ok(!/ابدأ إعداد الخزنة/.test(text), 'the screen offered setup to a guest who already has a vault')
  assert.match(text, /الخزنة مقفولة/, 'the guest vault did not come up')
  assert.equal(store.getItem('rfq_vault_active::accA'), before, 'the signed-out session changed another account vault')
})
