import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../src/AdminPromos.jsx',import.meta.url),'utf8')
test('billing settings capture review, and the price of record is written by the server for the owner',()=>{
 assert.match(source,/setPricingReview\(\{patch,expected:pricingBaseline,reason\}\)/)
 assert.match(source,/action:'admin_update_pricing',patch:approved\.patch,expected:approved\.expected,reason:approved\.reason/)
 assert.doesNotMatch(source,/runTransaction\(/)
 assert.doesNotMatch(source,/await setDoc\(/)
 assert.match(source,/pricingError\)return/)
 // The same document is the price a receipt is checked against, so no client may write it.
 const rules=fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')
 // 24 Dec 2026: the settings write rule is an allowlist, so "no client may write it" means pricing is not on it.
 const allow=rules.split('\n').find(line=>line.includes('allow write: if id in ['))
 assert.ok(allow&&!allow.includes("'pricing'"))
 const api=fs.readFileSync(new URL('../api/promo.js',import.meta.url),'utf8')
 const block=api.slice(api.indexOf("if (action === 'admin_update_pricing')"),api.indexOf("if (action === 'admin_update_code_status')"))
 assert.ok(block.length>0,'the pricing action must exist')
 assert.match(block,/staff\.role !== 'owner'/)
 assert.match(block,/pricingMovedSinceRead\(cur, req\.body\?\.expected, patch\)/)
 // A save that moves an amount has to say why, in five characters or more, and the reason goes into the audit row.
 assert.match(block,/amountsMoved && reason\.length < 5/)
 assert.match(block,/action: 'pricing_update', target: 'settings\/pricing', by: staff\.email, reason, changes: auditFields/)
 assert.equal((block.match(/partialUpdateWrite\(/g)||[]).length,3,'price, public support-links projection and audit row are one commit')
 assert.match(block,/settings\/supportLinks.*supportLinksProjection\(patch, nowIso\)/)
 assert.ok(block.indexOf('settings/pricing')<block.indexOf(':commit'))
})

test('billing form and navigation protect dirty draft, unrelated promo reloads skip pricing',()=>{
 assert.match(source,/useAdminDraftProtection\(pricingDirty,pricingSaving\)/)
 assert.match(source,/<fieldset disabled=\{pricingSaving\|\|!!pricingReview\|\|pricingLoad!=='ready'\}/)
 // 24 Dec 2026: the pricing reader also skips when the member cannot manage pricing at all, so an inventory reload by
 // someone with only the payments permission does not ask for settings/pricing (independent review, items 1 and 3).
 // What this guards is unchanged: reloading the codes does not reload the price form under a dirty draft.
 assert.match(source,/if\(skipPricing\|\|!managePricing\)return/)
 assert.ok((source.match(/load\(true\)/g)||[]).length>=3)
 assert.match(source,/if\(!pricingSaving\)setPricingReview\(null\)/)
})
