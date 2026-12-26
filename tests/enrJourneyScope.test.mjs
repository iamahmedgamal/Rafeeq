import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { enrJourneyKey, enrTripKey, createEnrRequestGuard } from '../src/utils/enrJourneyScope.js'

const train = {no:'2007', departIso:'2026-12-27T04:35:00+02:00'}
test('same departure and train number cannot reuse seats/stops for another segment or date', () => {
  const a = enrJourneyKey('Cairo','Alexandria','2026-12-27')
  const b = enrJourneyKey('Cairo','Giza','2026-12-27')
  const c = enrJourneyKey('Alexandria','Cairo','2026-12-27')
  const d = enrJourneyKey('Cairo','Alexandria','2026-12-28')
  assert.equal(new Set([a,b,c,d].map(j => enrTripKey(j,train))).size,4)
  assert.equal(enrTripKey(a,train),enrTripKey(a,{...train}))
})
test('slow former route and per-trip responses cannot win against newer search', async () => {
  const guard=createEnrRequestGuard()
  let oldDone,newDone; const oldResult=new Promise(r=>{oldDone=r}), newResult=new Promise(r=>{newDone=r})
  let visible=null; const old=guard.begin(); const oldStops=guard.snapshot()
  const a=oldResult.then(v=>{ if(guard.accepts(old)) visible=v })
  guard.invalidate();const fresh=guard.begin()
  const b=newResult.then(v=>{ if(guard.accepts(fresh)) visible=v })
  newDone('new');await b;oldDone('old');await a
  assert.equal(visible,'new');assert.equal(guard.accepts(oldStops),false)
  const seat=guard.snapshot();guard.invalidate();assert.equal(guard.accepts(seat),false)
})
test('UI scopes board, modal, per-trip keys, timetable date and every async reply', () => {
  const src=readFileSync(new URL('../src/components/EnrDayBoard.jsx',import.meta.url),'utf8')
  assert.match(src,/resultState\?\.journeyKey === journeyKey/)
  assert.match(src,/stopsSelection\?\.journeyKey === journeyKey/)
  assert.match(src,/timetableState\?\.date === date/)
  assert.equal((src.match(/enrTripKey\(journeyKey,/g)||[]).length,3)
  assert.equal((src.match(/if \(!requests\.current\.accepts\(mine\)\) return/g)||[]).length,3)
  assert.match(src,/return \(\) => \{ requests\.current\.invalidate\(\) \}/)
  assert.match(src,/clearBoard = \(\) => \{ requests\.current\.invalidate\(\)/)
})
