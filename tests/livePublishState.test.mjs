// The top of the live-control screen has to say whether anything was ever published, because the app runs on the
// defaults compiled into it until then. An unread or failed history is not "never published".
import test from 'node:test'
import assert from 'node:assert/strict'
import { livePublishStateText } from '../src/admin/livePublishState.js'

test('no published versions says never published and names the fallback', () => {
  const text = livePublishStateText({ kind: 'liveControl', historyState: 'ready', count: 0 })
  assert.match(text, /التحكم المباشر/)
  assert.match(text, /عمره ما اتنشر/)
  assert.match(text, /الافتراضي المدمج/)
})

test('a published version prints when it was published', () => {
  const text = livePublishStateText({ kind: 'liveControl', historyState: 'ready', count: 2, lastPublishedAt: '08/12/2026 10:09 ص' })
  assert.match(text, /آخر نشر 08\/12\/2026 10:09 ص/)
  assert.doesNotMatch(text, /عمره ما اتنشر/)
})

test('an unread history is not reported as never published', () => {
  const text = livePublishStateText({ kind: 'liveControl', historyState: 'loading', count: 0 })
  assert.doesNotMatch(text, /عمره ما اتنشر/)
})

test('a failed history says it does not know', () => {
  const text = livePublishStateText({ kind: 'entitlements', historyState: 'error', count: 0 })
  assert.match(text, /مش عارفين/)
  assert.doesNotMatch(text, /عمره ما اتنشر/)
})

test('the limits screen names itself', () => {
  assert.match(livePublishStateText({ kind: 'entitlements', historyState: 'ready', count: 0 }), /حدود Free و Pro عمره ما اتنشر/)
})
