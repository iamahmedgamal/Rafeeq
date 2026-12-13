import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { COMMUNITY_READ, communityReadView } from '../src/utils/communityRead.js'

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const card = read('src/components/CommunityTransit.jsx')
const text = read('src/utils/uiText.js')

// The card used to print "no community routes added yet" whether the collection was empty or the read had failed.
// Those are two different facts, and only one of them is about the data. This file pins the mapping and the two
// sentences, and fails if the error path is ever wired back to the empty sentence.

test('an empty collection and a failed read are two different states', () => {
  assert.equal(communityReadView({ state: 'ready', routeCount: 0 }), COMMUNITY_READ.EMPTY)
  assert.equal(communityReadView({ state: 'ready', routeCount: 3 }), COMMUNITY_READ.LIST)
  assert.equal(communityReadView({ state: 'error', errorCode: 'unavailable' }), COMMUNITY_READ.OFFLINE)
  assert.equal(communityReadView({ state: 'error', errorCode: 'permission-denied' }), COMMUNITY_READ.UNREADABLE)
  assert.equal(communityReadView({ state: 'error', errorCode: '' }), COMMUNITY_READ.UNREADABLE)
  assert.equal(communityReadView({ state: 'loading' }), COMMUNITY_READ.LOADING)
  // never the empty state on a failure, whatever else is true
  for (const errorCode of ['', 'permission-denied', 'internal', 'failed-precondition', 'unavailable', 'resource-exhausted']) {
    for (const online of [true, false]) {
      assert.notEqual(communityReadView({ state: 'error', errorCode, online, routeCount: 0 }), COMMUNITY_READ.EMPTY, errorCode + ' online=' + online)
      assert.notEqual(communityReadView({ state: 'error', errorCode, online, routeCount: 0 }), COMMUNITY_READ.LIST, errorCode + ' online=' + online)
    }
  }
})

test('the connection is blamed only when the failure is the connection', () => {
  assert.equal(communityReadView({ state: 'error', errorCode: 'unavailable', online: true }), COMMUNITY_READ.OFFLINE)
  assert.equal(communityReadView({ state: 'error', errorCode: '', online: false }), COMMUNITY_READ.OFFLINE)
  // a permission or precondition failure is ours, not the reader's network, so it must not read as an offline card
  assert.equal(communityReadView({ state: 'error', errorCode: 'permission-denied', online: true }), COMMUNITY_READ.UNREADABLE)
  assert.equal(communityReadView({ state: 'error', errorCode: 'failed-precondition', online: true }), COMMUNITY_READ.UNREADABLE)
})

test('the unavailable sentence never claims there are no community routes', () => {
  const sentence = key => {
    const line = text.split('\n').find(l => l.includes("'" + key + "'"))
    assert.ok(line, 'missing uiText key: ' + key)
    const value = line.match(/'(ct-[a-z-]+)':\s*'([^']*)'/)
    assert.ok(value && value[2], 'uiText key has no sentence: ' + key)
    return value[2]
  }
  const empty = sentence('ct-empty-none')
  const failed = sentence('ct-read-failed') + ' ' + sentence('ct-read-failed-first')
  const offline = sentence('ct-read-offline') + ' ' + sentence('ct-read-offline-first')
  // the empty sentence is unchanged: a genuinely empty collection still says exactly this
  assert.equal(empty, 'لا توجد خطوط مجتمعية مضافة بعد')
  for (const [name, value] of [['failed', failed], ['offline', offline]]) {
    assert.notEqual(value, empty, name + ' reuses the empty sentence')
    assert.ok(!/لا توجد خطوط|مفيش خطوط مضافة/.test(value), name + ' claims there are no routes: ' + value)
  }
  assert.ok(/مش معناها إن مفيش خطوط/.test(failed), 'the failure sentence says the absence is not the finding')
  assert.ok(/الشبكة|اتصال/.test(offline), 'the offline sentence is the only one that talks about the connection')
  assert.ok(!/الشبكة|اتصال/.test(failed), 'the non-connection failure must not blame the connection')
})

test('the card renders the empty state only for an empty collection', () => {
  assert.ok(card.includes('communityView === COMMUNITY_READ.EMPTY && <EmptyState'), 'the empty state is gated on the empty view')
  assert.ok(!/!\s*visibleRoutes\.length\s*&&\s*<EmptyState/.test(card), 'the empty state may not be gated on an empty list alone')
  assert.ok(/communityView === COMMUNITY_READ\.OFFLINE \|\| communityView === COMMUNITY_READ\.UNREADABLE/.test(card), 'the unavailable state renders its own block')
  assert.match(card, /<ErrorState[\s\S]{0,1200}onRetry=\{retryRead\}/, 'the unavailable block offers a retry')
})

test('the read records its failure instead of swallowing it', () => {
  assert.ok(/error => \{ setReadState\('error'\); setReadErrorCode\(String\(error\?\.code \|\| ''\)\) \}/.test(card), 'the onSnapshot error callback sets the error state and keeps the code')
  assert.ok(!/onSnapshot\([^)]*\)\s*,\s*\(\)\s*=>\s*\{\s*\}\s*\)/.test(card), 'the silent error callback is gone')
  assert.ok(/snap => \{[^\n]*setReadState\('ready'\)/.test(card), 'a successful read marks the card ready')
})
