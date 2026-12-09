import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// The home's minute clock, 9 Dec. It re-rendered the whole screen every minute in a hidden tab: the browser
// throttles background timers to about that cadence anyway, so it bought nothing and spent a reconcile a minute
// on a phone that stays open all day. The clock reads visibility now, and the handler that fires when the app
// comes back still ticks at once, so the countdown is never stale on return.
const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')

test('the minute interval does not run while the page is hidden', () => {
  assert.ok(/setInterval\(\(\)=>\{if\(!document\.hidden\)setTick\(x=>x\+1\)\},60000\)/.test(home), 'the interval itself checks visibility')
  assert.equal(/setInterval\(\(\)=>setTick\(x=>x\+1\),60000\)/.test(home), false, 'the ungated interval is gone')
})

test('coming back still ticks at once, so the countdown is never stale', () => {
  assert.ok(/const tick=\(\)=>\{if\(!document\.hidden\)\{setTick\(x=>x\+1\);setResume\(x=>x\+1\)\}\}/.test(home), 'the visibility handler ticks both counters on return')
  assert.ok(/document\.addEventListener\('visibilitychange',tick\)/.test(home), 'and it is still attached')
  assert.ok(/return\(\)=>\{clearInterval\(iv\);document\.removeEventListener\('visibilitychange',tick\)\}/.test(home), 'and the interval is still cleared on unmount')
})
