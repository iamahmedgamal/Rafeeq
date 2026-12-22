import test from 'node:test'
import assert from 'node:assert/strict'
import {servicePricePatch} from '../src/admin/servicePricePatch.js'
import {serviceReviewStatus} from '../src/admin/serviceReviewStatus.js'
const base={source:'official old',sourceUrl:'https://example.test/old',checkedAt:'2026-11-23',checkedFields:['docs','fees','current-tariff'],unresolvedFields:['duration'],fees:[{label:'A',price:'10',state:'current',note:'retained'},{label:'B',price:'20',state:'undated',evidence:'keep'}]}
test('manual fee change invalidates only fee review and retains other field evidence',()=>{
 const p=servicePricePatch(base,[{label:'A',price:'11'},{label:'B',price:'20'}],'report entered','2026-11-23T12:00:00Z')
 assert.deepEqual(p.checkedFields,['docs']);assert.deepEqual(p.unresolvedFields,['duration','fees','current-tariff'])
 assert.deepEqual(p.fees[0],{label:'A',price:'11',state:'unconfirmed',note:'retained',verified:false,sourceUrl:'report entered',sourceDate:'2026-11-23'});assert.deepEqual(p.fees[1],base.fees[1])
 assert.equal(p.source,undefined);assert.equal(p.sourceUrl,undefined);assert.equal(p.checkedAt,undefined);assert.equal(p.verifiedAt,undefined)
 assert.equal(p.priceEdit.verification,'unconfirmed');assert.equal(serviceReviewStatus({...base,...p}).checkedFields.includes('fees'),false)
 assert.equal(base.fees[0].price,'10')
})
test('legacy missing evidence stays unconfirmed and invalid/noop edits do not fabricate review',()=>{
 const old={fees:[{label:'A',price:0}]}
 assert.equal(servicePricePatch(old,[{label:'A',price:'0'}],'source','date'),null)
 assert.equal(servicePricePatch(old,[{label:'A',price:'1'}],'source','date').fees[0].state,'unconfirmed')
 for(const rows of [[],[{label:'wrong',price:'1'}],[{label:'A',price:''}]])assert.throws(()=>servicePricePatch(old,rows,'source','date'))
 assert.throws(()=>servicePricePatch(old,[{label:'A',price:'1'}],'','date'))
})
