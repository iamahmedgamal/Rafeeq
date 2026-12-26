import test from 'node:test'
import assert from 'node:assert/strict'
import { syncDayCopies, syncBusOpeningHeader } from '../scripts/dayRecords.mjs'
import { prunePastDays, refreshIndexNotes } from '../scripts/transport-fetch.mjs'

const TODAY = '2026-12-26', NEXT = '2026-12-27', OLD = '2026-12-25'
const set = (day, read, total) => ({travelDate: day, fetchedAt: read, fetchedFrom: read, fetchedTo: read, total, rows: total, origins: []})
const make = () => ({meta: {busesBaseline:{day:NEXT,rows:100},sets:{buses:{travelDate:OLD,fetchedAt:OLD}}}, buses:{dates:[OLD,TODAY,NEXT],sets:{[OLD]:set(OLD,'2026-12-24',200),[TODAY]:set(TODAY,OLD,20),[NEXT]:set(NEXT,TODAY,100)}}})
function assertToday(index) {
  assert.equal(index.meta.travelDateBuses,TODAY)
  assert.equal(index.meta.sets.buses.travelDate,TODAY)
  assert.equal(index.meta.sets.buses.fetchedAt,OLD)
  assert.equal(index.meta.fetchedAtBuses,OLD)
  assert.equal(index.meta.busesBaseline.day,NEXT)
}
test('header/scalar stay aligned even when the baseline and widest held days differ',()=>{
  const index=make(); refreshIndexNotes(index,TODAY); assertToday(index)
  prunePastDays(index,TODAY); assertToday(index); assert.equal(index.buses.sets[OLD],undefined)
  syncDayCopies(index); syncBusOpeningHeader(index,TODAY); assertToday(index)
})
test('after pruning past all held days, clear header and scalar rather than relabel stale data',()=>{
  const index=make(); prunePastDays(index,'2026-12-28');
  assert.equal(index.meta.travelDateBuses,''); assert.equal(index.meta.sets.buses.travelDate,''); assert.equal(index.meta.fetchedAtBuses,'')
})
test('no today: newest held day with missing read timestamp is not stamped from another day',()=>{
  const index=make(); delete index.buses.sets[NEXT].fetchedAt
  syncBusOpeningHeader(index,'2026-12-28'); assert.equal(index.meta.travelDateBuses,NEXT); assert.equal(index.meta.fetchedAtBuses,'')
})
