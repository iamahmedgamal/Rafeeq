import test from 'node:test'
import assert from 'node:assert/strict'
import { CONSULAR_SERVICES_GUIDE } from '../src/data/abroad.js'
import { validateEditableAppContent } from '../server/_appContentPublication.js'
import { consularGuideFor } from '../src/utils/appContent.js'
const row=()=>({kind:'consularGuide',itemId:'passport_steps',patch:{docs:'Synthetic documents',steps:['Synthetic step'],note:'Synthetic note'},sourceUrl:'https://example.test/consular',sourceDate:'2026-11-23'})
const doc=item=>({schemaVersion:1,items:[item]})
test('all8consular guide identities are stable unique and accepted without changing original title or embassy identity',()=>{const ids=CONSULAR_SERVICES_GUIDE.map(r=>r.id);assert.equal(ids.length,8);assert.equal(new Set(ids).size,8);for(const id of ids){assert.match(id,/^[A-Za-z0-9_-]+$/);assert.ok(validateEditableAppContent(doc({...row(),itemId:id})))}})
test('consular edit strictly rejects identity coordinates prices and unsafe evidence',()=>{for(const change of [r=>r.itemId='missing',r=>r.patch.title='x',r=>r.patch.phone='12345678',r=>r.patch.lat=30,r=>r.patch.fees='100',r=>r.patch.docs='',r=>r.patch.steps=[],r=>r.patch.note='x'.repeat(601),r=>r.patch.steps=Array(21).fill('x'),r=>r.sourceUrl='http://example.test',r=>r.sourceUrl='https://u:p@example.test',r=>r.sourceDate='2099-01-01']){const r=row();change(r);assert.equal(validateEditableAppContent(doc(r)),null)}})
test('consular lookup is exact with immutable original steps/docs and malformed reads ignored',()=>{const before=JSON.stringify(CONSULAR_SERVICES_GUIDE);assert.deepEqual(consularGuideFor([row()],'passport_steps'),row());assert.equal(consularGuideFor([row()],'passport'),null);assert.equal(consularGuideFor([{...row(),patch:{phone:'x'}}],'passport_steps'),null);assert.equal(JSON.stringify(CONSULAR_SERVICES_GUIDE),before)})
