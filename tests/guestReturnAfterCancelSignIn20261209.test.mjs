import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { returnToGuest, skipUnameKey } from '../src/utils/guestReturn.js'

const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8')
const app = read('../src/App.jsx')

// A storage that records every call, so "nothing else was written" is provable.
function fakeStorage() {
  const removed = [], set = []
  return { removed, set, removeItem: k => removed.push(k), setItem: (k, v) => set.push([k, v]), getItem: () => null }
}

test('cancelling the sign-in really signs the account out and puts the app back in a guest session', async () => {
  const store = fakeStorage()
  const calls = []
  const r = await returnToGuest({
    uid: 'google-uid-1',
    signOut: async () => { calls.push('signOut') },
    ensureAuth: async () => { calls.push('ensureAuth'); return { uid: 'anon-9', isAnonymous: true } },
    storage: store
  })
  assert.equal(r.signedOut, true)
  assert.equal(r.guest, true)
  assert.deepEqual(calls, ['signOut', 'ensureAuth'], 'the guest session starts only after the sign-out')
  assert.deepEqual(store.removed, [skipUnameKey('google-uid-1')])
  assert.deepEqual(store.set, [], 'the path must not write anything, least of all a skip flag')
})

test('the skip flag of the account that just signed in is taken away, so a later sign-in asks for a name', async () => {
  const store = fakeStorage()
  await returnToGuest({ uid: 'uid-2', signOut: async () => {}, ensureAuth: async () => ({ isAnonymous: true }), storage: store })
  assert.ok(store.removed.includes('rfq_skip_uname_uid-2'))
  assert.ok(!store.set.some(([k]) => k.startsWith('rfq_skip_uname_')))
})

test('a sign-out that fails leaves the person signed in and says so, rather than closing on a promise', async () => {
  const store = fakeStorage()
  let guestStarted = false
  const r = await returnToGuest({
    uid: 'uid-3',
    signOut: async () => { throw new Error('network') },
    ensureAuth: async () => { guestStarted = true; return { isAnonymous: true } },
    storage: store
  })
  assert.equal(r.signedOut, false)
  assert.equal(r.guest, false)
  assert.equal(guestStarted, false, 'no guest session is started while the account is still signed in')
  // the modal must stay open in this case - that is what makes the failure visible
  assert.ok(app.includes('if(!r.signedOut){setUnameErr('), 'the username step keeps itself open when the sign-out failed')
})

test('being out of the account is the part that matters: a guest session that cannot start still leaves them signed out', async () => {
  const r = await returnToGuest({
    uid: 'uid-4',
    signOut: async () => {},
    ensureAuth: async () => { throw new Error('offline') },
    storage: fakeStorage()
  })
  assert.equal(r.signedOut, true)
  assert.equal(r.guest, false)
})

test('nothing on this path deletes or rewrites the person\'s data', () => {
  const helper = read('../src/utils/guestReturn.js')
  for (const s of ['fetch(', 'setDoc', 'deleteDoc', 'deleteAccount', 'wipeVault', 'localStorage.clear'])
    assert.ok(!helper.includes(s), `guestReturn.js must not do ${s}`)
  const body = app.slice(app.indexOf('const dismissNeedUname=async'), app.indexOf('const dismissNeedUname=async') + 900)
  for (const s of ['deleteAccount', 'wipeVault', 'update_profile', 'setDoc'])
    assert.ok(!body.includes(s), `cancelling the sign-in must not do ${s}`)
})

test('the button keeps its promise in words and in wiring', () => {
  assert.ok(app.includes("'إلغاء تسجيل الدخول والمتابعة كزائر'"), 'the label still says it signs out')
  assert.ok(app.includes('returnToGuest({uid,signOut:signOutEverywhere,ensureAuth,storage:window.localStorage})'))
  assert.ok(!app.includes("ls.set('rfq_skip_uname_'"), 'the app must not write the skip flag any more')
  assert.ok(app.includes('disabled={unameCancelBusy}'), 'the control cannot be fired twice')
})

// The regression this file exists for: the old code wrote rfq_skip_uname_<uid> so the username step
// never came back. This is the guard that keeps a write from creeping back in.
test('the guest-return path never writes to storage, so the old skip flag cannot come back', async () => {
  const ok = fakeStorage()
  await returnToGuest({ uid: 'uid-a', signOut: async () => {}, ensureAuth: async () => ({ isAnonymous: true }), storage: ok })
  const failed = fakeStorage()
  await returnToGuest({ uid: 'uid-b', signOut: async () => { throw new Error('x') }, ensureAuth: async () => ({ isAnonymous: true }), storage: failed })
  assert.deepEqual(ok.set, [], 'a successful cancel must not write any key')
  assert.deepEqual(failed.set, [], 'a failed cancel must not write any key either')
  const helper = read('../src/utils/guestReturn.js')
  assert.ok(!helper.includes('setItem'), 'guestReturn.js must never write storage')
  assert.ok(!app.includes("ls.set('rfq_skip_uname_'"), 'App.jsx must not write the skip flag')
})

test('the modal says where the tickets went instead of leaving an empty list to be read as a loss', () => {
  assert.ok(app.includes('تذاكرك ونقاطك محفوظة على حساب جوجل، وترجع لما تسجّل بيه تاني.'), 'the Arabic line is there')
  assert.ok(app.includes('stay on your Google account'), 'the English build says the same thing')
})
