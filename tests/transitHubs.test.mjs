import test from 'node:test'
import assert from 'node:assert/strict'
import { MICROBUS_HUBS } from '../src/data/transit.js'
import { normalizeTransitHub, hubMatchesCity, hubMatchesSearch } from '../src/utils/transitHubs.js'
test('legacy lines and area stay visible/searchable without inventing a city or fare verification',()=>{
 const raw={hub:'موقف تجربة',area:'شمال الجيزة',lines:['الدقي والعجوزة','التحرير'],fare:'قديم'}
 const hub=normalizeTransitHub(raw,2)
 assert.deepEqual(hub.routes,raw.lines);assert.equal(hub.locationLabel,raw.area)
 assert.equal(hub.city,undefined);assert.equal(hub.fareVerifiedAt,undefined)
 assert.equal(hubMatchesCity(hub,'الجيزة'),true);assert.equal(hubMatchesSearch(hub,'العجوزة'),true)
 assert.equal(hubMatchesCity(hub,'القاهرة'),false)
 assert.deepEqual(raw.lines,['الدقي والعجوزة','التحرير'])
})
test('explicit city remains exact and existing routes take priority',()=>{
 const hub=normalizeTransitHub({id:'x',city:'القاهرة الجديدة',area:'شرق القاهرة',routes:['أ'],lines:['ب']})
 assert.equal(hubMatchesCity(hub,'القاهرة'),false);assert.equal(hubMatchesCity(hub,'الكل'),true)
 assert.deepEqual(hub.routes,['أ']);assert.equal(hubMatchesSearch(hub,'غير موجود'),false)
})
test('all 50 existing records normalize with unique UI keys and usable routes',()=>{
 const hubs=MICROBUS_HUBS.map(normalizeTransitHub)
 assert.equal(hubs.length,50);assert.equal(MICROBUS_HUBS.filter(x=>x.id).length,50)
 assert.equal(new Set(hubs.map(x=>x.uiKey)).size,50)
 assert.equal(hubs.every(h=>h.routes.length>0),true)
 const counts=new Map();hubs.forEach(h=>counts.set(h.hub,(counts.get(h.hub)||0)+1))
 assert.equal([...counts.values()].filter(n=>n>1).length,0)
})
