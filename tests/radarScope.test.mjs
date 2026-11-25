import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {radarPageResult,mergeRadarPage} from '../src/admin/radarPages.js'
test('radar page authentic ids override embedded data and explicit lookahead retained',()=>{
 const docs=Array.from({length:44},(_,i)=>({id:'actual-'+i,data:()=>({id:'embedded'})})),page=radarPageResult(docs,40)
 assert.equal(page.rows.length,40);assert.equal(page.more,true);assert.equal(page.rows[0].id,'actual-0');assert.equal(page.cursor,docs[39]);assert.equal(mergeRadarPage(page.rows,[{id:'actual-0',updated:true}],true).length,40)
})
test('all radar histories have explicit all-identity scope and exact retry without automatic scanning',()=>{
 const source=fs.readFileSync(new URL('../src/AdminRadar.jsx',import.meta.url),'utf8');assert.match(source,/scope==='all'\?\[orderBy\(documentId\(\),'asc'\)\]/);assert.match(source,/pageRetries.current\[name\]=\{append,scope\}/);assert.match(source,/loadPage\(name,retry\?\.append\|\|false,retry\?\.scope\|\|'dated'\)/);assert.match(source,/generation!==pageGeneration.current/)
})
