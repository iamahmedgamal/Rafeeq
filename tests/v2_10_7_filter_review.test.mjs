import test from 'node:test'
import assert from 'node:assert/strict'
import { checkProfanity, REVIEW_WORD_ADDITIONS } from '../src/utils/profanityFilter.js'
import {filterReviewWrite,FILTER_REVIEW_WARNING} from '../server/_filterReview.js'
for(const word of REVIEW_WORD_ADDITIONS)test('review candidate variant '+word,()=>assert.equal(checkProfanity(word).ok,false))
test('zero width obfuscation still matches while ordinary phrase prefixes are allowed',()=>{assert.equal(checkProfanity('f\u200buck').ok,false);assert.equal(checkProfanity('يا ابنتي شكراً').ok,true);assert.equal(checkProfanity('شرح فوركس مجاني').ok,true)})
test('explicit configured whitelist can exempt a review term without exempting other terms',()=>{assert.equal(checkProfanity('kosomak',{whitelistWords:['kosomak']}).ok,true);assert.equal(checkProfanity('kosomak phuck',{whitelistWords:['kosomak']}).ok,false)})
test('review record preserves full text privately with create-only precondition, no punitive flags',()=>{const full='A long review candidate '.repeat(20),write=filterReviewWrite('root',{id:'id',type:'post',postId:'p',uid:'u',email:'synthetic@example.test',matchedWord:'candidate',text:full,nowIso:'2026-11-22T12:00:00Z'});assert.equal(write.currentDocument.exists,false);assert.equal(write.update.fields.fullText.stringValue,full);assert.equal(write.update.fields.status.stringValue,'pending');assert.equal(write.update.fields.banned,undefined);assert.equal(write.update.fields.strikes,undefined);assert.ok(FILTER_REVIEW_WARNING.includes('مفيش مخالفة مؤكدة'))})
