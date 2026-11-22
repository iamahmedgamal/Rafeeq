import test from 'node:test'
import assert from 'node:assert/strict'
import { validateAppContentPublication, normalizeAppContent } from '../src/utils/appContent.js'
const row=(variantId='one')=>({kind:'variants',serviceId:'synthetic',variantId,patch:{name:'Synthetic reference'},sourceUrl:'https://example.test/source',sourceDate:'2026-11-22'})
const doc=items=>({schemaVersion:1,items})
test('strict app-content publication retains valid rows and permits an explicit empty baseline',()=>{
 assert.deepEqual(validateAppContentPublication(doc([row()])),doc([row()]))
 assert.deepEqual(validateAppContentPublication(doc([])),doc([]))
})
test('app-content publication rejects oversized, partially invalid and duplicate documents without silent cleanup',()=>{
 assert.equal(validateAppContentPublication(doc(Array.from({length:501},(_,i)=>row('v'+i)))),null)
 assert.equal(validateAppContentPublication(doc([row(),{...row('two'),sourceDate:'2026-02-31'}])),null)
 assert.equal(validateAppContentPublication(doc([row(),row()])),null)
 assert.equal(validateAppContentPublication(doc([row(),{...row('two'),patch:{fee:10}}])),null)
 assert.equal(normalizeAppContent(doc([row(),{invalid:true}])).items.length,1)
})
test('publication rejects coercive identifiers, hidden fields and credentials in publicly visible sources',()=>{
 assert.equal(validateAppContentPublication(doc([{...row(),variantId:123}])),null)
 assert.equal(validateAppContentPublication(doc([{...row(),extra:'not published'}])),null)
 assert.equal(validateAppContentPublication({...doc([row()]),extra:'not published'}),null)
 assert.equal(validateAppContentPublication(doc([{...row(),sourceUrl:'https://user:secret@example.test/source'}])),null)
})
test('publication validation does not mutate caller documents or merge different targets',()=>{
 const value=doc([row('one'),row('two')]),before=structuredClone(value)
 const result=validateAppContentPublication(value)
 assert.deepEqual(value,before);assert.equal(result.items.length,2)
 assert.notEqual(result.items[0],value.items[0]);assert.notEqual(result.items[0].patch,value.items[0].patch)
})
test('publication rejects a document too large for a safe Firestore snapshot',()=>{
 const value=doc(Array.from({length:80},(_,i)=>({...row('row'+i),patch:{docs:Array.from({length:20},()=> 'س'.repeat(590))}})))
 assert.equal(validateAppContentPublication(value),null)
 assert.equal(validateAppContentPublication(doc([{...row(),sourceUrl:'https://example.test/'+ 'a'.repeat(2100)}])),null)
})
test('publication requires own fields and cannot publish inherited documents or patches',()=>{
 assert.equal(validateAppContentPublication(Object.create(doc([]))),null)
 assert.equal(validateAppContentPublication(doc([Object.create(row())])),null)
 assert.equal(validateAppContentPublication(doc([{...row(),patch:Object.create({note:'Inherited'})}])),null)
})
test('publication rejects unknown patch keys that collide with Object prototype names',()=>{
 for(const field of ['toString','constructor','__proto__','valueOf'])assert.equal(validateAppContentPublication(doc([{...row(),patch:{...row().patch,[field]:'hidden'}}])),null)
})
