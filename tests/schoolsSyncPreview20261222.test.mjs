// Ahmed's plan, section 6 item 4: the school-directory sync wrote to production from a single button, with no preview
// and no undo, and the reviewer found out what changed by reading the numbers afterwards.
//
// What this pins: the sync endpoint has a preview action that runs the same read and the same plan and returns before
// the first write, the screen asks for that preview first, and the button that actually writes is only reachable from
// the preview it belongs to.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SYNC_ACTIONS, PREVIEW_SAMPLE } from '../api/sync-schools.js'

const server = readFileSync(new URL('../api/sync-schools.js', import.meta.url), 'utf8')
const screen = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('preview is a dispatched action, not a flag that could fall through to the write', () => {
  assert.ok(SYNC_ACTIONS.includes('preview'), 'preview is not in SYNC_ACTIONS, so the guard would refuse it')
  assert.match(server, /if \(action === 'preview'\)/, 'preview has no dispatch branch')
  assert.equal(SYNC_ACTIONS[0], 'sync', 'sync must stay the default action')
})

test('the preview answers before anything is written', () => {
  const branchAt = server.indexOf("if (action === 'preview')")
  const returnAt = server.indexOf('preview: true', branchAt)
  const firstWriteAt = server.indexOf('addDocument(base, fsHeaders, HISTORY_COLLECTION', branchAt)
  assert.ok(returnAt > branchAt, 'the preview branch never returns a preview payload')
  assert.ok(firstWriteAt > returnAt, 'the preview branch returns after the first write')
  const branch = server.slice(branchAt, returnAt)
  assert.doesNotMatch(branch, /commitSchoolWrites|addDocument\(/, 'the preview branch writes something')
})

test('the preview reports the same numbers the sync would produce, plus names', () => {
  const start = server.indexOf("if (action === 'preview')")
  const branch = server.slice(start, server.indexOf('let historyId', start))
  for (const field of ['before', 'after', 'added', 'changed', 'unchanged', 'staleNotDeleted', 'sampleAdded', 'sampleChanged']) {
    assert.ok(branch.includes(field), `the preview does not report ${field}`)
  }
  assert.equal(PREVIEW_SAMPLE, 12)
  assert.match(branch, /\.slice\(0, PREVIEW_SAMPLE\)/)
})

test('the screen asks for the preview, and the writing button lives inside the preview it belongs to', () => {
  assert.match(screen, /adminApi\('\/api\/sync-schools',\{action:'preview'\}/, 'the screen never asks for a preview')
  const panelAt = screen.indexOf('schools-sync-preview')
  const writeAt = screen.indexOf("adminApi('/api/sync-schools',{},60000)")
  assert.ok(panelAt > 0, 'the preview panel is not rendered')
  assert.ok(writeAt > panelAt, 'the sync still runs from the header, outside the preview')
  assert.match(screen, /setSchoolPreview\(result\)/, 'a finished preview is not shown')
  assert.match(screen, /setSchoolPreview\(null\)/, 'the preview cannot be dismissed or cleared')
})
