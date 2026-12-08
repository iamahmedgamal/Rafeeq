import test from 'node:test'
import assert from 'node:assert/strict'
import {orderPriceRows} from '../src/utils/routePrice.js'

// Item 46 (video): no price filter on the transport screen. Ordering is the honest control - a maximum filter would
// hide rows whose price could not be read, and a missing price is not a cheap one.
const row=(id,price)=>({id,startFrom:price,priceTravelDate:'2026-12-10',priceFetchedAt:'2026-12-08'})
const unknown=id=>({id,startFrom:null})

test('cheapest first, and nothing is dropped',()=>{
  const rows=[row('a',120),unknown('x'),row('b',40),row('c',85)]
  const out=orderPriceRows(rows,'cheap')
  assert.deepEqual(out.map(r=>r.id),['b','c','a','x'])
  assert.equal(out.length,rows.length)
})

test('dearest first, unreadable prices still last',()=>{
  const out=orderPriceRows([row('a',120),unknown('x'),row('b',40)],'dear')
  assert.deepEqual(out.map(r=>r.id),['a','b','x'])
})

test('the order the list always had is untouched',()=>{
  const rows=[row('a',120),row('b',40)]
  assert.deepEqual(orderPriceRows(rows,'time').map(r=>r.id),['a','b'])
  assert.deepEqual(orderPriceRows(rows).map(r=>r.id),['a','b'])
})

test('a row with no dates counts as unreadable, not as zero',()=>{
  const out=orderPriceRows([{id:'d',startFrom:10},row('b',40)],'cheap')
  assert.deepEqual(out.map(r=>r.id),['b','d'])
})

test('it never mutates the list it was given',()=>{
  const rows=[row('a',120),row('b',40)]
  orderPriceRows(rows,'cheap')
  assert.deepEqual(rows.map(r=>r.id),['a','b'])
})

test('junk in, empty out',()=>{
  assert.deepEqual(orderPriceRows(null,'cheap'),[])
  assert.deepEqual(orderPriceRows(undefined),[])
})
