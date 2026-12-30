import { pathToFileURL as asModuleUrl } from 'node:url'
// The two screens the money path actually goes through, driven by hand.
//
// The server side is covered elsewhere (tests/emulator/paymentPath.test.mjs). What a person touches is here:
// the member's proof form in `SubscriptionCard` - including a receipt photo straight off a phone - and the
// owner's approve/reject dialog in `AdminPromos`. Both are rendered for real (esbuild bundle, jsdom, Firebase
// stubbed at the module boundary) and driven by clicks, typing and a real file input.
//
// The receipt the phone camera produces is the interesting case: a modern photo is 2-4 MB. The form shrinks it
// first and judges the result, so the photo a member actually takes is the one that gets attached.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import * as esbuild from 'esbuild'
import { JSDOM } from 'jsdom'

const root = process.cwd()
const cache = path.join(root, 'node_modules', '.cache', 'payment-screens')
mkdirSync(cache, { recursive: true })
const bundlePath = path.join(cache, 'screens.bundle.mjs')
const entryPath = path.join(cache, 'entry.jsx')
writeFileSync(entryPath, [
  `export { default as SubscriptionCard } from ${JSON.stringify(path.join(root, 'src/components/SubscriptionCard.jsx'))}`,
  `export { default as AdminPromos } from ${JSON.stringify(path.join(root, 'src/AdminPromos.jsx'))}`,
  ''
].join('\n'))

