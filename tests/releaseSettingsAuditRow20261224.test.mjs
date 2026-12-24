// No writer moves settings/app without leaving a row behind.
//
// The dashboard's publish path writes publish_settings with detail, ts and by. scripts/write-release-settings.mjs moved the
// same six release fields with no trace at all, so a change to the document every device reads could not be attributed to
// anyone (owner's rule, 24 December 2026). The script now commits the fields and the audit row together.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const script = readFileSync(new URL('../scripts/write-release-settings.mjs', import.meta.url), 'utf8')

test('the release script writes a publish_settings audit row in the same commit as the fields', () => {
  assert.match(script, /action: 'publish_settings'/, 'the script writes settings\/app with no audit row')
  assert.match(script, /detail: 'app'/, 'the audit row does not say which document moved')
  assert.match(script, /by: 'script:write-release-settings'/, 'the audit row does not name the writer')
  assert.match(script, /:commit/, 'the fields and the row are not committed together')
  const commitAt = script.indexOf(':commit')
  const fieldsAt = script.indexOf('partialUpdateWrite(`${root}/settings/app`')
  const auditAt = script.indexOf("action: 'publish_settings'")
  assert.ok(commitAt > 0 && fieldsAt > commitAt && auditAt > commitAt, 'the two writes are not inside the same commit body')
})

test('the dry run still writes nothing', () => {
  const dryAt = script.indexOf('if (dryRun)')
  const commitAt = script.indexOf(':commit')
  assert.ok(dryAt > 0 && dryAt < commitAt, 'the dry run branch no longer runs before the write')
  assert.match(script.slice(dryAt, commitAt), /process\.exit\(0\)/)
})
