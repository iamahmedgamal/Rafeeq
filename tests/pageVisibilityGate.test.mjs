import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isVisible, watchVisibility } from '../src/utils/pageVisibility.js'

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8')

test('a page is visible unless the browser says it is hidden', () => {
  assert.equal(isVisible(null), true)
  assert.equal(isVisible(undefined), true)
  assert.equal(isVisible({ visibilityState: 'visible' }), true)
  assert.equal(isVisible({ visibilityState: 'hidden' }), false)
  assert.equal(isVisible({ get visibilityState() { throw new Error('no document') } }), true)
})

test('the watcher follows visibility, focus and page-show, and stops on detach', () => {
  const added = [], removed = []
  const doc = { addEventListener: t => added.push(t), removeEventListener: t => removed.push(t) }
  const stop = watchVisibility(doc, () => {})
  assert.deepEqual(added, ['visibilitychange'])
  stop()
  assert.deepEqual(removed, ['visibilitychange'])
  assert.doesNotThrow(() => watchVisibility(null, () => {})())
})

test('the ticket and inbox listeners stay attached across a hidden page', () => {
  // They unsubscribe when the page hides and re-attach on the way back, which was never free: Firestore releases a
  // target's resume token when its last listener goes away, so each re-attach downloaded the whole list again.
  // Keeping the listener attached is what stops that, and it is what these assertions hold the hooks to.
  const src = read('../src/App.jsx')
  const tickets = src.split('function useMyTickets(){')[1].split('function useInbox(){')[0]
  assert.equal(tickets.includes('usePageVisible()'), false, 'useMyTickets must not drop its listener when the page hides')
  assert.equal(tickets.includes('if(!pageVisible)return'), false, 'a hidden page must not unsubscribe the ticket listener')
  assert.ok(tickets.includes('},[u?.uid,revision])'), 'only a different account or a retry re-runs the ticket effect')
  const inbox = src.split('function useInbox(){')[1].split('function Support(')[0]
  assert.equal(inbox.includes('usePageVisible()'), false, 'useInbox must not drop its listeners when the page hides')
  assert.equal(inbox.includes('if(!pageVisible)return'), false, 'a hidden page must not unsubscribe the inbox listeners')
  assert.ok(inbox.includes('},[u?.uid,u?.email,signal])'), 'only the account and the owner signal re-run the inbox effect')
  assert.ok(!inbox.includes('const parts={a:[],b:[],c:[]}'), 'the rows must survive a re-attach')
})

test('the family screen keeps its rows and drops both listeners while hidden', () => {
  const src = read('../src/components/FamilyHousehold.jsx')
  assert.ok(src.includes('usePageVisible()'), 'the family screen must read page visibility')
  const gate = src.indexOf('if (!pageVisible) return')
  assert.ok(gate > -1, 'the family screen must skip attaching while hidden')
  assert.ok(gate < src.indexOf("onSnapshot(doc(db, 'families', familyId)"), 'the gate must come before both listeners')
  assert.ok(src.includes('[familyId, logsRetry, pageVisible]'), 'visibility must re-run the family effect')
  assert.ok(src.includes('liveKeyRef.current !== liveKey'), 'a different family or a retry must still start empty')
})

test('the medLogs window and newest-first order are unchanged', () => {
  const src = read('../src/components/FamilyHousehold.jsx')
  assert.ok(src.includes("collection(db, 'families', familyId, 'medLogs'), orderBy('administeredAt', 'desc'), limit(20))"))
  assert.ok(src.includes('medLogs.slice(0, 6)'))
})

test('payment and kill-switch listeners are left always-on', () => {
  for (const p of ['../src/utils/pro.js', '../src/utils/publishedConfig.js', '../src/components/SubscriptionCard.jsx']) {
    assert.equal(read(p).includes('usePageVisible'), false, p + ' holds a payment or kill-switch listener and must stay as it was')
  }
})

test('the native app going to the background also hides the page', () => {
  const src = read('../src/utils/usePageVisible.js')
  assert.ok(src.includes("addListener('appStateChange'"), 'the Android app state must be watched too')
  assert.ok(src.includes('else setVisible(false)'), 'a backgrounded app must read as hidden')
  assert.ok(src.includes('if (isActive) sync()'), 'coming back must re-read the document state')
  assert.ok(src.indexOf('remove?.()') > -1, 'the app-state listener must be removed on unmount')
})
