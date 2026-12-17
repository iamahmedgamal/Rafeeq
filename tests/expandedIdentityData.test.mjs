import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { productBarcode } from '../src/utils/products.js'
import { FIRST_PARTY_BRAND_LOGOS } from '../src/data/brandLogosFirstParty.js'
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8')
const rows=JSON.parse(read('src/data/productsOpenFoodFacts.json'))
// Rows the catalog deliberately dropped after the 22 November extract, each with its reason above.
const REMOVED_FROM_CATALOG=['00000029597338'] // WAITROSE Chipotle Salsa, verifiedAt 2026-11-22
test('expanded extract retains exact counts, valid source codes and no added country claims',()=>{
 assert.equal(rows.length,2561)
 assert.equal(rows.filter(r=>r.verifiedAt==='2026-12-01').length,14)
 assert.equal(rows.filter(r=>r.verifiedAt==='2026-11-21').length,898)
 // 17 December 2026 - the Waitrose row left the catalog with a source (Waitrose is not sold in Egypt: the Spinneys
 // Egypt brand page carries no Waitrose and there is no Egyptian listing). 1648 -> 1647.
 assert.equal(rows.filter(r=>r.verifiedAt==='2026-11-22').length,1647)
 for(const r of rows){assert.equal(productBarcode(new URL(r.source).pathname.split('/')[2]),r.gtin);assert.equal(r.origin,'');assert.equal(r.manufacture,'');assert.equal(r.ownership,'')}
 const metadata=JSON.parse(read('open-data-archive/EXTRACTION_2026_11_22.json'))
 assert.equal(metadata.heldRows.length,8);assert.match(metadata.selection.recordLevelCountryTags,/not independently verified/)
 // The archive is a historical extract of 22 November and is never edited to match today's catalog. The catalog has to
 // equal the archive minus the rows named here, and nothing else: a number printed in two places loses one of them.
 const archiveRows=JSON.parse(read('open-data-archive/egypt-products-open-food-facts.json'))
 const dropped=new Set(REMOVED_FROM_CATALOG)
 const expected=archiveRows.filter(r=>!dropped.has(r.gtin))
 assert.deepEqual(rows.filter(r=>dropped.has(r.gtin)),[])
 assert.deepEqual(rows.map(r=>r.gtin),expected.map(r=>r.gtin))
})
test('new logos retain hashes and separate first-party provenance from a license grant',()=>{
 assert.equal(Object.keys(FIRST_PARTY_BRAND_LOGOS).length,24)
 for(const logo of Object.values(FIRST_PARTY_BRAND_LOGOS)){assert.equal(logo.provenance,'first-party');assert.match(logo.license.type,/no separate reuse license supplied/);assert.match(logo.originalSha256,/^[a-f0-9]{64}$/);assert.match(logo.displaySha256,/^[a-f0-9]{64}$/)}
 for(const key of ['papajohns','omo','nescafe','cadbury','hardees','loreal'])assert.notEqual(FIRST_PARTY_BRAND_LOGOS[key].background,'#ffffff')
 for(const key of ['zest','americana'])assert.equal(FIRST_PARTY_BRAND_LOGOS[key],undefined)
})
