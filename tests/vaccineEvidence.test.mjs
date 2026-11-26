import test from 'node:test'
import assert from 'node:assert/strict'
import {FAMILY_VACCINES} from '../src/data/family.js'
import {VACCINE_EVIDENCE,OPTIONAL_VACCINE_EVIDENCE_KEYS,vaccineEvidenceFor} from '../src/data/vaccineEvidence.js'
import {mergeFamilyVaccineOverrides} from '../src/utils/appContent.js'
test('all thirteen optional records have explicit product evidence with sourced placements',()=>{
 const optional=FAMILY_VACCINES.flatMap(s=>s.optional)
 assert.equal(optional.length,13)
 assert.deepEqual(new Set(optional.map(v=>v.id)),new Set(Object.keys(OPTIONAL_VACCINE_EVIDENCE_KEYS)))
 for(const row of optional){assert.ok(!row.unverified);const e=vaccineEvidenceFor(row.id);assert.ok(e.summary&&e.limit);for(const source of e.sources)assert.ok(['www.edaegypt.gov.eg','www.medicines.org.uk'].includes(new URL(source.url).hostname))}
 assert.equal(vaccineEvidenceFor('v_hbv0'),null)
 assert.equal(FAMILY_VACCINES.find(s=>s.months===9).optional.length,0)
 assert.ok(FAMILY_VACCINES.find(s=>s.months===6).optional.some(v=>v.id==='v_r3'&&/روتاتك/.test(v.name)))
})
test('clinical evidence keeps product scope and resolved placements explicit',()=>{
 assert.equal(VACCINE_EVIDENCE.meningococcal.status,'age-resolved')
 assert.match(VACCINE_EVIDENCE.meningococcal.summary,/12.*9/)
 assert.match(VACCINE_EVIDENCE.rotavirus.summary,/3 جرعات/)
 assert.equal(VACCINE_EVIDENCE.varicella.status,'schedule-resolved')
 assert.match(VACCINE_EVIDENCE.pneumococcal.summary,/11.*15/)
 assert.match(VACCINE_EVIDENCE.hepatitisA.summary,/Havrix Junior 720/)
})
test('descriptive overrides cannot alter independent evidence or saved family record identities',()=>{
 const before=structuredClone(FAMILY_VACCINES),evidence=structuredClone(VACCINE_EVIDENCE)
 const merged=mergeFamilyVaccineOverrides(FAMILY_VACCINES,[{kind:'familyVaccines',itemId:'v_men',patch:{name:'Synthetic alternate label'},sourceUrl:'https://example.test',sourceDate:'2026-11-23'}])
 assert.deepEqual(FAMILY_VACCINES,before);assert.deepEqual(VACCINE_EVIDENCE,evidence)
 assert.deepEqual(merged.flatMap(s=>[...s.mandatory,...s.optional]).map(v=>v.id),before.flatMap(s=>[...s.mandatory,...s.optional]).map(v=>v.id))
 const patched=merged.find(s=>s.months===12).optional.find(v=>v.id==='v_men')
 assert.equal(patched.name,'Synthetic alternate label');assert.ok(!patched.unverified)
})
