import test from 'node:test'
import assert from 'node:assert/strict'
import {validCatalogPreview,validCatalogHistory} from '../src/admin/catalogImportState.js'
const record={index:0,status:'new',id:'local',value:{name:'LOCAL'},previous:{}}
test('catalog preview fails closed for malformed success and missing recoverable batch',()=>{const r={ok:true,batchId:'batch',rows:[record],review:{kind:'transit',stage:'review',at:'2026-11-23T00:00:00Z',entries:[record]}};assert(validCatalogPreview(r));for(const patch of [{rows:null},{rows:[{...record,value:null}]},{rows:[{...record,status:'unknown'}]},{rows:[{...record,index:-1}]},{batchId:''}])assert(!validCatalogPreview({...r,...patch}));assert(validCatalogPreview({ok:true,batchId:'',rows:[{index:0,status:'invalid'}]}))})
test('catalog history only accepts same-kind valid recoverable stages and records',()=>{const r={id:'batch',kind:'transit',at:'2026-11-23T00:00:00Z',stage:'review',entries:[record]};assert(validCatalogHistory(r,'transit'));for(const patch of [{kind:'schools'},{stage:'unknown'},{at:'bad'},{entries:null},{entries:[{...record,value:null}]}])assert(!validCatalogHistory({...r,...patch},'transit'))})
