import test from 'node:test'
import assert from 'node:assert/strict'
import { metroRouteLegs } from '../src/utils/metroPresentation.js'
import { solveMetroRoute } from '../src/data/transit.js'
test('metro timeline preserves exact solver stations and transfer boundaries',()=>{
  const route=solveMetroRoute('حلوان','عدلي منصور'),legs=metroRouteLegs(route)
  assert.ok(legs.length>1)
  for(let i=1;i<legs.length;i++)assert.equal(legs[i-1].stations.at(-1),legs[i].stations[0])
  assert.deepEqual(legs.flatMap((leg,i)=>i?leg.stations.slice(1):leg.stations),route.steps.map(s=>s.station))
  assert.equal(legs.length-1,route.interchanges.length)
})
test('direct metro timeline is one leg, without an invented transfer',()=>{
  const route=solveMetroRoute('السادات','الشهداء'),legs=metroRouteLegs(route)
  assert.equal(legs.length,1);assert.equal(legs[0].stations[0],route.from);assert.equal(legs[0].stations.at(-1),route.to)
  assert.equal(route.interchanges.length,0)
})
test('metro presentation does not mutate solver fares or route data',()=>{
  const route=solveMetroRoute('المنيب','عدلي منصور'),before=JSON.stringify(route)
  metroRouteLegs(route);assert.equal(JSON.stringify(route),before)
  assert.deepEqual(metroRouteLegs(null),[])
})
