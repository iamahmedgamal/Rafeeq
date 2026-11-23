import test from 'node:test'
import assert from 'node:assert/strict'
import {FAMILY_VACCINES} from '../src/data/family.js'
import {VACCINE_EVIDENCE,OPTIONAL_VACCINE_EVIDENCE_KEYS,vaccineEvidenceFor} from '../src/data/vaccineEvidence.js'
import {mergeFamilyVaccineOverrides} from '../src/utils/appContent.js'
test('all twelve optional records have explicit product evidence, not a verified universal schedule',()=>{
 const optional=FAMILY_VACCINES.flatMap(s=>s.optional)
 assert.equal(optional.length,12)
 assert.deepEqual(new Set(optional.map(v=>v.id)),new Set(Object.keys(OPTIONAL_VACCINE_EVIDENCE_KEYS)))
 for(const row of optional){assert.equal(row.unverified,true);const e=vaccineEvidenceFor(row.id);assert.ok(e.summary&&e.limit);for(const source of e.sources){assert.ok(['www.edaegypt.gov.eg','www.ema.europa.eu'].includes(new URL(source.url).hostname));assert.ok(source.jurisdiction)}}
 assert.equal(vaccineEvidenceFor('v_hbv0'),null)
})
test('clinical evidence keeps product conflicts and uncertainty explicit',()=>{
 assert.equal(VACCINE_EVIDENCE.meningococcal.status,'age-conflict')
 assert.match(VACCINE_EVIDENCE.meningococcal.summary,/12.*9/)
 assert.match(VACCINE_EVIDENCE.rotavirus.summary,/3 جرعات/)
 assert.equal(VACCINE_EVIDENCE.varicella.status,'schedule-unresolved')
 assert.match(VACCINE_EVIDENCE.hepatitisA.summary,/Havrix Junior 720/)
})
test('descriptive overrides cannot alter independent evidence or saved family record identities',()=>{
 const before=structuredClone(FAMILY_VACCINES),evidence=structuredClone(VACCINE_EVIDENCE)
 const merged=mergeFamilyVaccineOverrides(FAMILY_VACCINES,[{kind:'familyVaccines',itemId:'v_men',patch:{name:'Synthetic alternate label'},sourceUrl:'https://example.test',sourceDate:'2026-11-23'}])
 assert.deepEqual(FAMILY_VACCINES,before);assert.deepEqual(VACCINE_EVIDENCE,evidence)
 assert.deepEqual(merged.flatMap(s=>[...s.mandatory,...s.optional]).map(v=>v.id),before.flatMap(s=>[...s.mandatory,...s.optional]).map(v=>v.id))
 assert.equal(merged.find(s=>s.months===9).optional[0].unverified,true)
})

test('foreign product labels stay jurisdiction-qualified and cannot verify an Egyptian child schedule',()=>{
 for(const key of ['rotavirus','pneumococcal','meningococcal']){
  const e=VACCINE_EVIDENCE[key]
  assert.ok(e.details.length)
  const foreign=e.sources.filter(s=>new URL(s.url).hostname==='www.ema.europa.eu')
  assert.equal(foreign.length,1)
  assert.match(foreign[0].jurisdiction,/مش اعتماد مصري/)
 }
 assert.match(VACCINE_EVIDENCE.rotavirus.details[0].text,/24 أسبوعًا/)
 assert.match(VACCINE_EVIDENCE.pneumococcal.details[0].text,/بديل/)
 assert.match(VACCINE_EVIDENCE.meningococcal.details[0].text,/اختلاف|خلاف/)
 assert.match(VACCINE_EVIDENCE.meningococcal.limit,/ما نعتمدش السن الأوروبي/)
 assert.equal(FAMILY_VACCINES.flatMap(s=>s.optional).filter(v=>v.unverified).length,12)
})
