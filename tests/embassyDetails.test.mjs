import test from 'node:test'
import assert from 'node:assert/strict'
import {validateAppContentPublication, normalizeAppContent} from '../src/utils/appContent.js'
import {validateEditableAppContent} from '../server/_appContentPublication.js'
import {embassyDetailsFor,embassyMapAllowed} from '../src/utils/embassyDetails.js'
const item=()=>({kind:'embassyDetails',cityId:'riyadh',patch:{address:'Synthetic address',phone:'+966 12345678',hours:'Confirm before visit',url:'https://example.test/mission'},sourceUrl:'https://example.test/official',sourceDate:'2026-11-22'})
const doc=r=>({schemaVersion:1,items:[r]})
test('diplomatic detail editor accepts only supported city identity and fields with separate source',()=>{const r=item();assert.deepEqual(validateEditableAppContent(doc(r)),doc(r));assert.deepEqual(embassyDetailsFor(normalizeAppContent(doc(r)).items,'Riyadh'),r);assert.equal(embassyDetailsFor([r],'Jeddah'),null)})
test('diplomatic editor refuses coordinates, identity, verification and unknown targets',()=>{for(const key of ['lat','lng','cityEn','country','name','verifiedAt','checkedAt','status','services']){const r=item();r.patch[key]='changed';assert.equal(validateEditableAppContent(doc(r)),null)}const r=item();r.cityId='unknown';assert.equal(validateEditableAppContent(doc(r)),null)})
test('diplomatic detail editor refuses invalid phone, unsafe links and future source dates',()=>{for(const change of [r=>r.patch.phone='javascript:alert(1)',r=>r.patch.phone='123',r=>r.patch.phone='+12345678;ext=9',r=>r.patch.url='http://example.test',r=>r.patch.url='https://u:p@example.test',r=>r.sourceDate='2099-01-01',r=>r.sourceUrl='https://u:p@example.test']){const r=item();change(r);assert.equal(validateAppContentPublication(doc(r)),null)}})
test('descriptive note and exact details coexist without clobbering',()=>{const r=item(),n={kind:'embassyNote',cityId:'riyadh',patch:{note:'Unchanged annotation'},sourceUrl:r.sourceUrl,sourceDate:r.sourceDate};const result=validateEditableAppContent({schemaVersion:1,items:[r,n]});assert.equal(result.items.length,2);assert.equal(embassyDetailsFor(result.items,'Riyadh').patch.phone,r.patch.phone)})

test('address override suppresses stale coordinate map, phone-hours edits do not bypass base suppression',()=>{assert.equal(embassyMapAllowed({},item()),false);assert.equal(embassyMapAllowed({},null),true);assert.equal(embassyMapAllowed({}, {patch:{phone:'+123456789'}}),true);assert.equal(embassyMapAllowed({hideMap:true},{patch:{phone:'+123456789'}}),false)})
