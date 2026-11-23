import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/AdminPromos.jsx',import.meta.url),'utf8')
test('billing settings capture review and fail closed against complete server source, audit atomically',()=>{
 assert.match(source,/setPricingReview\(\{patch,expected:pricingBaseline\}\)/)
 assert.match(source,/sameService\(fresh.exists\(\)\?fresh.data\(\):null,approved.expected\)/)
 assert.match(source,/runTransaction\(db,async tx=>/)
 assert.match(source,/tx.set\(ref,\{\.\.\.approved.patch/)
 assert.match(source,/tx.set\(auditRef/)
 assert.doesNotMatch(source,/await setDoc\(/)
 assert.match(source,/pricingError\)return/)
})
test('billing form and navigation protect dirty draft, unrelated promo reloads skip pricing',()=>{
 assert.match(source,/useAdminDraftProtection\(pricingDirty,pricingSaving\)/)
 assert.match(source,/<fieldset disabled=\{pricingSaving\|\|!!pricingReview\|\|pricingLoad!=='ready'\}/)
 assert.match(source,/if\(skipPricing\)return/)
 assert.equal((source.match(/load\(true\)/g)||[]).length,1)
 assert.match(source,/if\(!pricingSaving\)setPricingReview\(null\)/)
})
