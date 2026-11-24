import test from 'node:test'
import assert from 'node:assert/strict'
import {readPromoSource} from '../src/admin/promoSourceRead.js'
test('promo SDK read times out, ignores late settlement, and independent retry succeeds',async()=>{
 let finish;const held=new Promise(resolve=>{finish=resolve})
 await assert.rejects(readPromoSource(()=>held,5),error=>error.state==='timeout')
 finish({stale:true});await new Promise(resolve=>setTimeout(resolve,0))
 const fresh={docs:[]};assert.equal(await readPromoSource(()=>Promise.resolve(fresh),20),fresh)
})
test('promo source rejection is not interpreted as an empty inventory',async()=>{
 await assert.rejects(readPromoSource(()=>Promise.reject({code:'permission-denied'})),error=>error.state==='forbidden')
 const empty={docs:[]};assert.equal(await readPromoSource(()=>empty),empty)
})
