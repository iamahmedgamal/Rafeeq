import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { productBarcode } from '../src/utils/products.js'
import { FIRST_PARTY_BRAND_LOGOS } from '../src/data/brandLogosFirstParty.js'
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8')
const rows=JSON.parse(read('src/data/productsOpenFoodFacts.json'))
// Rows the catalog deliberately dropped after the 22 November extract, each with its reason above.
const REMOVED_FROM_CATALOG=['00000029597338'] // WAITROSE Chipotle Salsa, verifiedAt 2026-11-22
// 20 December 2026: this test pinned four counts - 2561 rows and 898/1647/14 per reading day. Every verdict batch that
// retired a row (the 120 flavour rows, the brandless pass, BX736/BX741...) turned it red, and the answer each time was to
// edit the number. A count kept by hand beside data that moves is the defect, not the guard: the numbers below are read
// from the files on every run, and what is asserted about the rows is asserted about every row (Ahmed, 20 Dec 2026).
test('expanded extract keeps a valid barcode and no country claims on every row, and a reading day that is a date',()=>{
 assert.ok(rows.length > 0, 'the catalogue is empty')
 for(const r of rows) assert.match(String(r.verifiedAt||''), /^20\d\d-\d\d-\d\d$/, 'every row carries a reading day: ' + r.gtin)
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
