import test from 'node:test'
import assert from 'node:assert/strict'
import{nearestPlace,placeMapUrl,placePinVerified}from'../src/utils/placeDiscovery.js'
const raw={name:'LOCAL office',address:'LOCAL address',lat:30,lng:31}
// Decision (main, 9 Dec, item 21 of Ahmed's list): there is no text search in the map link any more.
// An office without an independently sourced, dated pin gets no map link at all - never a name search
// that sends the reader to a guess dressed up as directions.
test('legacy office coordinates or text evidence never imply verified routing pin',()=>{for(const r of [raw,{...raw,verifiedAt:'2026-11-23',sourceUrl:'https://example.test'},{...raw,coordinatesVerified:true}]){assert.equal(placePinVerified(r),false);assert.equal(placeMapUrl(r),null);assert.ok(!String(placeMapUrl(r)).includes('/maps/'))}})
test('verified directions require independently sourced valid nonfuture fresh coordinate evidence',()=>{const r={...raw,coordinatesVerified:true,coordinateSourceUrl:'https://example.test/pin',coordinateVerifiedAt:'2026-11-23'};assert(placePinVerified(r,Date.parse('2026-11-23T16:00:00+02:00')));assert.equal(placeMapUrl(r),'https://www.google.com/maps/dir/?api=1&destination=30,31');for(const patch of [{lat:null},{lat:91},{coordinateVerifiedAt:'2026-02-31'},{coordinateVerifiedAt:'2099-01-01'},{coordinateVerifiedAt:'2025-01-01'},{coordinateSourceUrl:'javascript:alert(1)'}])assert(!placePinVerified({...r,...patch},Date.parse('2026-11-23T16:00:00+02:00')))})
test('nearest office ignores invalid pins and reports straight-line kilometers only',()=>{const r=nearestPlace([{...raw,lat:null},{...raw,lat:31},{...raw,name:'closer'}],30,31);assert.equal(r.p.name,'closer');assert.equal(r.km,0);assert.equal(nearestPlace([{...raw,lat:null}],30,31),null)})
