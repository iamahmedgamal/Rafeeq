import test from 'node:test'
import assert from 'node:assert/strict'
import {mergeById} from '../src/utils/refMerge.js'

const ok=row=>typeof row.q==='string'&&row.q.trim().length>0

test('a matching id merges field by field and keeps every bundled field the cloud row does not carry',()=>{const bundled=[{id:'a',q:'old',a:'answer',age:'0-12'}];const out=mergeById(bundled,[{id:'a',q:'edited'}],{validate:ok});assert.equal(out.length,1);assert.equal(out[0].q,'edited');assert.equal(out[0].a,'answer');assert.equal(out[0].age,'0-12');assert.equal(bundled[0].q,'old')})
test('a merge that fails the row rules leaves the bundled row on screen and does not add the cloud row beside it',()=>{const out=mergeById([{id:'a',q:'old'}],[{id:'a',q:'   '}],{validate:ok});assert.equal(out.length,1);assert.equal(out[0].q,'old')})
test('a cloud row with no bundled id is an addition and is held to the same rules',()=>{const out=mergeById([{id:'a',q:'old'}],[{id:'b',q:'new'},{id:'c',q:''}],{validate:ok});assert.deepEqual(out.map(row=>row.id),['a','b'])})
test('two cloud rows for one bundled id are merged once, not twice',()=>{const out=mergeById([{id:'a',q:'old'}],[{id:'a',q:'first'},{id:'a',q:'second'}],{validate:ok});assert.equal(out.length,1);assert.equal(out[0].q,'first')})
