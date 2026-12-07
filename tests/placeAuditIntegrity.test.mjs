import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizePlace,validatePlaceRecord,getPlaceFreshness,haversineKm,detectDuplicatePlaces} from '../src/utils/placesSchema.js'
import {runDeterministicWatchdog} from '../src/utils/automationCatalog.js'
test('normalized and raw coordinate schemas validate equally without marking missing fields zero/fresh',()=>{
 const raw={id:'fixture',name:'Fictional place',lat:30,lng:31},normalized=normalizePlace(raw)
 assert.deepEqual(validatePlaceRecord(normalized),validatePlaceRecord(raw));assert.equal(validatePlaceRecord(normalized).valid,true)
 const absent=normalizePlace({name:'Missing coordinate fixture',lat:null,lng:''});assert.equal(absent.latitude,null);assert.equal(absent.longitude,null);assert.equal(absent.lastUpdatedAt,null);assert.equal(getPlaceFreshness(absent).status,'unverified');assert.equal(validatePlaceRecord(absent).valid,false)
 assert.equal(haversineKm(null,null,30,31),null);assert.equal(haversineKm('',31,30,31),null)
 assert.deepEqual(detectDuplicatePlaces([{name:'Fictional A record',lat:null,lng:null},{name:'Fictional B record',lat:null,lng:null}]),[])
})
test('local watchdog does not call every valid normalized place invalid due to coordinate alias mismatch',()=>{
 const report=runDeterministicWatchdog();assert.ok(report.summary.totalPlaces>100);assert.ok(report.summary.invalidPlaces<report.summary.totalPlaces);assert.equal(report.summary.invalidPlaces,0);assert.match(report.summary.note,/بنية محلي/)
})

import {summarizeServiceFreshness} from '../api/automation.js'
test('server watchdog preserves missing, malformed and old service verification dates without inventing a shared date',()=>{
 assert.deepEqual(summarizeServiceFreshness([{}, {verifiedAt:'invalid'}, {verifiedAt:'2025-01-01'}, {verifiedAt:'2026-11-20'}],new Date('2026-11-24T00:00:00Z')),{staleServicesCount:1,unverifiedServicesCount:2})
})

test('normalizePlace preserves documented opening-hours omissions through admin edits',()=>{const row=normalizePlace({id:'omission',name:'Fictional place',lat:30,lng:31,hoursStatus:'not-published',hoursSource:'https://example.test/hours',hoursCheckedAt:'2026-12-07',hoursOmissionNote:'General hours only'});assert.equal(row.hoursOmissionNote,'General hours only');assert.equal(row.hoursStatus,'not-published');assert.equal(row.hoursSource,'https://example.test/hours');assert.equal(row.hoursCheckedAt,'2026-12-07')})
