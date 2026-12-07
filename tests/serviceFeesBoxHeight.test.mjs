import test from 'node:test'
import assert from 'node:assert/strict'
import {serviceFeesRows,serviceForm} from '../src/admin/serviceEditor.js'
import {BUILTIN} from '../src/data/services.js'

test('the fees box keeps a floor, follows rows, and stops at a ceiling',()=>{
 assert.equal(serviceFeesRows(''),3)
 assert.equal(serviceFeesRows(undefined),3)
 assert.equal(serviceFeesRows('a:1\nb:2'),3)
 assert.equal(serviceFeesRows('a:1\nb:2\nc:3\nd:4'),4)
 assert.equal(serviceFeesRows(Array.from({length:9},(_,i)=>`row ${i}:${i}`).join('\n')),9)
 assert.equal(serviceFeesRows(Array.from({length:40},(_,i)=>`row ${i}:${i}`).join('\n')),14)
 assert.equal(serviceFeesRows('a:1\n\n\nb:2\n'),3)
})
test('the longest builtin tariff fits the dynamically sized fees box',()=>{
 const water=BUILTIN.find(row=>row.id==='water-tariff')
 const lines=serviceForm(water).fees.split('\n').filter(Boolean).length
 assert.equal(lines,13)
 assert.equal(serviceFeesRows(serviceForm(water).fees),13)
})
