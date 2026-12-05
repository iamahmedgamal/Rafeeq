import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {BRAND_ALIASES,canonicalBrandKey,brandAliasesFor}from '../src/data/brandAliases.js'
import {BOYCOTT_BRAND_REFERENCE}from '../src/data/boycottBrandReference.js'
import {BRAND_POLICY_RELATIONSHIPS}from '../src/data/brandPolicyRelationships.js'
import {findBrandReference}from '../src/utils/brandPresentation.js'
import {currentProductClassification}from '../src/utils/products.js'
// The reference below used to re-scan the whole alias table for every value it was handed, which
// is quadratic: with 1,238 alias entries and ~4,300 values it could not finish, and the test hung
// instead of failing. It is built once here, with the same rules: normalization is memoized, and a
// name that is a brand's own key wins over any alias that also claims it (the Freska rule).
const memo=new Map()
const normalize=value=>{const text=String(value||'');const hit=memo.get(text);if(hit!==undefined)return hit
 const out=text.normalize('NFKD').replace(/\+/g,'plus').replace(/\p{M}/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
 memo.set(text,out);return out}
const ownKeys=new Set(Object.keys(BRAND_ALIASES).map(normalize))
const aliasOwners=new Map()
for(const[name,aliases]of Object.entries(BRAND_ALIASES)){
 const canonical=normalize(name)
 for(const value of[name,...aliases]){
  const key=normalize(value)
  if(!aliasOwners.has(key))aliasOwners.set(key,new Set())
  aliasOwners.get(key).add(canonical)
 }
}
const oldCanonical=value=>{const key=normalize(value)
 if(ownKeys.has(key))return key
 const owners=aliasOwners.get(key)
 return owners&&owners.size===1?[...owners][0]:key}
const referenceByKey=new Map()
for(const row of BOYCOTT_BRAND_REFERENCE){const key=oldCanonical(row.brand);if(!referenceByKey.has(key))referenceByKey.set(key,row)}
const campaignByKey=new Map()
for(const row of BOYCOTT_BRAND_REFERENCE){if(!row.tier?.startsWith('bds-'))continue;const key=oldCanonical(row.brand);if(!campaignByKey.has(key))campaignByKey.set(key,row)}
const relationshipByKey=new Map()
for(const row of BRAND_POLICY_RELATIONSHIPS){const key=oldCanonical(row.brand);if(!relationshipByKey.has(key))relationshipByKey.set(key,row)}
const oldReference=name=>{const key=oldCanonical(name),direct=referenceByKey.get(key)||null
 if(direct?.tier?.startsWith('bds-'))return direct
 const relation=relationshipByKey.get(key)
 const target=relation&&campaignByKey.get(oldCanonical(relation.target))
 return target?{brand:relation.brand,company:relation.parent,tier:'rafeeq-verified-family-policy',source:target.source,checkedAt:relation.checkedAt,relationship:relation,campaignTarget:target.brand}:direct}
test('indexed brand lookups retain all aliases exact identity campaign precedence and unknown boundaries',()=>{for(const v of [...Object.entries(BRAND_ALIASES).flatMap(([k,a])=>[k,...a]),...BOYCOTT_BRAND_REFERENCE.map(r=>r.brand),...BRAND_POLICY_RELATIONSHIPS.map(r=>r.brand),'',null,'Sprite fake distinct brand','unknown example']){assert.equal(canonicalBrandKey(v),oldCanonical(v));assert.deepEqual(findBrandReference(v),oldReference(v));const name=Object.entries(BRAND_ALIASES).find(([name])=>normalize(name)===oldCanonical(v));assert.deepEqual(brandAliasesFor(v),name?[name[0],...name[1]]:[])}})
test('full bundled catalog classification has bounded synchronous work, not seconds per render',()=>{const rows=JSON.parse(fs.readFileSync(new URL('../src/data/productsOpenFoodFacts.json',import.meta.url)));const started=performance.now();for(let pass=0;pass<3;pass++)for(const row of rows)currentProductClassification(row,null);assert.ok(performance.now()-started<1500,'Three full catalog renders exceeded1.5seconds');const a=brandAliasesFor('sprite');a.push('must not mutate lookup');assert.ok(!brandAliasesFor('sprite').includes('must not mutate lookup'))})
