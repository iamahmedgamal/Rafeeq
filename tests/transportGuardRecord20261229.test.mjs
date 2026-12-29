// The guard's verdict lives where the dashboard can see it.
//
// 29 Dec 2026: a guard failure lived only in the Actions tab. The patch from the automation agent puts one field in the
// index (`meta.guard`) and the same record in the state file, written only when the verdict changes - one commit when it
// goes red, one when it goes green, no pulse every run.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const guard = readFileSync(new URL('../.github/workflows/transport-guard.yml', import.meta.url), 'utf8')
const record = readFileSync(new URL('../scripts/transportGuardRecord.mjs', import.meta.url), 'utf8')

test('the guard job may write, and it commits the record without force', () => {
  assert.match(guard, /contents: write/)
  assert.match(guard, /git rebase origin\/main/)
  assert.doesNotMatch(guard, /push --force/, 'never forced onto main')
  assert.match(guard, /transportGuardRecord\.mjs/)
})

test('the record is one field in the index and the same in the state file', () => {
  assert.match(record, /index\.meta\.guard = record/)
  assert.match(record, /state\.guard = record/)
  assert.match(record, /fs\.writeFileSync\(STATE/)
})

test('the run still goes red when the check fails: recording is not covering', () => {
  assert.match(guard, /set -o pipefail/)
  assert.match(guard, /if: always\(\)/)
})
