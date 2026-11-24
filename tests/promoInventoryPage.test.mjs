import test from 'node:test'
import assert from 'node:assert/strict'
import {promoInventoryPage,appendPromoInventory} from '../src/admin/promoInventoryPage.js'
const docs=Array.from({length:81},(_,i)=>({id:String(i),data:()=>({id:'forged',code:'code'+i})}))
test('promo page excludes lookahead and takes cursor from last visible provider record',()=>{
 const page=promoInventoryPage({docs},80)
 assert.equal(page.rows.length,80);assert.equal(page.rows[0].id,'0');assert.equal(page.next,docs[79])
 assert.equal(promoInventoryPage({docs:docs.slice(0,80)},80).next,null)
 assert.deepEqual(promoInventoryPage({docs:[]},40),{rows:[],next:null})
})
test('promo continuation merges only by provider ID, keeping later row without mutating input',()=>{
 const previous=[{id:'a',code:'same'},{id:'b',code:'same'}],incoming=[{id:'a',code:'updated'},{id:'c'}]
 assert.deepEqual(appendPromoInventory(previous,incoming),[incoming[0],previous[1],incoming[1]])
 assert.equal(previous[0].code,'same')
})
