import test from 'node:test'
import assert from 'node:assert/strict'
import {ticketThreadPage,mergeTicketThread} from '../src/admin/ticketThreadPages.js'
test('thread pages keep lookahead separate and canonical IDs',()=>{const d=Array.from({length:51},(_,i)=>({id:String(i),data:()=>({id:'spoof'})}));const p=ticketThreadPage(d);assert.equal(p.rows.length,50);assert.equal(p.cursor,d[49]);assert.equal(p.more,true);assert.equal(p.rows[0].id,'0');assert.equal(ticketThreadPage(d.slice(0,50)).more,false)})
test('thread overlap merges unique rows in chronological timestamp and identity order',()=>{assert.deepEqual(mergeTicketThread([{id:'b',text:'old',ts:{seconds:2,nanoseconds:3}},{id:'z',ts:{seconds:1}}],[{id:'a',ts:{seconds:2,nanoseconds:3}},{id:'b',text:'updated',ts:{seconds:2,nanoseconds:3}}]).map(x=>[x.id,x.text]),[['z',undefined],['a',undefined],['b','updated']])})
