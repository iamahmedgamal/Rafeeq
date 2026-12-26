// The overview autoload used to write its once-per-session flag before it read anything, and it ran while the
// parent was still loading, when sourceBusy makes every family return early. The result was a dashboard that
// opened to four «لسه ما اتقرأش» cards and never tried again in that session. These checks hold the two halves
// of the fix: wait for the parent to go quiet, and only mark the session done after a run that actually ran.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { shouldAutoLoadOverview } from '../src/admin/overviewCache.js'

// 26 Dec 2026, web supplement: the guard moved out of the effect body into shouldAutoLoadOverview() and the
// once-per-session flag became the autoLoadedAt state, set in the run's finally. The two checks are the same
// two halves of the same fix, asserted against the code that now ships instead of the inline guard it replaced.
const overview = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

test('the autoload waits for the parent to stop loading instead of being dropped', () => {
  assert.equal(shouldAutoLoadOverview(true, false, 0), false, 'the autoload does not wait for sourceBusy to clear')
  assert.equal(shouldAutoLoadOverview(false, false, 0), true, 'the autoload is suppressed even when nothing blocks it')
  assert.ok(overview.includes('if(!shouldAutoLoadOverview(sourceBusy,autoBusy.current,autoLoadedAt))return'), 'the effect does not consult the guard')
  assert.match(overview, /\},\[sourceBusy,autoLoadedAt\]\)/, 'the autoload effect does not re-run when sourceBusy changes')
})

test('the session flag is written after the run, never before it', () => {
  assert.equal(shouldAutoLoadOverview(false, false, Date.now()), false, 'a second autoload runs in the same session')
  assert.match(overview, /\}finally\{autoBusy\.current=false;if\(mounted\.current\)setAutoLoadedAt\(Date\.now\(\)\)\}/, 'the flag is not written after the run')
  assert.doesNotMatch(overview, /setAutoLoadedAt\(Date\.now\(\)\)[\s\S]{0,80}runAutoLoad/, 'the flag is still written before the run')
})
