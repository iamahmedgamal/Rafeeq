import test from 'node:test'
import assert from 'node:assert/strict'
import { filterMessagesForUser, toMillis } from '../src/utils/inboxFilter.js'

test('filterMessagesForUser blocks old broadcasts for new users while allowing new/sticky/personal messages', () => {
  const firstSeen = Date.parse('2026-11-15T10:00:00Z')
  const now = Date.parse('2026-11-15T12:00:00Z')
  const msgs = [
    { id: 'old_all', to: 'all', ts: { seconds: Math.floor(Date.parse('2026-11-10T10:00:00Z') / 1000) } },
    { id: 'new_all', to: 'all', ts: { seconds: Math.floor(Date.parse('2026-11-15T11:00:00Z') / 1000) } },
    { id: 'sticky_all', to: 'all', sticky: true, ts: { seconds: Math.floor(Date.parse('2026-11-01T10:00:00Z') / 1000) } },
    { id: 'expired_all', to: 'all', sticky: true, expiresAt: '2026-11-15T09:00:00Z', ts: { seconds: Math.floor(Date.parse('2026-11-15T11:00:00Z') / 1000) } },
    { id: 'personal', to: 'user@example.com', ts: { seconds: Math.floor(Date.parse('2026-11-01T10:00:00Z') / 1000) } }
  ]

  const res = filterMessagesForUser(msgs, firstSeen, now).map(m => m.id)
  assert.deepEqual(res, ['new_all', 'sticky_all', 'personal'])
  assert.equal(toMillis({ seconds: 100 }), 100000)
})

import { isNewerBuild } from '../src/utils/updater.js'

test('isNewerBuild compares numeric build versions accurately', () => {
  assert.equal(isNewerBuild(103, 102), true)
  assert.equal(isNewerBuild(102, 102), false)
  assert.equal(isNewerBuild(100, 102), false)
})
