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
test('every existing record normalizes with a unique UI key and usable routes',()=>{
 const hubs=MICROBUS_HUBS.map(normalizeTransitHub)
 // The record count is measured, not pinned: hubs are added as governorate documents arrive, and a
 // hardcoded 50 here fails for the right reason and blocks the work. The floor is the count before
 // the Zagazig directory split one merged row into eight terminals, so a record can never vanish.
 const n=hubs.length
 console.log(`normalized hubs: ${n}`)
 assert.ok(n>=50,`hub count dropped to ${n}`)
 assert.equal(MICROBUS_HUBS.filter(x=>x.id).length,n)
 assert.equal(new Set(hubs.map(x=>x.uiKey)).size,n)
 assert.equal(hubs.every(h=>h.routes.length>0),true)
 // Two centres can each have a terminal called «موقف القاهرة»; the identity is centre + name,
 // so uniqueness is asserted on that pair rather than on the name alone.
 const counts=new Map();hubs.forEach(h=>{const k=`${h.centre||''}|${h.hub}`;counts.set(k,(counts.get(k)||0)+1)})
 assert.equal([...counts.values()].filter(n=>n>1).length,0)
})
