// The Go Bus reader asked for about 1,500 requests a minute (10 workers, 40 ms apart) and gave up on a pair after
// three attempts a second apart. On 24 December 2026 that produced a burst of 500s, and 33 boarding points were
// missing from the 25th: 17 of them answered 500 on both dates, 16 answered 200 with real trips when probed later.
// A 500 from this API is not a fact about the route, so the reader must ask more slowly and give a pair more chances
// before deciding it could not be read (Ahmed, 24 Dec 2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../recipes/gobus_refresh.py', import.meta.url), 'utf8')

test('the reader asks slowly enough for a small operator, and retries before giving up on a pair', () => {
  assert.ok(src.includes('"--workers", type=int, default=3'), 'the default concurrency is three workers')
  assert.ok(src.includes('"--delay-ms", type=int, default=400'), 'the default pace is 400 ms between fetches')
  assert.ok(src.includes('def fetch(pair, travel_date, delay_ms, retries=6)'), 'a pair gets six attempts')
  assert.ok(src.includes('time.sleep(min(2 ** attempt, 16))'), 'the backoff grows instead of a flat second')
  assert.ok(!src.includes('10 workers, 40 ms'), 'the header does not still describe the old rate')
})

test('a pair that cannot be read is still reported, never counted as an empty route', () => {
  assert.ok(src.includes('"pairsFailed": len(errors)'), 'failed pairs are counted')
  assert.ok(src.includes('"errors": errors'), 'and their errors are kept, not dropped')
  assert.ok(src.includes('"pairsEmpty": len(empty)'), 'a route that answered with no trips is counted separately')
})