const STUB_FIREBASE = `
export const auth = globalThis.__AUTH__
export const db = {}
export const app = {}
export const functions = {}
export const storage = {}
export const ensureAuth = async () => globalThis.__AUTH__.currentUser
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

// Firestore is answered from a fixture table the test sets, so the screens see the documents a real
// dashboard or member would see. Every read the screens make is served; nothing hits a network.
const STUB_FIRESTORE = `
const fixtures = () => globalThis.__FX__ || {}
const docSnap = (data, id) => ({ id: id || 'doc', exists: () => !!data, data: () => (data ? { ...data } : undefined), metadata: { fromCache: false } })
const querySnap = list => ({
  docs: list.map(d => ({ id: d.id, data: () => ({ ...d }) })),
  empty: list.length === 0,
  size: list.length,
  metadata: { fromCache: false },
  forEach(fn) { this.docs.forEach(fn) }
})
export const collection = (_db, name) => ({ kind: 'collection', name })
export const collectionGroup = (_db, name) => ({ kind: 'collection', name })
export const doc = (_db, ...parts) => ({ kind: 'doc', name: parts.join('/') })
export const query = ref => ref
export const where = () => ({})
export const orderBy = () => ({})
export const limit = () => ({})
export const limitToLast = () => ({})
export const startAfter = () => ({})
export const documentId = () => '__name__'
const readList = ref => fixtures()[ref.name] || []
export const getDocsFromServer = async ref => querySnap(readList(ref))
export const getDocs = getDocsFromServer
export const getDocFromServer = async ref => {
  const table = fixtures()[ref.name]
  if (Array.isArray(table)) return docSnap(table[0], ref.name.split('/').pop())
  return docSnap(table || null, ref.name.split('/').pop())
}
export const getDoc = getDocFromServer
export const onSnapshot = (ref, ...args) => {
  const cb = args.filter(a => typeof a === 'function').pop()
  if (cb) setTimeout(() => {
    try {
      if (ref.kind === 'collection') cb(querySnap(readList(ref)))
      else {
        const table = fixtures()[ref.name]
        cb(Array.isArray(table) ? docSnap(table[0], ref.name.split('/').pop()) : docSnap(table || null, ref.name.split('/').pop()))
      }
    } catch {}
  }, 0)
  return () => {}
}
export const addDoc = async () => ({ id: 'stub' })
export const setDoc = async () => {}
export const updateDoc = async () => {}
export const deleteDoc = async () => {}
export const serverTimestamp = () => 0
export const increment = n => n
export const arrayUnion = (...a) => a
export const arrayRemove = (...a) => a
export const deleteField = () => null
export const writeBatch = () => ({ set() {}, update() {}, delete() {}, commit: async () => {} })
export const runTransaction = async (_db, fn) => fn({ get: getDoc, set() {}, update() {}, delete() {} })
export const initializeFirestore = () => ({})
export const getFirestore = () => ({})
export const memoryLocalCache = () => ({})
export const persistentLocalCache = () => ({})
export const persistentMultipleTabManager = () => ({})
export const connectFirestoreEmulator = () => {}
export const Timestamp = { now: () => ({ toMillis: () => 0, seconds: 0, nanoseconds: 0 }), fromMillis: m => ({ toMillis: () => m }) }
export const FieldValue = { serverTimestamp, increment, arrayUnion, arrayRemove, delete: deleteField }
export default {}
`

const STUB_AUTH = `
export const auth = globalThis.__AUTH__
export const getAuth = () => auth
export const initializeAuth = () => auth
export const onAuthStateChanged = (_a, cb) => { try { cb(auth.currentUser) } catch {}; return () => {} }
export const signInWithPopup = async () => ({})
export const signOut = async () => {}
export class GoogleAuthProvider { static credential() { return {} } }
export const getRedirectResult = async () => null
export const signInWithRedirect = async () => {}
export const signInWithCredential = async () => ({})
export const signInAnonymously = async () => ({})
export const updateProfile = async () => ({})
export const sendPasswordResetEmail = async () => {}
export const sendEmailVerification = async () => ({})
export const setPersistence = async () => {}
export const browserLocalPersistence = {}, browserSessionPersistence = {}
export const indexedDBLocalPersistence = {}, inMemoryPersistence = {}
export const linkWithCredential = async () => ({})
export const linkWithPopup = async () => ({})
export const unlink = async () => ({})
export const reauthenticateWithCredential = async () => ({})
export const updatePassword = async () => {}
export const updateEmail = async () => {}
export const deleteUser = async () => ({})
export const fetchSignInMethodsForEmail = async () => []
export const isSignInWithEmailLink = () => false
export const signInWithEmailLink = async () => ({})
export const sendSignInLinkToEmail = async () => {}
export const applyActionCode = async () => {}
export const verifyPasswordResetCode = async () => ''
export const confirmPasswordReset = async () => {}
export const getIdToken = async () => ''
export const signInWithPhoneNumber = async () => ({ confirm: async () => ({}) })
export const connectAuthEmulator = () => {}
export const useDeviceLanguage = () => {}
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
  entryPoints: [entryPath],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: bundlePath,
  external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'lucide-react'],
  loader: { '.jsx': 'jsx', '.js': 'jsx' },
  jsx: 'automatic',
  logLevel: 'silent',
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  plugins: [{
    name: 'payment-screen-stubs',
    setup(build) {
      build.onResolve({ filter: /(^|\/)firebase(\.js)?$/ }, () => ({ path: 'pay-stub:firebase', namespace: 'pay-stub' }))
      build.onResolve({ filter: /^firebase\/firestore$/ }, () => ({ path: 'pay-stub:firestore', namespace: 'pay-stub' }))
      build.onResolve({ filter: /^firebase\/auth$/ }, () => ({ path: 'pay-stub:auth', namespace: 'pay-stub' }))
      build.onLoad({ filter: /^pay-stub:/, namespace: 'pay-stub' }, args => ({
        contents: stubs[args.path.slice('pay-stub:'.length)],
        loader: 'js',
        resolveDir: root
      }))
    }
  }]
})
await esbuild.stop()

