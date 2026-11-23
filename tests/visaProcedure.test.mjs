import test from 'node:test'
import assert from 'node:assert/strict'
import { validateEditableAppContent } from '../server/_appContentPublication.js'
import { validateAppContentPublication, visaProcedureFor } from '../src/utils/appContent.js'
const item=()=>({kind:'visaProcedure',countryId:'sa',typeId:'tourist',patch:{steps:['Synthetic step'],where:['Synthetic office, confirm before visiting']},sourceUrl:'https://example.test/official',sourceDate:'2026-11-23'})
const doc=row=>({schemaVersion:1,items:[row]})
test('visa procedure supports exact existing identities and procedure-only fields',()=>{const r=item();assert.deepEqual(validateEditableAppContent(doc(r)),doc(r));assert.deepEqual(visaProcedureFor([r],'sa','tourist'),r);assert.equal(visaProcedureFor([r],'sa','work'),null)})
test('visa procedure rejects eligibility/checklist/medical/fees and unknown identity changes',()=>{for(const key of ['documents','eligibility','medical','costs','country','name','verifiedAt']){const r=item();r.patch[key]=['changed'];assert.equal(validateEditableAppContent(doc(r)),null)}for(const key of ['countryId','typeId']){const r=item();r[key]='unknown';assert.equal(validateEditableAppContent(doc(r)),null)}})
test('visa procedure rejects empty/oversized/malformed lists, unsafe/future evidence',()=>{for(const change of [r=>r.patch.steps=[],r=>r.patch.where='text',r=>r.patch.steps=Array(21).fill('x'),r=>r.patch.steps=['x'.repeat(601)],r=>r.sourceDate='2099-01-01',r=>r.sourceUrl='http://example.test',r=>r.sourceUrl='https://u:p@example.test']){const r=item();change(r);assert.equal(validateAppContentPublication(doc(r)),null)}})
test('visa procedure is independent from visa notes and invalid read rows are ignored',()=>{const r=item(),note={...r,kind:'visaNote',patch:{note:'Keep separate'}};assert.equal(validateEditableAppContent({schemaVersion:1,items:[r,note]}).items.length,2);assert.equal(visaProcedureFor([{...r,patch:{documents:['bad']}}],'sa','tourist'),null)})
