import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { canonicalBrandKey, brandAliasesFor } from '../src/data/brandAliases.js'
import { brandPresentation, brandCardPresentation, brandReferenceMatches, findBrandReference } from '../src/utils/brandPresentation.js'
import { BOYCOTT_BRAND_REFERENCE } from '../src/data/boycottBrandReference.js'
import { BRAND_LOGOS } from '../src/data/brandLogos.js'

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
  assert.match(brandPresentation(findBrandReference('Coca-Cola')).en,/supported/)
  assert.equal(brandPresentation(findBrandReference('Google')).tone,'pressure')
  assert.equal(brandPresentation(findBrandReference('Microsoft')).tone,'pressure')
  assert.match(brandPresentation(findBrandReference('Microsoft')).en,/alternatives/)
  assert.ok(brandPresentation(findBrandReference('ديزني بلس')).reason[0].includes('Disney'))
})
test('old press and no source never become a current boycott or no-boycott verdict', () => {
  assert.equal(brandPresentation(findBrandReference('Nestlé')).tone,'unknown')
  assert.equal(brandPresentation(null).tone,'unknown')
  assert.match(brandPresentation(null).en,/not confirmed/)
  assert.equal(findBrandReference('unknown testing company'),null)
  const press = BOYCOTT_BRAND_REFERENCE.find(row => row.tier.startsWith('egypt-press'))
  assert.equal(brandPresentation(press).checkedAt,press.checkedAt)
  assert.equal(brandPresentation(findBrandReference('Intel')).checkedAt,'2026-11-22')
})
test('logos exist locally, retain provenance and do not imply all artwork is CC0', () => {
  assert.equal(Object.keys(BRAND_LOGOS).length,105)
  for (const logo of Object.values(BRAND_LOGOS)) {
    assert.ok(fs.existsSync(new URL('../public'+logo.src,import.meta.url)))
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
  assert.equal(BRAND_LOGOS.chipsy,undefined)
})

test('card faces are short, red only for supported boycott, and preserve conditional and unknown distinctions', () => {
  for (const brand of ['Intel', 'Coca-Cola']) {
    assert.equal(brandCardPresentation(findBrandReference(brand)).ar,'مقاطعة')
    assert.equal(brandCardPresentation(findBrandReference(brand)).tone,'boycott')
  }
  for (const brand of ['Microsoft','Google']) assert.equal(brandCardPresentation(findBrandReference(brand)).ar,'مقاطعة')
  assert.equal(brandCardPresentation(findBrandReference('Nestlé')).ar,'غير مؤكد')
  assert.equal(brandCardPresentation(null).ar,'غير مؤكد')
  assert.ok(!BOYCOTT_BRAND_REFERENCE.some(row => brandCardPresentation(row).tone==='nonboycott'))
})

test('verified family policy propagates only exact researched ownership chains',async()=>{
 const {currentProductClassification}=await import('../src/utils/products.js')
 for(const name of ['Sprite','Fanta','PepsiCo','Pepsi','Chipsy','Lay’s']){
  const r=findBrandReference(name)
  assert.equal(r.tier,'rafeeq-verified-family-policy')
  assert.ok(r.relationship.source.startsWith('https://'))
  assert.equal(r.relationship.checkedAt,'2026-11-23')
  assert.equal(brandCardPresentation(r).tone,'boycott')
  assert.equal(currentProductClassification({brand:name,classification:'unknown'},{}),'listed')
 }
 for(const name of ['Nestlé','Nescafé','Monster','Schweppes','7UP','Sprite UK independent testing']){
  assert.notEqual(findBrandReference(name)?.tier,'rafeeq-verified-family-policy')
  assert.equal(currentProductClassification({brand:name,classification:'unknown'},{}),'unknown')
 }
 assert.notEqual(findBrandReference('Sprite').source,findBrandReference('Sprite').relationship.source)
})
