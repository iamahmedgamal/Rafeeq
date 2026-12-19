// A deploy check that cannot verify must fail, not pass.
//
// The first version exited 0 when the build had not landed yet ("deploy not live yet ... waiting"), so a busy
// Cloudflare queue produced a green badge that had asked the live site nothing. Ahmed's rule (19 Dec 2026): a check
// that cannot confirm the thing fails with a message saying so, because a green check is read as proof and closes
// the item. This test pins the exit code and the absence of the old "skip" path, and pins the workflow so it cannot
// go back to swallowing the failure with continue-on-error.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const script = readFileSync(new URL('../scripts/check-deploy.mjs', import.meta.url), 'utf8')
const workflow = readFileSync(new URL('../.github/workflows/deploy-check.yml', import.meta.url), 'utf8')

test('a deploy that is not live is a failure, not a pass', () => {
  const notLive = script.slice(script.indexOf('if (ifLive && info.sha !== expectedSha)'))
  const block = notLive.slice(0, notLive.indexOf('}\n') + 2)
  assert.match(block, /process\.exit\(1\)/, 'the not-live branch must exit 1')
  assert.doesNotMatch(block, /process\.exit\(0\)/, 'the not-live branch must not exit 0')
  assert.match(block, /could not verify/, 'the failure must say it could not verify')
  assert.doesNotMatch(script, /deploy not live yet/, 'the old skip message is gone')
})

test('the workflow does not swallow a failed check', () => {
  assert.doesNotMatch(workflow, /continue-on-error:\s*true/, 'continue-on-error turns a red job into a green run')
  assert.match(workflow, /--wait 240/, 'the wait has to outlast this site\'s builds')
})

test('the workflow says in its own header that an unverified run fails', () => {
  assert.match(workflow, /cannot verify FAILS/i)
})