// A receipt small enough to pass, and one shaped like a photo off a phone.
const RECEIPT = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q=='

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
  for (const key of ['HTMLElement', 'Element', 'Node', 'Event', 'CustomEvent', 'Blob', 'File', 'FileReader', 'DOMParser', 'HTMLInputElement', 'HTMLTextAreaElement', 'HTMLCanvasElement', 'SVGElement', 'KeyboardEvent', 'MouseEvent', 'MutationObserver', 'ResizeObserver', 'IntersectionObserver', 'getSelection', 'location', 'history', 'screen', 'URL']) {
    if (w[key]) { try { def(key, w[key]) } catch {} }
  }
  for (const fn of ['addEventListener', 'removeEventListener', 'dispatchEvent', 'scrollTo', 'scrollBy', 'open', 'close', 'alert', 'confirm', 'postMessage', 'getComputedStyle']) {
    if (typeof w[fn] === 'function') { try { def(fn, w[fn].bind(w)) } catch {} }
  }
  def('requestAnimationFrame', cb => setTimeout(() => cb(Date.now()), 0))
  def('cancelAnimationFrame', id => clearTimeout(id))
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
  def('matchMedia', w.matchMedia)
  // The receipt is downscaled through a canvas before it is sent. jsdom has no 2d context, so the draw is
  // answered here; the data URL it returns is the receipt the screen would have produced. The element the
  // screen creates comes from this window's own constructor, so the prototype is patched there.
  const fakeContext = { drawImage() {} }
  const fakeDataUrl = () => globalThis.__CANVAS_DATA__ || ''
  w.HTMLCanvasElement.prototype.getContext = () => fakeContext
  w.HTMLCanvasElement.prototype.toDataURL = fakeDataUrl
  def('HTMLCanvasElement', w.HTMLCanvasElement)
  // jsdom does not decode images, so an <img> never fires onload for a data URL. The screen reads the picked
  // file into an <img> to measure it; this answers that load the way a browser would.
  def('Image', class {
    set src(_value) { setTimeout(() => { try { this.onload && this.onload() } catch {} }, 0) }
    get src() { return '' }
    get width() { return 1200 }
    get height() { return 1600 }
  })
  return dom
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
const settle = async (ms = 40) => { await wait(ms) }
async function waitFor(check, label, tries = 80) {
  for (let index = 0; index < tries; index += 1) {
    const value = check()
    if (value) return value
    await wait(25)
  }
  throw new Error('timed out waiting for ' + label)
}

const text = () => globalThis.document.body.textContent.replace(/\s+/g, ' ')
const buttons = () => [...globalThis.document.querySelectorAll('button')]
const buttonWith = label => buttons().find(button => button.textContent.replace(/\s+/g, ' ').includes(label))
function click(element) {
  assert.ok(element, 'nothing to click')
  element.dispatchEvent(new globalThis.window.MouseEvent('click', { bubbles: true }))
}
function setValue(element, value) {
  const proto = element.tagName === 'TEXTAREA' ? globalThis.window.HTMLTextAreaElement.prototype : globalThis.window.HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(element, value)
  element.dispatchEvent(new globalThis.window.Event('input', { bubbles: true }))
}
function chooseFile(input, file) {
  Object.defineProperty(input, 'files', { value: [file], configurable: true })
  input.dispatchEvent(new globalThis.window.Event('change', { bubbles: true }))
}

function installFetch(script) {
  const calls = []
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), body: options.body ? JSON.parse(options.body) : null, headers: options.headers || {} })
    const next = script.shift() || { ok: true, json: { ok: true } }
    if (next.throws) throw new TypeError('Failed to fetch')
    return {
      ok: next.ok !== false,
      status: next.status || (next.ok === false ? 400 : 200),
      json: async () => next.json || {},
      text: async () => JSON.stringify(next.json || {})
    }
  }
  return calls
}

