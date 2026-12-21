import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { compareShell } from '../scripts/check-panel-shell.mjs'

// 21 December 2026: main's deploy check went red on `shell main asset` - build-info.json named assets/index-DvPPi4cX.js
// while `/` still answered the previous shell 76 seconds into the run. Measured afterwards, all three hosts served the
// same name and the asset answered 200, so the red was a rollout window, not a defect. The comparison now re-reads the
// shell for a bounded window; a shell that never names the published bundle still fails.
const source = fs.readFileSync(new URL('../scripts/check-deploy.mjs', import.meta.url), 'utf8')

test('the shell comparison is retried inside a bounded window, and still fails when it never matches', () => {
  assert.match(source, /const settleMs = 90_000/, 'the settle window is named and bounded')
  assert.match(source, /const settleUntil = Date\.now\(\) \+ settleMs/)
  assert.match(source, /if \(compared\.ok \|\| Date\.now\(\) >= settleUntil\) break/, 'it stops on a match or at the bound')
  assert.match(source, /check\(\s*'shell main asset',\s*compared\.ok,/, 'the result is still a failure when the shell never names it')
})

test('the comparison itself is unchanged: one name, and it must be the published one', () => {
  const html = '<script type="module" src="/assets/index-ABC123.js"></script>'
  assert.equal(compareShell(html, 'assets/index-ABC123.js').ok, true)
  assert.equal(compareShell(html, 'assets/index-OTHER.js').ok, false, 'a shell naming another bundle fails')
  assert.equal(compareShell('<html></html>', 'assets/index-ABC123.js').ok, false, 'a shell naming none fails')
  assert.equal(compareShell(html + '<script src="/assets/index-TWO.js"></script>', 'assets/index-ABC123.js').ok, false, 'two names fail')
})
