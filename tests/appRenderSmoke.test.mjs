import { pathToFileURL as asModuleUrl } from 'node:url'
// The app screen itself, rendered.
//
// `App.jsx` was the one file nothing imported: every test that mentioned it read it as text, so a
// `const` used before its declaration went out on a head and would have thrown on the first paint of
// every screen. This renders `SuperApp` for real (esbuild bundle, jsdom, stubs for Firebase) and
// fails if the render raises a ReferenceError, which is what a declaration-order mistake looks like.
//
// It asserts only that. Any other error is printed as a diagnostic instead of failing the test, so a
// jsdom or environment quirk never teaches people to ignore this file.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import * as esbuild from 'esbuild'
import { JSDOM } from 'jsdom'

const root = process.cwd()
const cache = path.join(root, 'node_modules', '.cache', 'app-render')
mkdirSync(cache, { recursive: true })
const bundlePath = path.join(cache, 'app.bundle.mjs')

const STUB_FIREBASE = `
const auth = globalThis.__AUTH__ || (globalThis.__AUTH__ = { currentUser: null, authStateReady: () => Promise.resolve(), onAuthStateChanged() { return () => {} }, signOut: async () => {} })
export { auth }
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

const STUB_FIRESTORE = `
const ref = () => ({ id: 'stub', path: 'stub', type: 'document' })
const noop = () => ref()
export const collection = noop, doc = noop, collectionGroup = noop
export const query = noop, where = noop, orderBy = noop, limit = noop, startAfter = noop, limitToLast = noop
export const getDoc = async () => ({ exists: () => false, data: () => ({}), id: 'stub' })
export const getDocs = async () => ({ docs: [], empty: true, size: 0, forEach() {} })
export const getDocFromServer = getDoc, getDocsFromServer = getDocs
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

const STUB_AUTH = `
export const getAuth = () => ({}), initializeAuth = () => ({})
export const onAuthStateChanged = (_a, cb) => { try { cb(null) } catch {} return () => {} }
export const signInWithPopup = async () => ({}), signOut = async () => {}
export class GoogleAuthProvider { static credential() { return {} } }
export const getRedirectResult = async () => null
export const signInWithRedirect = async () => {}, signInWithCredential = async () => ({})
export const signInAnonymously = async () => ({}), updateProfile = async () => ({})
export const sendPasswordResetEmail = async () => {}, sendEmailVerification = async () => ({})
export const setPersistence = async () => {}, browserLocalPersistence = {}, browserSessionPersistence = {}
export const indexedDBLocalPersistence = {}, inMemoryPersistence = {}
export const linkWithCredential = async () => ({}), linkWithPopup = async () => ({})
export const unlink = async () => ({}), reauthenticateWithCredential = async () => ({})
export const updatePassword = async () => {}, updateEmail = async () => {}, deleteUser = async () => ({})
export const fetchSignInMethodsForEmail = async () => [], isSignInWithEmailLink = () => false
export const signInWithEmailLink = async () => ({}), sendSignInLinkToEmail = async () => ({})
export const applyActionCode = async () => {}, verifyPasswordResetCode = async () => ''
export const confirmPasswordReset = async () => {}, getIdToken = async () => ''
export const signInWithPhoneNumber = async () => ({ confirm: async () => ({}) })
export const connectAuthEmulator = () => {}, useDeviceLanguage = () => {}
export class RecaptchaVerifier { constructor() {} clear() {} render() { return 0 } verify() { return Promise.resolve('') } }
export class PhoneAuthProvider { static credential() { return {} } }
export class EmailAuthProvider { static credential() { return {} } }
export class OAuthProvider { constructor() {} }
export class FacebookAuthProvider { static credential() { return {} } }
export class GithubAuthProvider { static credential() { return {} } }
export class TwitterAuthProvider { static credential() { return {} } }
export default {}
`

const stubs = { firebase: STUB_FIREBASE, firestore: STUB_FIRESTORE, auth: STUB_AUTH }

await esbuild.build({
  entryPoints: [path.join(root, 'src/App.jsx')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: bundlePath,
  external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'lucide-react'],
  loader: { '.jsx': 'jsx', '.js': 'jsx' },
  jsx: 'automatic',
  logLevel: 'silent',
  // The bundle is ESM and some dependencies still call require().
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  plugins: [{
    name: 'app-render-stubs',
    setup(build) {
      build.onResolve({ filter: /(^|\/)firebase(\.js)?$/ }, () => ({ path: 'app-stub:firebase', namespace: 'app-stub' }))
      build.onResolve({ filter: /^firebase\/firestore$/ }, () => ({ path: 'app-stub:firestore', namespace: 'app-stub' }))
      build.onResolve({ filter: /^firebase\/auth$/ }, () => ({ path: 'app-stub:auth', namespace: 'app-stub' }))
      build.onLoad({ filter: /^app-stub:/, namespace: 'app-stub' }, args => ({
        contents: stubs[args.path.slice('app-stub:'.length)],
        loader: 'js',
        resolveDir: root
      }))
    }
  }]
})

