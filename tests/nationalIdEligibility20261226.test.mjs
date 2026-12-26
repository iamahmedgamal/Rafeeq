import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { VARIANTS } from '../src/data/variants.js'
import { SERVICE_RESEARCH } from '../src/data/serviceResearch.js'
import { overlayVariants } from '../src/utils/serviceTemplate.js'
import { tripRows } from '../src/utils/tripPapers.js'
import { FIRST_ID_LABEL, ID_ELIGIBILITY_NOTICE, ID_AGE_CAIRO_SOURCE, ID_AGE_FRA_SOURCE, enforceNationalIdEligibility, isRetiredNationalIdCase } from '../src/utils/nationalIdEligibility.js'

test('15+ first ID and official sources, no under-15 variant, passport child remains', () => {
  const cases = VARIANTS['id-card']
  const first = cases.find(v => v.id === 'first')
  assert.equal(first.name, FIRST_ID_LABEL)
  assert.match(ID_ELIGIBILITY_NOTICE,/15/)
  assert(first.sources.some(s=>s.url===ID_AGE_CAIRO_SOURCE))
  assert(first.sources.some(s=>s.url===ID_AGE_FRA_SOURCE))
  assert(!cases.some(v=>isRetiredNationalIdCase('id-card',v)))
  assert(VARIANTS.passport.some(v=>v.id==='child'&&/أقل من 15/.test(v.name)))
  assert(!isRetiredNationalIdCase('passport', { id: 'child', name: 'جواز لمن أقل من 15 سنة' }))
})
test('a stale override cannot resurrect under-15 or remove the valid age label', () => {
  const merged = { ...VARIANTS, 'id-card': [
    ...VARIANTS['id-card'].map(v => v.id==='first' ? {...v,name:'بطاقة لأول مرة'} : v),
    { id:'first-under-15', name:'قديم' },
    { id:'custom-legacy', name:'بطاقة لأول مرة أقل من ١٥ سنة' },
    { id:'custom-english', name:'First ID card under 15' },
  ]}
  const result = enforceNationalIdEligibility(merged)
  assert.equal(result['id-card'].find(v=>v.id==='first').name,FIRST_ID_LABEL)
  assert.deepEqual(result['id-card'].map(v=>v.id), VARIANTS['id-card'].map(v=>v.id))
  assert.equal(result.passport,VARIANTS.passport)
})
test('a previously saved invalid case has no fallback papers or fee', () => {
  const rows = tripRows([{svc:'id-card',v:'first-under-15'}],id=>({id,docs:['base paper']}),s=>VARIANTS[s.id])
  assert.equal(rows[0].variant.removedVariant,true)
  assert.deepEqual(rows[0].variant.docs,[])
  assert.equal(rows[0].variant.fees[0].state,'unconfirmed')
})
test('renamed title does not alter the researched match, papers, or fees', () => {
  const prior = {...VARIANTS, 'id-card': VARIANTS['id-card'].map(r=>r.id==='first'?{...r,name:'بطاقة لأول مرة'}:r)}
  const old = overlayVariants(prior,SERVICE_RESEARCH)['id-card'].find(r=>r.id==='first')
  const now = overlayVariants(VARIANTS,SERVICE_RESEARCH)['id-card'].find(r=>r.id==='first')
  assert.deepEqual({...old,name:FIRST_ID_LABEL},now)
})
test('chooser and effective search variants are guarded after all content merges and note is not a button', () => {
  const app=fs.readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
  assert.match(app,/enforceNationalIdEligibility\(mergeBundledRequestCases\(overlayVariants/)
  assert.match(app,/curVarOf=s=>varsOf\(s\)\.find/)
  assert.match(app,/rowSearchWords=s=>searchWords\(\[s.name,pickLang\(s,'name',lang\),\.\.\.\(VARIANTS\[s.id\]/)
  assert.match(app,/<p data-testid="national-id-eligibility"/)
})