async function render(Component, props, fixtures, user) {
  const dom = openWindow()
  globalThis.__FX__ = fixtures || {}
  globalThis.__AUTH__ = {
    currentUser: user || null,
    authStateReady: () => Promise.resolve(),
    onAuthStateChanged() { return () => {} },
    signOut: async () => {}
  }
  globalThis.__CANVAS_DATA__ = RECEIPT
  const React = (await import('react')).default
  const { createRoot } = await import('react-dom/client')
  const bundle = await import(asModuleUrl(bundlePath).href)
  const Screen = bundle[Component]
  assert.ok(Screen, Component + ' was not exported from the bundle')
  const root = createRoot(globalThis.document.getElementById('root'))
  root.render(React.createElement(Screen, props))
  await settle(60)
  return { dom, root }
}

const member = { uid: 'user_1', email: 'one@example.test', emailVerified: true, isAnonymous: false, getIdToken: async () => 'member-token' }
const owner = { uid: 'owner_id', email: 'rafeeqapp.eg@gmail.com', emailVerified: true, isAnonymous: false, getIdToken: async () => 'owner-token' }

test('the member form: a phone photo is shrunk and sent, an unreadable one says so, and a refused submission explains itself', async () => {
  const fixtures = {
    'settings/pricing': [{ showPlans: true, monthlyEgp: 39, yearlyEgp: 299, instapayEnabled: true, paypalEnabled: false, instapayHandle: 'rafeeq@instapay', paymentEmails: 'rafeeqapp.eg@gmail.com' }],
    'subscriptions/user_1': [],
    paymentRequests: []
  }
  const calls = installFetch([
    { ok: true, json: { ok: true, requestId: 'REQ-1' } },
    { ok: true, json: { ok: true, requestId: 'REQ-1', duplicate: true } },
    { ok: false, status: 409, json: { error: 'تغيّر سعر الباقة. حدّث الصفحة.' } },
    { throws: true }
  ])
  const liveTimers = new Set()
  const realSetInterval = globalThis.setInterval
  globalThis.setInterval = (...args) => { const id = realSetInterval(...args); liveTimers.add(id); return id }
  const { dom, root: reactRoot } = await render('SubscriptionCard', { lang: 'ar' }, fixtures, member)
  const w = dom.window
  try {
    const open = await waitFor(() => buttonWith('الباقات'), 'the plans button')
    click(open)
    const fileInput = await waitFor(() => globalThis.document.querySelector('input[type=file]'), 'the receipt picker')
    const payer = await waitFor(() => globalThis.document.querySelector('input[placeholder*="InstaPay"]'), 'the payer account field')

    // 1. A photo straight off a phone: 2.5 MB. It is shrunk and attached, not turned away for its own size.
    chooseFile(fileInput, new w.File([new Uint8Array(2500000)], 'receipt.jpg', { type: 'image/jpeg' }))
    await waitFor(() => /الإيصال مرفق/.test(text()), 'the phone photo to be attached')
    assert.equal(calls.length, 0, 'picking a receipt sends nothing on its own')

    // 2. A file that cannot be read says so, and is not attached.
    globalThis.__CANVAS_DATA__ = ''
    chooseFile(fileInput, new w.File([new Uint8Array(200000)], 'broken.jpg', { type: 'image/jpeg' }))
    await waitFor(() => /الإيصال ما اتقراش/.test(text()), 'the unreadable receipt message')
    assert.doesNotMatch(text(), /الإيصال مرفق/, 'an unreadable file is not attached')

    // 3. A receipt still over the ceiling after the shrink says the real size and what to do about it.
    globalThis.__CANVAS_DATA__ = 'data:image/jpeg;base64,' + 'A'.repeat(1500000)
    chooseFile(fileInput, new w.File([new Uint8Array(200000)], 'huge.jpg', { type: 'image/jpeg' }))
    await waitFor(() => /بعد الضغط، حجم الإيصال لسه/.test(text()), 'the still-too-big message')
    assert.match(text(), /بعد الضغط، حجم الإيصال لسه [0-9]+ كيلو/, 'the message carries the size it ended up at')
    assert.match(text(), /قصّ الجزء اللي فيه التحويل/, 'and what to do about it')
    globalThis.__CANVAS_DATA__ = RECEIPT

    // 4. A receipt that passes is attached.
    chooseFile(fileInput, new w.File([new Uint8Array(200000)], 'receipt.jpg', { type: 'image/jpeg' }))
    await waitFor(() => /الإيصال مرفق/.test(text()), 'the receipt to be attached')

    // 5. Without the paying account the form stops before sending.
    click(buttonWith('تأكيد إرسال إثبات الدفع'))
    await settle(60)
    assert.match(text(), /اكتب حساب إنستا باي أو إيميل باي بال اللي حوّلت منه/, 'the payer account is required')
    assert.equal(calls.length, 0, 'no request goes out without the account')

    // 6. With it, the proof is sent and the member is told what happens next.
    setValue(payer, 'payer@instapay')
    await settle(20)
    click(buttonWith('تأكيد إرسال إثبات الدفع'))
    await waitFor(() => /طلب الدفع .*اتسجل للمراجعة/.test(text()), 'the submitted message')
    assert.equal(calls.length, 1)
    const sent = calls[0].body
    assert.equal(sent.action, 'submit_payment_proof')
    assert.equal(sent.days, 30)
    assert.equal(sent.method, 'InstaPay (EGP)')
    assert.equal(sent.amount, 39)
    assert.equal(sent.payerAccount, 'payer@instapay')
    assert.equal(sent.receiptData, RECEIPT, 'the shrunk receipt is what travels, not the 2.5 MB original')
    assert.ok(JSON.stringify(sent).length < 100000, 'the raw photo never goes into the request')
    assert.equal('txRef' in sent, false, 'the app does not invent a transfer reference')
    assert.ok(sent.submissionId, 'the attempt carries an id so a retry is the same attempt')
    assert.match(text(), /\(REQ-1\)/, 'the member sees the request id to follow')
    assert.match(text(), /المراجعة يدوية/, 'and that a human will review it')

    // 7. Sending the same proof again is not a second request.
    chooseFile(fileInput, new w.File([new Uint8Array(200000)], 'receipt.jpg', { type: 'image/jpeg' }))
    await waitFor(() => /الإيصال مرفق/.test(text()), 'the receipt to be attached again')
    setValue(payer, 'payer@instapay')
    await settle(20)
    click(buttonWith('تأكيد إرسال إثبات الدفع'))
    await waitFor(() => /متسجل بالفعل/.test(text()), 'the duplicate message')
    assert.match(text(), /تابع حالته من طلباتي/, 'the member is pointed at their requests')

    // 8. A refused submission says why, and the form is usable again.
    chooseFile(fileInput, new w.File([new Uint8Array(200000)], 'receipt.jpg', { type: 'image/jpeg' }))
    await waitFor(() => /الإيصال مرفق/.test(text()), 'the receipt to be attached a third time')
    setValue(payer, 'payer@instapay')
    await settle(20)
    click(buttonWith('تأكيد إرسال إثبات الدفع'))
    await waitFor(() => /تغيّر سعر الباقة/.test(text()), 'the server refusal shown to the member')
    assert.equal(buttonWith('تأكيد إرسال إثبات الدفع').disabled, false, 'the member can try again')

    // 9. The server cannot be reached at all. The member gets an Arabic line, never the browser's English.
    chooseFile(fileInput, new w.File([new Uint8Array(200000)], 'receipt.jpg', { type: 'image/jpeg' }))
    await waitFor(() => /الإيصال مرفق/.test(text()), 'the receipt to be attached a fourth time')
    setValue(payer, 'payer@instapay')
    await settle(20)
    click(buttonWith('تأكيد إرسال إثبات الدفع'))
    await waitFor(() => /ما قدرناش نوصل بالسيرفر/.test(text()), 'the offline line')
    assert.doesNotMatch(text(), /Failed to fetch|NetworkError|Load failed/, 'no browser text reaches the member')
    assert.match(text(), /مفيش حاجة اتسجلت/, 'and it says nothing was saved')
  } finally {
    try { reactRoot.unmount() } catch {}
    for (const id of liveTimers) clearInterval(id)
    globalThis.setInterval = realSetInterval
    dom.window.close()
  }
})