// The esbuild service keeps a child process alive and would hang the test run.
await esbuild.stop()

function openWindow() {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'https://rafeeq.test/' })
  const w = dom.window
  const def = (key, value) => Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })
  def('window', w)
  def('self', w)
  def('document', w.document)
  def('navigator', w.navigator)
  def('localStorage', w.localStorage)
  def('sessionStorage', w.sessionStorage)
  for (const key of ['HTMLElement', 'Element', 'Node', 'Event', 'CustomEvent', 'Blob', 'File', 'DOMParser', 'HTMLInputElement', 'HTMLCanvasElement', 'SVGElement', 'KeyboardEvent', 'MouseEvent', 'MutationObserver', 'ResizeObserver', 'IntersectionObserver', 'getSelection', 'location', 'history', 'screen']) {
    if (w[key]) { try { def(key, w[key]) } catch {} }
  }
  for (const fn of ['addEventListener', 'removeEventListener', 'dispatchEvent', 'scrollTo', 'scrollBy', 'open', 'close', 'alert', 'confirm', 'postMessage']) {
    if (typeof w[fn] === 'function') { try { def(fn, w[fn].bind(w)) } catch {} }
  }
  def('getComputedStyle', w.getComputedStyle.bind(w))
  def('requestAnimationFrame', cb => setTimeout(() => cb(Date.now()), 0))
  def('cancelAnimationFrame', id => clearTimeout(id))
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
  def('matchMedia', w.matchMedia)
  def('fetch', async () => ({ ok: false, status: 0, json: async () => ({}), text: async () => '' }))
  return dom
}

test('the app screen renders without a ReferenceError', async () => {
  // The screen starts countdowns and sync loops. Nothing here needs them after the assertion, and a
  // live interval would keep the test process from ever exiting.
  const liveTimers = new Set()
  const realSetTimeout = globalThis.setTimeout
  const realSetInterval = globalThis.setInterval
  globalThis.setTimeout = (...args) => { const id = realSetTimeout(...args); liveTimers.add(id); return id }
  globalThis.setInterval = (...args) => { const id = realSetInterval(...args); liveTimers.add(id); return id }
  const dom = openWindow()
  const w = dom.window

  const errors = []
  const onUncaught = error => errors.push(error)
  process.on('uncaughtException', onUncaught)
  process.on('unhandledRejection', onUncaught)

  try {
    const React = (await import('react')).default
    const { createRoot } = await import('react-dom/client')
    const SuperApp = (await import(asModuleUrl(bundlePath).href)).default

    class Boundary extends React.Component {
      constructor(props) { super(props); this.state = { failed: false } }
      static getDerivedStateFromError() { return { failed: true } }
      componentDidCatch(error) { errors.push(error) }
      render() { return this.state.failed ? null : this.props.children }
    }

    createRoot(w.document.getElementById('root')).render(React.createElement(Boundary, null, React.createElement(SuperApp, { theme: 'light', setTheme() {} })))
    // The app settles when its text stops changing. A fixed 1.5s sleep is a guess: on a loaded machine the
    // bundle and the first paint take longer, and the smoke check then reads an empty body. Poll instead,
    // with a 5s ceiling so a real hang fails with what the screen actually said.
    const settleText = () => w.document.body.textContent.replace(/\s+/g, ' ')
    const settleStarted = Date.now()
    let settleLast = settleText()
    let settleQuiet = Date.now()
    for (;;) {
      await new Promise(resolve => setTimeout(resolve, 25))
      const now = settleText()
      if (now !== settleLast) { settleLast = now; settleQuiet = Date.now(); continue }
      if (now.trim() !== '' && Date.now() - settleQuiet >= 500) break
      if (Date.now() - settleStarted >= 5000) throw new Error(`the app screen never settled (5000ms ceiling); it said: ${now.slice(0, 500)}`)
    }
  } finally {
    process.off('uncaughtException', onUncaught)
    process.off('unhandledRejection', onUncaught)
  }

  const referenceErrors = errors.filter(error => error instanceof ReferenceError || (error && error.name === 'ReferenceError'))
  const others = errors.filter(error => !referenceErrors.includes(error))
  for (const error of others) console.log('diagnostic (not a failure):', error && error.message)

  assert.deepEqual(
    referenceErrors.map(error => error.message),
    [],
    'rendering the app raised a ReferenceError, which is what a value used before its declaration looks like'
  )
  assert.ok(w.document.body.textContent.trim().length > 0, 'the app screen rendered nothing at all')
  w.close()
  for (const id of liveTimers) { clearTimeout(id); clearInterval(id) }
  globalThis.setTimeout = realSetTimeout
  globalThis.setInterval = realSetInterval
})
