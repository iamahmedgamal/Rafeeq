import test from 'node:test'
import assert from 'node:assert/strict'
import {productHistoryDate,publicProductDecision} from '../src/utils/productHistory.js'
import {readFileSync} from 'node:fs'
test('history handles ISO Timestamp Date absent invalid and throwing dates',()=>{
 for(const value of ['2026-11-01T12:00:00Z',new Date('2026-11-01'),{seconds:1793491200},{toDate:()=>new Date('2026-11-01')}])assert.equal(productHistoryDate(value),'2026-11-01')
 for(const value of [null,{},'wrong',3,new Date('bad'),{toDate(){throw Error('bad')}}])assert.equal(productHistoryDate(value),'')
})
test('public decision projects only expected visible fields and safe links',()=>{
 assert.deepEqual(publicProductDecision('a',{at:null,listed:true,classification:'bad',campaign:'old',campaignSource:'javascript:alert(1)',privateNote:'secret'}),{id:'a',at:'',classification:'unknown',campaign:'old',campaignSource:''})
 assert.equal(publicProductDecision('a',{campaignSource:'https://example.test/source'}).campaignSource,'https://example.test/source')
})
test('public history remains listed-only and identity paged with request fence',()=>{
 const s=readFileSync(new URL('../src/components/PublicProductHistory.jsx',import.meta.url),'utf8')
 for(const text of ["where('listed','==',true)",'orderBy(documentId())','startAfter(cursor)','limit(26)','slice(0,25)','request!==epoch.current','new Map','مش سجل المراجعة الخاص'])assert.ok(s.includes(text))
})
