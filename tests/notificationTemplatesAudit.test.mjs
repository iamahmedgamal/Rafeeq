// Every edit in the panel is in the change log (19 Dec 2026). The message templates were the one screen whose save
// landed without an audit entry: the copy a person receives changed and the log said nothing. The entry now travels
// in the same commit as the templates, so a change that landed cannot have a log that did not.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { notificationTemplateAudit, TEMPLATES_DOC } from '../server/_notificationTemplatesStore.js'

const store = readFileSync(new URL('../server/_notificationTemplatesStore.js', import.meta.url), 'utf8')
const api = readFileSync(new URL('../server/_notificationTemplatesApi.js', import.meta.url), 'utf8')

test('the audit row names the action, the document and who saved it', () => {
  const row = notificationTemplateAudit({ actor: 'owner@rafeeq.app', changedKeys: ['payment_activated', 'transit_reward'], at: '2026-12-19T00:30:00.000Z' })
  assert.deepEqual(row, {
    action: 'save_notification_templates',
    detail: TEMPLATES_DOC,
    by: 'owner@rafeeq.app',
    ts: '2026-12-19T00:30:00.000Z',
    changedKeys: ['payment_activated', 'transit_reward']
  })
})

test('an unnamed editor still writes a row instead of skipping the log', () => {
  const row = notificationTemplateAudit({ changedKeys: [], at: '2026-12-19T00:30:00.000Z' })
  assert.equal(row.by, '')
  assert.deepEqual(row.changedKeys, [])
  assert.equal(row.action, 'save_notification_templates')
})

test('the row carries only the keys that actually changed, and never the message text', () => {
  const row = notificationTemplateAudit({ actor: 'a@b.c', changedKeys: ['payment_activated'], at: '2026-12-19T00:30:00.000Z' })
  assert.deepEqual(Object.keys(row).sort(), ['action', 'by', 'changedKeys', 'detail', 'ts'])
})

test('the templates and their audit row are one commit, not two requests', () => {
  assert.match(store, /writes: \[write, audit\]/, 'one commit carries both writes')
  assert.match(store, /auditLog\/\$\{auditId\}/, 'the entry is an auditLog document')
  assert.match(store, /changedKeys = Object\.keys\(templates \|\| \{\}\)\.filter/, 'the changed keys are read before the write')
  assert.doesNotMatch(store, /await fetch\([^)]*auditLog[^)]*\)/, 'no second round trip that can fail on its own')
})

test('the screen save passes the signed-in editor through to the log', () => {
  assert.match(api, /saveNotificationTemplates\(normalized\.templates, baseRevision, \{ actor: staff\.email \|\| '' \}\)/)
})
