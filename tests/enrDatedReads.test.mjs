import test from 'node:test';import assert from 'node:assert/strict';import{ENR_DATED_READS as data}from'../src/data/enrDatedReads.js';
test('dated ENR observations bind route, class and travel day rather than permanent fares',()=>{
 assert.deepEqual(Object.keys(data.dates),['2026-11-23','2026-11-24']);assert.equal(data.readOn,'2026-11-22');let count=0;
 for(const[date,groups]of Object.entries(data.dates))for(const[route,rows]of Object.entries(groups)){
  assert(route.split('->').every(s=>data.stations[s]));const seen=new Set();
  for(const row of rows){count++;assert(row.dep.startsWith(date));assert(Date.parse(row.arr)>Date.parse(row.dep));assert(!seen.has(row.no+row.dep));seen.add(row.no+row.dep);assert(row.fares.every(([label,value])=>label&&value>0));}
 }
 assert.equal(count,451);assert.equal(data.dates['2026-11-23']['CAIRO->ALEXANDRIA'].length,29);assert.equal(data.dates['2026-11-24']['CAIRO->ALEXANDRIA'].length,36);
});
test('specific corrected quotes preserve both classes and next-day arrival',()=>{
 const talgo=data.dates['2026-11-23']['CAIRO->ASWAN'].find(x=>x.no==='2030');assert.deepEqual(talgo.fares,[['AC 1',1000],['AC 2',750]]);assert(talgo.arr.startsWith('2026-11-24'));
 const delta=data.dates['2026-11-23']['CAIRO->EL-MNSOURA'].find(x=>x.no==='965');assert.deepEqual(delta.fares,[['AC 2',120]]);assert.equal(delta.dep.slice(11,16),'07:15');
});
test('965 source stops exclude Zagazig and do not invent per-stop times',()=>{
 const stops=data.stopLists23['965|CAIRO->EL-MNSOURA'];assert(!stops.route.includes('EL-ZQAZYQ'));assert(stops.route.includes('TALHA'));assert.equal(stops.fromDate,'2026-11-23T07:15:00.000+02:00');assert(!stops.stopTimes);
});
