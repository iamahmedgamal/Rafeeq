// The overview autoload used to write its once-per-session flag before it read anything, and it ran while the
// parent was still loading, when sourceBusy makes every family return early. The result was a dashboard that
// opened to four «لسه ما اتقرأش» cards and never tried again in that session. These checks hold the two halves
// of the fix: wait for the parent to go quiet, and only mark the session done after a run that actually ran.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const overview = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

test('the autoload waits for the parent to stop loading instead of being dropped', () => {
  assert.ok(overview.includes('if(sourceBusy||autoBusy.current)return'), 'the autoload does not wait for sourceBusy to clear')
  assert.match(overview, /\},\[sourceBusy\]\)/, 'the autoload effect does not re-run when sourceBusy changes')
})

test('the session flag is written after the run, never before it', () => {
  assert.match(overview, /await runAutoLoad\(\)[\s\S]{0,200}setItem\(key,'1'\)/, 'the flag is not written after the run')
  assert.ok(!/if\(seen\)return\s*\n\s*try\{sessionStorage\.setItem\(key,'1'\)\}/.test(overview), 'the flag is still written before the run')
})
