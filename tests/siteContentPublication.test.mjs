import test from 'node:test'
import assert from 'node:assert/strict'
import { validateSiteContentPublication as validate, SITE_LIMITS } from '../src/utils/siteContent.js'
const empty=()=>({schemaVersion:1,features:{},trainNotes:{}})
const note=()=>({note:'Synthetic source note',reviewedAt:'2026-11-22',source:'https://example.test/train'})
test('site publication accepts valid canonical content and normalizes only deliberate empty copy fields',()=>{
 assert.deepEqual(validate(empty()),empty())
 const v=validate({...empty(),features:{services:{title:' New ',body:'',titleEn:'New',bodyEn:'',reviewedAt:'2026-12-06',reviewedBy:'owner@rafeeq.test'}},trainNotes:{965:note()}})
 assert.equal(v.features.services.title,'New');assert.equal(v.trainNotes[965].note,note().note)
 assert.deepEqual(validate({...empty(),features:{services:{title:'   ',reviewedAt:'2026-12-06',reviewedBy:'owner@rafeeq.test'}}}),empty())
})
test('legacy site reads may omit maps and schema, but cannot discard malformed old fields or rows',()=>{
 assert.deepEqual(validate({},true),empty())
 assert.equal(validate({features:null},true),null)
 assert.equal(validate({features:{services:{title:'<b>old</b>'}}},true),null)
 assert.equal(validate({trainNotes:{965:{note:'Incomplete'}}},true),null)
 assert.equal(validate({unknown:'old'},true),null)
 assert.equal(validate({features:{missing:{title:'Hidden'}}},true),null)
 assert.equal(validate({features:{services:{extra:'Hidden'}}},true),null)
})
test('site replacement schema and map types are explicit and cannot use inherited data',()=>{
 for(const v of [{features:{},trainNotes:{}},{...empty(),features:[]},{...empty(),trainNotes:[]},Object.create(empty()),{...empty(),features:{services:Object.create({title:'Inherited',reviewedAt:'2026-12-06',reviewedBy:'owner@rafeeq.test'})}}])assert.equal(validate(v),null)
 for(const key of ['__proto__','constructor','toString'])assert.equal(validate({...empty(),features:{services:{title:'Good',reviewedAt:'2026-12-06',reviewedBy:'owner@rafeeq.test',[key]:'Hidden'}}}),null)
})
test('train publication rejects partial invalid batches, over-cap maps and malformed dates or sources',()=>{
 for(const row of [{...note(),reviewedAt:'2026-02-31'},{...note(),source:'http://example.test'},{...note(),source:'https://user:pass@example.test'},{...note(),source:'https://example.test/'+ 'x'.repeat(2048)},{...note(),note:''},{...note(),fee:12},{...note(),source:undefined}])assert.equal(validate({...empty(),trainNotes:{965:row}}),null)
 assert.equal(validate({...empty(),trainNotes:{'bad number':note()}}),null)
 assert.equal(validate({...empty(),trainNotes:Object.fromEntries(Array.from({length:SITE_LIMITS.trains+1},(_,i)=>[String(i),note()]))}),null)
 assert.equal(validate({...empty(),features:{services:{title:'x'.repeat(SITE_LIMITS.title+1),reviewedAt:'2026-12-06',reviewedBy:'owner@rafeeq.test'}}}),null)
})
