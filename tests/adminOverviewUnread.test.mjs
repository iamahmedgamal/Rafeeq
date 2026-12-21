import { fileURLToPath as nativeFilePath } from 'node:url'
// The home screen, rendered in the state nobody opens it in on purpose: nothing read yet.
//
// `AdminOverview` called `status()` before the `const` that declares it, so every render that took the
// not-yet-loaded branch threw «Cannot access 'status' before initialization» and the dashboard showed its
// error screen instead of the home screen. That branch is exactly a cold open and a failed read, which is
// the state the quota-exhausted night put everyone in.
//
// This renders the real component twice with the Firebase SDK stubbed: once with no data at all, once with
// a read that failed. Both must draw the screen and say the read has not happened; neither may throw.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build, stop } from 'esbuild'

const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

const STUB_FIRESTORE = `
const ref = () => ({ id: 'stub', path: 'stub', type: 'document' })
const noop = () => ref()
export const collection = noop, doc = noop, collectionGroup = noop
export const query = noop, where = noop, orderBy = noop, limit = noop, startAfter = noop, limitToLast = noop
export const getDoc = async () => ({ exists: () => false, data: () => ({}), id: 'stub' })
export const getDocs = async () => ({ docs: [], empty: true, size: 0, forEach() {} })
export const getDocFromServer = getDoc, getDocsFromServer = getDocs
export const getCountFromServer = async () => ({ data: () => ({ count: 0 }) })
export const addDoc = async () => ref(), setDoc = async () => {}, updateDoc = async () => {}, deleteDoc = async () => {}
export const onSnapshot = () => () => {}
export const serverTimestamp = () => 0, increment = n => n, arrayUnion = (...a) => a, arrayRemove = (...a) => a
export const writeBatch = () => ({ set() {}, update() {}, delete() {}, commit: async () => {} })
export const runTransaction = async (_db, fn) => fn({ get: getDoc, set() {}, update() {}, delete() {} })
export const initializeFirestore = () => ({}), getFirestore = () => ({})
export const memoryLocalCache = () => ({}), persistentLocalCache = () => ({}), persistentMultipleTabManager = () => ({})
export const connectFirestoreEmulator = () => {}, documentId = () => '__name__', deleteField = () => null
export const Timestamp = { now: () => ({ toMillis: () => 0, seconds: 0, nanoseconds: 0 }), fromMillis: m => ({ toMillis: () => m }) }
export const FieldValue = { serverTimestamp, increment, arrayUnion, arrayRemove, delete: deleteField }
export default {}
`

const STUB_FIREBASE = `
export const auth = { currentUser: null, authStateReady: () => Promise.resolve(), onAuthStateChanged() { return () => {} }, signOut: async () => {} }
export const db = {}
export const app = {}
export const functions = {}
export const storage = {}
export const ensureAuth = async () => null
export const log = async () => {}
export const registerNativePushToken = async () => {}
export const enablePush = async () => {}
export const onForegroundPush = async () => {}
export const syncUser = async () => {}
export const disablePushToken = async () => {}
export const releaseNativePushToken = async () => {}
export const getFirebase = () => ({})
export default { auth, db }
`

const STUB_HTTP = `
export const getFunctions = () => ({})
export const httpsCallable = () => async () => ({ data: {} })
export const connectFunctionsEmulator = () => {}
// 21 Dec 2026: src/admin/api.js ends the session with signOut when a token is gone (755eef36), and this stub answers
// for firebase/auth as well as functions - a stub that cannot export what the module imports is a broken test, not a
// broken screen.
export const signOut = async () => {}
export default {}
`

const STUBS = { firestore: STUB_FIRESTORE, firebase: STUB_FIREBASE, http: STUB_HTTP }

async function loadOverview() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'overview-unread-'))
  const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import O from './src/admin/AdminOverview.jsx';
export const html = props => render(React.createElement(O, props));`
  const out = path.join(dir, 'overview.cjs')
  await build({
    stdin: { contents: entry, resolveDir: root, loader: 'jsx' },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    loader: { '.jsx': 'jsx', '.js': 'jsx' },
    define: { 'import.meta.env': '{}' },
    outfile: out,
    logLevel: 'silent',
    plugins: [{
      name: 'overview-unread-stubs',
      setup(b) {
        b.onResolve({ filter: /(^|\/)firebase(\.js)?$/ }, () => ({ path: 'stub:firebase', namespace: 'stub' }))
        b.onResolve({ filter: /^firebase\/firestore$/ }, () => ({ path: 'stub:firestore', namespace: 'stub' }))
        b.onResolve({ filter: /^firebase\/(functions|app)$/ }, () => ({ path: 'stub:http', namespace: 'stub' }))
        b.onResolve({ filter: /^firebase\/auth$/ }, () => ({ path: 'stub:http', namespace: 'stub' }))
        b.onLoad({ filter: /^stub:/, namespace: 'stub' }, args => ({
          contents: STUBS[args.path.slice('stub:'.length)],
          loader: 'js',
          resolveDir: root
        }))
      }
    }]
  })
  return require(out).html
}

const TABS = ['overview', 'users', 'promos', 'tickets', 'community', 'radar', 'products', 'transit', 'growth', 'content', 'apps', 'audience', 'settings']
const base = {
  allowedTabs: TABS,
  canReadAuthStats: false,
  proUsersCount: 0,
  proUsersLoaded: false,
  totalEgp: 0,
  totalUsd: 0,
  aiStats: null,
  setTab: () => {},
  onRefresh: () => {}
}

test('the home screen draws with nothing loaded, and says so instead of throwing', async () => {
  const render = await loadOverview()
  await stop()
  let html
  assert.doesNotThrow(() => { html = render({ ...base, d: {} }) }, 'a cold open must not throw')
  assert.ok(html.length > 500, 'the screen drew something')
  assert.match(html, /لسه/, 'an unread card says «لسه», not a zero and not an error')
  assert.doesNotMatch(html, /Cannot access/, 'the temporal-dead-zone message never reaches the screen')
})

test('a read that failed draws the screen and names the failure, it does not become the error screen', async () => {
  const render = await loadOverview()
  await stop()
  let html
  assert.doesNotThrow(() => { html = render({ ...base, d: { sources: { users: 'error', queues: 'error' } } }) }, 'a failed read must not throw')
  assert.ok(html.length > 500)
  assert.doesNotMatch(html, /Cannot access/)
  assert.match(html, /فشل|مش متاح|لسه/, 'a failed read is described in words on the card')
})
