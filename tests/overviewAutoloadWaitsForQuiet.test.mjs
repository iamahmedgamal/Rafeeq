// A tab revisit restores actual state, not a session flag that survives after the data disappears.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { overviewCacheFor, shouldAutoLoadOverview, OVERVIEW_CACHE_MS } from '../src/admin/overviewCache.js'
const overview = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
test('autoload waits for the parent to stop loading and keeps valid cached data',()=>{
  assert.equal(shouldAutoLoadOverview(true,false,0),false)
  assert.equal(shouldAutoLoadOverview(false,true,0),false)
  assert.equal(shouldAutoLoadOverview(false,false,0),true)
  assert.equal(shouldAutoLoadOverview(false,false,1),false)
  assert.match(overview,/\},\[sourceBusy,autoLoadedAt\]\)/)
})
test('cache is written after a run and cannot restore another account or expired results',()=>{
  const snapshot={key:'A',at:100,queueCounts:{tickets:4},androidRelease:{build:481}}
  assert.equal(overviewCacheFor(snapshot,'A',101),snapshot)
  assert.equal(overviewCacheFor(snapshot,'B',101),null)
  assert.equal(overviewCacheFor(snapshot,'A',100+OVERVIEW_CACHE_MS),null)
  assert.equal(overviewCacheFor(snapshot,'A',99),null)
  assert.equal(overviewCacheFor(null,'A',101),null)
  assert.match(overview,/finally\{autoBusy.current=false;if\(mounted.current\)setAutoLoadedAt\(Date.now\(\)\)\}/)
  assert.doesNotMatch(overview,/rfq_overview_autoload_v1/)
})
