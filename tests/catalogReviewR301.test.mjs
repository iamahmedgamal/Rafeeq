import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogReviewSnapshot,matchesCatalogReview} from '../src/admin/catalogReview.js'
import {validCatalogPreview} from '../src/admin/catalogImportState.js'
const entry={id:'fictional',index:0,status:'new',previous:{},value:{name:'Fictional',alternatives:[{name:'Other',source:'https://example.test/alt'}]}}
const batch={kind:'products',stage:'review',at:'2026-11-24T12:00:00Z',entries:[entry]}
test('catalog snapshot preserves exact ordered content and ignores document metadata',()=>{const e=catalogReviewSnapshot(batch);assert(matchesCatalogReview({...batch,actor:'fixture',reviewedAt:'x'},e));for(const patch of [{kind:'schools'},{stage:'rejected'},{at:'changed'},{entries:[{...entry,value:{...entry.value,name:'unseen'}}]}])assert(!matchesCatalogReview({...batch,...patch},e));assert(!matchesCatalogReview(batch,null))})
test('catalog preview must carry same-kind persisted review with unchanged entries',()=>{const r={ok:true,batchId:'batch',rows:[entry],review:batch};assert(validCatalogPreview(r,'products'));assert(!validCatalogPreview(r,'schools'));assert(!validCatalogPreview({...r,review:undefined},'products'));assert(!validCatalogPreview({...r,review:{...batch,entries:[]}},'products'));assert(!validCatalogPreview({...r,review:{...batch,entries:[{...entry,revision:'unseen'}]}},'products'))})
