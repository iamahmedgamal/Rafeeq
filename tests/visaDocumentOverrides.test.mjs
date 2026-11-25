import test from 'node:test'
import assert from 'node:assert/strict'
import { VISA_GUIDES } from '../src/data/visaGuides.js'
import { visaPreparation, visaRowId } from '../src/utils/visaPreparation.js'
import { mergeVisaDocumentOverrides,visaChecklistRevision } from '../src/utils/visaDocumentOverrides.js'
import { validateEditableAppContent } from '../server/_appContentPublication.js'
const type=VISA_GUIDES[0].types[0]
const item=(rowId=visaRowId(visaPreparation('sa',type).documents[0]))=>({kind:'visaDocument',countryId:'sa',typeId:'tourist',rowId,patch:{text:'Synthetic replacement paper',classification:'document'},sourceUrl:'https://example.test/document',sourceDate:'2026-11-23'})
const doc=row=>({schemaVersion:1,items:[row]})
test('every prepared document and guidance row has a unique safe stable identity accepted by the server',()=>{const ids=[];for(const g of VISA_GUIDES)for(const t of g.types){const prep=visaPreparation(g.id,t);for(const row of [...prep.documents,...prep.guidance]){const rowId=visaRowId(row);assert.match(rowId,/^[A-Za-z0-9_-]{1,64}$/);ids.push(rowId);assert.ok(validateEditableAppContent(doc({...item(rowId),countryId:g.id,typeId:t.id})))}}assert.equal(new Set(ids).size,ids.length)})
test('new row identity, foreign type/country and unsupported issuer or classification fields are rejected',()=>{for(const change of [{rowId:'unknown'},{countryId:'ae'},{typeId:'work'},{patch:{text:'x',classification:'unknown'}},{patch:{text:'x',classification:'document',issuer:'Passport office'}},{patch:{text:'x'}},{sourceDate:'2099-01-01'},{sourceUrl:'https://u:p@example.test'}])assert.equal(validateEditableAppContent(doc({...item(),...change})),null)})
test('changed paper never inherits passport issuer or old source; unchanged paper remains exact and base immutable',()=>{const before=JSON.stringify(type),base=visaPreparation('sa',type),next=mergeVisaDocumentOverrides('sa',type,[item()]);assert.equal(next.documents.length,2);assert.equal(next.documents[0].id,base.documents[0].id);assert.equal(next.documents[0].issuer,null);assert.deepEqual(next.documents[0].src,[]);assert.equal(next.documents[0].contentSource.url,item().sourceUrl);assert.deepEqual(next.documents[1],base.documents[1]);assert.equal(JSON.stringify(type),before)})
test('explicit paper to guidance and guidance to paper keep stable identities without reusing checked display positions',()=>{const old=visaPreparation('sa',type);const toGuide=mergeVisaDocumentOverrides('sa',type,[{...item(),patch:{text:'Synthetic condition',classification:'guidance'}}]);assert.equal(toGuide.documents.length,1);assert.equal(toGuide.guidance.length,4);assert.equal(toGuide.guidance[0].id,old.documents[0].id);const toPaper=mergeVisaDocumentOverrides('sa',type,[item(visaRowId(visaPreparation('sa',type).guidance[0]))]);assert.equal(toPaper.documents.length,3);assert.equal(toPaper.guidance.length,2);assert.equal(toPaper.documents[2].issuer,null)})
test('removal restores original classification/source/issuer; malformed read row is ignored',()=>{assert.deepEqual(mergeVisaDocumentOverrides('sa',type,[]),visaPreparation('sa',type));assert.deepEqual(mergeVisaDocumentOverrides('sa',type,[{...item(),patch:{text:'unsafe incomplete'}}]),visaPreparation('sa',type))})

test('built-in text or source revision cannot silently reuse an old document override identity',()=>{const old=visaPreparation('sa',type).documents[0];assert.notEqual(visaRowId(old),visaRowId({...old,text:old.text+' changed'}));assert.notEqual(visaRowId(old),visaRowId({...old,src:['different-source']}))})

test('preparation revision tracks source-only issuer and classification changes without unrelated resets',()=>{
 const prep=visaPreparation('sa',type),sources=[{id:prep.documents[0].src[0],url:'https://example.test/old'}],revision=visaChecklistRevision(prep,type,sources)
 assert.equal(visaChecklistRevision(structuredClone(prep),structuredClone(type),structuredClone(sources)),revision)
 assert.notEqual(visaChecklistRevision(prep,{...type,creationSource:{url:'https://example.test/new',date:'2026-11-25'}},sources),revision)
 assert.notEqual(visaChecklistRevision(prep,type,[{...sources[0],url:'https://example.test/new'}]),revision)
 const issuer=structuredClone(prep);issuer.documents[0].issuer={text:'New issuer',url:'https://example.test/issuer'};assert.notEqual(visaChecklistRevision(issuer,type,sources),revision)
 const classified=structuredClone(prep);classified.guidance.push(classified.documents.shift());assert.notEqual(visaChecklistRevision(classified,type,sources),revision)
 assert.equal(visaChecklistRevision(prep,type,[...sources,{id:'unrelated',url:'https://example.test/unrelated'}]),revision)
})