test('the owner dialog: no approval without the reference, reject needs none, and each says what happened', async () => {
  const fixtures = {
    'settings/pricing': [{ showPlans: true, monthlyEgp: 39, yearlyEgp: 299, instapayEnabled: true, paypalEnabled: false, instapayHandle: 'rafeeq@instapay' }],
    paymentRequests: [{
      id: 'REQ-9', requestId: 'REQ-9', uid: 'user_1', email: 'one@example.test', displayName: 'أحمد',
      status: 'pending', days: 30, plan: 'شهري', method: 'InstaPay (EGP)', amount: 39, currency: 'EGP',
      hasReceipt: true, receiptData: RECEIPT, createdAt: '2026-12-09T08:00:00.000Z'
    }],
    promoCodes: [],
    promoRedemptions: []
  }
  const calls = installFetch([
    { ok: true, json: { ok: true, status: 'activated', expiresAt: '2027-01-08T08:00:00.000Z' } },
    { ok: true, json: { ok: true, status: 'rejected' } }
  ])
  const liveTimers = new Set()
  const realSetInterval = globalThis.setInterval
  globalThis.setInterval = (...args) => { const id = realSetInterval(...args); liveTimers.add(id); return id }
  const { dom, root: reactRoot } = await render('AdminPromos', { canApprove: true, managePricing: true }, fixtures, owner)
  try {
    await waitFor(() => /طلب REQ-9/.test(text()), 'the pending request row')
    const approve = await waitFor(() => buttonWith('تفعيل Pro مباشرة'), 'the approve button')
    assert.equal(approve.disabled, false, 'the owner can approve a request that has a receipt')

    click(approve)
    const reference = await waitFor(() => {
      const label = [...globalThis.document.querySelectorAll('label')].find(node => node.textContent.includes('مرجع العملية اللي اتأكدت منها'))
      return label && label.querySelector('input')
    }, 'the reference field')
    const confirm = () => buttonWith('أكدت وصول التحويل')
    assert.ok(confirm(), 'the confirm button is in the dialog')
    assert.equal(confirm().disabled, true, 'approval stays disabled until the reference is typed')

    setValue(reference, 'IPN-2026-0099')
    await settle(30)
    assert.equal(confirm().disabled, false, 'typing the reference arms the approval')
    click(confirm())
    await waitFor(() => /تم تفعيل رفيق Pro/.test(text()), 'the approved message')
    assert.equal(calls.length, 1)
    assert.equal(calls[0].body.action, 'admin_review_payment')
    assert.equal(calls[0].body.decision, 'activate')
    assert.equal(calls[0].body.requestId, 'REQ-9')
    assert.equal(calls[0].body.verifiedReference, 'IPN-2026-0099', 'the reference the owner read is what is sent')
    assert.equal(calls[0].body.confirmedTransfer, true)

    // Rejection is a different sentence and needs no reference.
    const reject = await waitFor(() => buttonWith('رفض'), 'the reject button')
    click(reject)
    const rejectConfirm = await waitFor(() => buttonWith('تأكيد الرفض'), 'the reject confirm')
    assert.equal(rejectConfirm.disabled, false, 'a rejection needs no reference')
    click(rejectConfirm)
    await waitFor(() => /تم رفض الطلب/.test(text()), 'the rejected message')
    assert.equal(calls.length, 2)
    assert.equal(calls[1].body.decision, 'reject')
    assert.equal(calls[1].body.confirmedTransfer, false)
  } finally {
    try { reactRoot.unmount() } catch {}
    for (const id of liveTimers) clearInterval(id)
    globalThis.setInterval = realSetInterval
    dom.window.close()
  }
})
