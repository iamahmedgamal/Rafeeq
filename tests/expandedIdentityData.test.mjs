import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { productBarcode } from '../src/utils/products.js'
import { FIRST_PARTY_BRAND_LOGOS } from '../src/data/brandLogosFirstParty.js'
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8')
const rows=JSON.parse(read('src/data/productsOpenFoodFacts.json'))
test('expanded extract retains exact counts, valid source codes and no added country claims',()=>{
 assert.equal(rows.length,2563)
 assert.equal(rows.filter(r=>r.verifiedAt==='2026-12-01').length,14)
 assert.equal(rows.filter(r=>r.verifiedAt==='2026-11-21').length,898)
 assert.equal(rows.filter(r=>r.verifiedAt==='2026-11-22').length,1649)
 for(const r of rows){assert.equal(productBarcode(new URL(r.source).pathname.split('/')[2]),r.gtin);assert.equal(r.origin,'');assert.equal(r.manufacture,'');assert.equal(r.ownership,'')}
 const metadata=JSON.parse(read('open-data-archive/EXTRACTION_2026_11_22.json'))
 assert.equal(metadata.heldRows.length,8);assert.match(metadata.selection.recordLevelCountryTags,/not independently verified/)
 assert.equal(read('src/data/productsOpenFoodFacts.json'),read('open-data-archive/egypt-products-open-food-facts.json'))
})
test('new logos retain hashes and separate first-party provenance from a license grant',()=>{
 assert.equal(Object.keys(FIRST_PARTY_BRAND_LOGOS).length,24)
 for(const logo of Object.values(FIRST_PARTY_BRAND_LOGOS)){assert.equal(logo.provenance,'first-party');assert.match(logo.license.type,/no separate reuse license supplied/);assert.match(logo.originalSha256,/^[a-f0-9]{64}$/);assert.match(logo.displaySha256,/^[a-f0-9]{64}$/)}
 for(const key of ['papajohns','omo','nescafe','cadbury','hardees','loreal'])assert.notEqual(FIRST_PARTY_BRAND_LOGOS[key].background,'#ffffff')
 for(const key of ['zest','americana'])assert.equal(FIRST_PARTY_BRAND_LOGOS[key],undefined)
})
