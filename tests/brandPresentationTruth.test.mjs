import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { canonicalBrandKey, brandAliasesFor } from '../src/data/brandAliases.js'
import { brandPresentation, brandCardPresentation, brandReferenceMatches, findBrandReference } from '../src/utils/brandPresentation.js'
import { BOYCOTT_BRAND_REFERENCE } from '../src/data/boycottBrandReference.js'
import { BRAND_LOGOS } from '../src/data/brandLogos.js'

// Every old press-only row was reclassified on 2026-11-29, so the press-only rule is checked with a synthetic row.
const PRESS_ONLY = { brand: 'Press Only Test', tier: 'egypt-press-reported-list', checkedAt: '2026-01-01' }
test('brand spelling search works from Arabic and Latin identity in both directions', () => {
  for (const [latin, arabic] of [['McDonald’s', 'ماكدونالدز'], ['Coca-Cola','كوكا كولا'], ['Nestlé','نستله'], ['Microsoft','مايكروسوفت'], ['HP','إتش بي']]) {
    assert.equal(canonicalBrandKey(latin), canonicalBrandKey(arabic))
    assert.ok(brandReferenceMatches({brand:latin,company:latin},arabic))
    assert.ok(brandReferenceMatches({brand:arabic,company:arabic},latin))
    assert.ok(brandAliasesFor(arabic).length)
  }
  assert.equal(canonicalBrandKey('مَايْكْرُوسُوفْت'),canonicalBrandKey('Microsoft'))
  assert.ok(brandReferenceMatches(findBrandReference('Coca-Cola'),'كوكا'))
})
test('spelling aliases do not merge distinct brands, related brands or bare ambiguous names', () => {
  assert.equal(canonicalBrandKey('Disney+'),canonicalBrandKey('ديزني بلس'))
  assert.notEqual(canonicalBrandKey('Disney+'),canonicalBrandKey('Disney'))
  assert.notEqual(canonicalBrandKey('Chevron'),canonicalBrandKey('Caltex'))
  assert.notEqual(canonicalBrandKey('Chevron'),canonicalBrandKey('Texaco'))
  assert.notEqual(canonicalBrandKey('McDonalds'),canonicalBrandKey('ماك'))
  assert.notEqual(canonicalBrandKey('Johnson & Johnson'),canonicalBrandKey('جونسون'))
})
test('current attributed boycott, grassroots and pressure status preserve distinct source claims', () => {
  assert.equal(brandPresentation(findBrandReference('Intel')).tone,'boycott')
  assert.equal(brandPresentation(findBrandReference('Coca-Cola')).tone,'boycott') // parent rule (Ahmed 29/11/2026)
  assert.equal(brandPresentation(findBrandReference('Google')).tone,'pressure')
  assert.equal(brandPresentation(findBrandReference('Microsoft')).tone,'pressure')
  // Microsoft's tier is bds-pressure from BX498: the cited guide calls for pressure on Microsoft
  // "wherever possible when reasonable alternatives exist", which is a pressure call rather than a
  // complete boycott. The label must say pressure; the alternatives wording lives in the source text.
  assert.match(brandPresentation(findBrandReference('Microsoft')).en,/pressure|alternatives/)
  // Pinned to the fact, not the label: the row is about Disney. The old line asserted a sentence that
  // contained the company string only because main's company field was 'Disney'.
  assert.match(findBrandReference('ديزني بلس').company, /Disney/)
})
test('old press and no source never become a current boycott or no-boycott verdict', () => {
  assert.equal(brandPresentation(PRESS_ONLY).tone,'unknown')
  assert.equal(brandPresentation(null).tone,'unknown')
  // Re-pinned 2026-12-15: an unruled status prints no label at all, and it still never reaches the
  // clearance sentence a shopper reads as a no-boycott verdict.
  assert.equal(brandPresentation(null).en,'')
  assert.notEqual(brandPresentation(null).en,'Not on boycott lists')
  assert.equal(findBrandReference('unknown testing company'),null)
  const press = PRESS_ONLY
  assert.equal(brandPresentation(press).checkedAt,press.checkedAt)
  assert.equal(brandPresentation(findBrandReference('Intel')).checkedAt,findBrandReference('Intel').checkedAt)
})
test('logos exist locally, retain provenance and do not imply all artwork is CC0', () => {
  // 168 keys after the 2026-12-15 Muse import: 166 + the two brands that had no artwork at all.
  // Re-pinned 2026-12-20: the batch-2 and batch-3 imports took the registry to 396 keys, so an exact count would only
  // record today's number. What the line guards is that an import cannot silently drop what came before, so it stays a
  // floor at the Muse import's 168 and the provenance loop below still has to pass for every entry.
  assert.ok(Object.keys(BRAND_LOGOS).length >= 168, `registry shrank to ${Object.keys(BRAND_LOGOS).length} keys`)
  // Panda now carries first-party artwork from the Muse package; the key is still the canonical one.
  assert.ok(BRAND_LOGOS.panda?.src)
  assert.equal(canonicalBrandKey('جبنة باندا'),'panda')
  for (const logo of Object.values(BRAND_LOGOS)) {
    // A page-only entry documents the brand's official page and carries no artwork, so there is no file to open.
    if (logo.src) assert.ok(fs.existsSync(new URL('../public'+logo.src,import.meta.url)))
    assert.match(logo.source,/^https:\/\//)
    assert.ok(Object.hasOwn(logo,'license'))
    assert.ok(Object.hasOwn(logo,'guidelines'))
  }
  assert.match(fs.readFileSync(new URL('../src/data/brandLogos.js',import.meta.url),'utf8'),/rights.*may differ/)
})

test('new company artwork uses distinct verified source records', () => {
  for (const key of ['chevron','microsoft','axa','disneyplus']) {
    assert.ok(BRAND_LOGOS[key].source.startsWith('https://commons.wikimedia.org/wiki/File:'))
    assert.match(BRAND_LOGOS[key].license.type,/Public domain/)
    assert.equal(BRAND_LOGOS[key].license.restrictions,'trademarked')
  }
  // Re-pinned 2026-12-20: Chipsy used to be an official page with no artwork. It now carries chipsy.png, fetched
  // 2026-12-20 from Wikimedia Commons and verified by pixel, so the entry has a src and the file has to be on disk.
  assert.ok(BRAND_LOGOS.chipsy?.src)
  assert.ok(fs.existsSync(new URL('../public'+BRAND_LOGOS.chipsy.src,import.meta.url)))
})

test('card faces are short, red only for supported boycott, and preserve conditional and unknown distinctions', () => {
  for (const brand of ['Intel', 'Coca-Cola']) {
    assert.equal(brandCardPresentation(findBrandReference(brand)).ar,'مقاطعة')
    assert.equal(brandCardPresentation(findBrandReference(brand)).tone,'boycott')
  }
  for (const brand of ['Microsoft','Google']) assert.equal(brandCardPresentation(findBrandReference(brand)).ar,'مقاطعة')
  // Re-pinned 2026-12-15 on the owner's rule: a boycott line is yes or no with a source, never a form of
  // ignorance. An unruled row now carries no label at all on the card face, and it still never reaches the
  // clearance sentence, which a shopper reads as a no-boycott verdict.
  assert.equal(brandCardPresentation(PRESS_ONLY).ar,'')
  assert.notEqual(brandCardPresentation(PRESS_ONLY).ar,'لا توجد في قوائم المقاطعة')
  // A null row is the same answer: no label, never a clearance.
  assert.equal(brandCardPresentation(null).ar,'')
  assert.notEqual(brandCardPresentation(null).ar,'لا توجد في قوائم المقاطعة')
  assert.ok(!BOYCOTT_BRAND_REFERENCE.some(row => brandCardPresentation(row).tone==='nonboycott'))
})

test('verified family policy propagates only exact researched ownership chains',async()=>{
 const {currentProductClassification}=await import('../src/utils/products.js')
 for(const name of ['Sprite','Fanta']){
  const r=findBrandReference(name)
  assert.equal(r.tier,'us-parent-rule') // Coca-Cola parent row, US parent rule
  assert.equal(brandCardPresentation(r).tone,'boycott')
 }
 for(const name of ['PepsiCo','Pepsi','Chipsy','Lay’s']){
  const r=findBrandReference(name)
  assert.equal(r.tier,'rafeeq-verified-family-policy')
  assert.ok(r.relationship.source.startsWith('https://'))
  assert.equal(r.relationship.checkedAt,'2026-11-23')
  assert.equal(brandCardPresentation(r).tone,'boycott')
  assert.equal(currentProductClassification({brand:name,classification:'unknown'},{}),'listed')
 }
 for(const name of ['Nestlé','Nescafé','Monster','7UP','Sprite UK independent testing']){
  assert.notEqual(findBrandReference(name)?.tier,'rafeeq-verified-family-policy')
  assert.equal(currentProductClassification({brand:name,classification:'unknown'},{}),'unknown')
 }
})
