import test from 'node:test'
import assert from 'node:assert/strict'
import {prepareLocalGold,LOCAL_GOLD_DATA_ENABLED} from '../src/utils/localGoldPreparation.js'
const now=Date.parse('2026-11-25T14:00:00Z'),time='2026-11-25T13:00:00Z'
const asset={slug:'gold-21k',category:'metals',kind:'metal',market:'competitive',unit:'EGP/g',observedAt:time,freshness:{state:'fresh',stale:false},global:{value:99999},sellers:[{seller:'Fictional dealer',buy:100,sell:105}]}
const payload=a=>({schemaVersion:1,generatedAt:time,assets:a})
test('free informational adapter enabled and extracts only dealer quotes, never world reference or ranking',()=>{
 assert.equal(LOCAL_GOLD_DATA_ENABLED,true);const value=prepareLocalGold(payload([asset]),now)
 assert.equal(value.rows[0].sellers[0].sell,105);assert.ok(!JSON.stringify(value).includes('99999'));assert.ok(!JSON.stringify(value).includes('directions'))
})
test('local-only preparation rejects silver reference, invalid units/dates/inverted quotes and stale data',()=>{
 for(const patch of [{slug:'silver-999'},{market:'reference'},{sellers:[]},{unit:'USD/oz'},{observedAt:'invalid'},{observedAt:'2027-01-01T00:00:00Z'},{freshness:{state:'stale',stale:true}},{sellers:[{seller:'Fictional',buy:110,sell:100}]}])assert.equal(prepareLocalGold(payload([{...asset,...patch}]),now),null)
 assert.equal(prepareLocalGold({...payload([asset]),generatedAt:'2020-01-01T00:00:00Z'},now),null)
})
test('coin preserves provider EGP unit without inventing gram weight and duplicates do not duplicate rows',()=>{
 const coin={...asset,slug:'gold-pound',unit:'EGP'};const value=prepareLocalGold(payload([coin,coin]),now)
 assert.equal(value.rows.length,1);assert.equal(value.rows[0].unit,'EGP');assert.equal(value.rows[0].weight,undefined)
})
