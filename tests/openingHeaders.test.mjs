import test from 'node:test'
import assert from 'node:assert/strict'
import { alignOpeningHeaders } from '../scripts/openingHeaders.mjs'

// 26 Dec 2026: this file lived in scripts/, and `npm test` is `node --test tests/*.test.mjs` (package.json), so the
// seven tests below never ran in the suite or in CI - a guard nobody executed. Moved here unchanged.

const D1 = '2026-12-25', D2 = '2026-12-26'
const clone = x => JSON.parse(JSON.stringify(x))
const bus = (day, fetchedAt, total) => ({travelDate: day, fetchedAt, fetchedFrom: fetchedAt, fetchedTo: fetchedAt, total, origins: [{file: 'bus-'+day+'.json', rows: total, sha256: 'a'.repeat(64)}]})
const train = (day, fetchedAt, rows) => ({travelDate: day, fetchedAt, fetchedFrom: fetchedAt, fetchedTo: fetchedAt, fetchedAtIso: fetchedAt+'T01:00:00Z', rows, files: [{name:'train-'+day+'.json',originAr:'Station', rows, sha256:'b'.repeat(64)}]})
const busDates = {[D1]: bus(D1,'2026-12-24',670),[D2]: bus(D2,'2026-12-25',839)}
const trainDates = {[D1]:train(D1,'2026-12-24',19591),[D2]:train(D2,'2026-12-25',19879)}
const fixture = () => clone({
 meta:{travelDateBuses:D2,travelDateTrains:D2,sets:{buses:{travelDate:D1,fetchedAt:'2026-12-24'},trains:{travelDate:D1,fetchedAt:'2026-12-24'},busesByDate:busDates,trainsByDate:trainDates},busesBaseline:{day:D2,rows:839}},
 buses:{dates:[D1,D2],sets:busDates,total:1509},trains:{dates:[D1,D2],sets:trainDates,total:39470,origins:[{file:'train-'+D1+'.json', rows:19591,sha256:'b'.repeat(64)}]}
})
const records = x => JSON.stringify([x.buses.sets,x.meta.sets.busesByDate,x.trains.sets,x.meta.sets.trainsByDate,x.meta.busesBaseline,x.buses.total,x.trains.total])
test('midnight aligns both opening headers to their own held set and train files',()=>{
 const x=fixture(); const saved=records(x)
 alignOpeningHeaders(x)
 assert.equal(x.meta.sets.buses.travelDate,D2)
 assert.equal(x.meta.sets.trains.travelDate,D2)
 assert.equal(x.meta.sets.buses.fetchedAt,'2026-12-25')
 assert.equal(x.meta.sets.trains.fetchedAt,'2026-12-25')
 assert.deepEqual(x.trains.origins,[{origin:'Station',file:'train-'+D2+'.json',rows:19879,sha256:'b'.repeat(64)}])
 assert.equal(records(x),saved)
})
test('before midnight opening day is not the wider or baseline day',()=>{
 const x=fixture(); x.meta.travelDateBuses=D1; x.meta.travelDateTrains=D1
 alignOpeningHeaders(x)
 assert.equal(x.meta.sets.buses.travelDate,D1)
 assert.equal(x.meta.sets.trains.travelDate,D1)
 assert.equal(x.meta.busesBaseline.day,D2)
 assert.equal(x.trains.origins[0].file,'train-'+D1+'.json')
})
test('already aligned index is idempotent',()=>{
 const x=fixture(); alignOpeningHeaders(x); const before=JSON.stringify(x)
 alignOpeningHeaders(x); assert.equal(JSON.stringify(x),before)
})
test('missing selected day refuses instead of inventing header',()=>{
 const x=fixture(); x.meta.travelDateBuses='2026-12-27'
 const before=JSON.stringify(x); assert.throws(()=>alignOpeningHeaders(x),/no verified held set/); assert.equal(JSON.stringify(x),before)
})
test('missing train files refuses without writing bus header',()=>{
 const x=fixture(); x.meta.sets.trainsByDate[D2].files=[]
 const before=JSON.stringify(x); assert.throws(()=>alignOpeningHeaders(x),/no verified held set\/files/); assert.equal(JSON.stringify(x),before)
})
test('wrong embedded date refuses instead of mislabelling rows',()=>{
 const x=fixture(); x.meta.sets.trainsByDate[D2].travelDate=D1
 assert.throws(()=>alignOpeningHeaders(x),/no verified held set\/files/)
})
test('independent held dates remain honest if the other mode has no matching day',()=>{
 const x=fixture(); x.meta.travelDateTrains=D1
 alignOpeningHeaders(x); assert.equal(x.meta.sets.buses.travelDate,D2); assert.equal(x.meta.sets.trains.travelDate,D1); assert.equal(x.trains.origins[0].file,'train-'+D1+'.json')
})
