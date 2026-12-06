import test from'node:test'
import assert from'node:assert/strict'
import {overviewQueueRowCount,overviewTicketCount,overviewTicketState} from '../src/admin/overviewTicketCount.js'

// The overview shows open tickets without opening the tickets tab and without a listener. Two sources can
// answer it: the refresh path that counts every queue, and the single count taken when the overview opens.
// These cases are the whole contract between them.

test('the refresh count wins when it has a number',()=>{
 assert.equal(overviewTicketCount({tickets:{state:'settled',value:4}},{state:'settled',value:9}),4)
 assert.equal(overviewTicketState({tickets:{state:'settled',value:4}},{state:'error',value:null}),'settled')
})

test('the mount-time count answers before the refresh has run',()=>{
 assert.equal(overviewTicketCount({},{state:'settled',value:2}),2)
 assert.equal(overviewTicketState({},{state:'settled',value:2}),'settled')
})

test('a zero is a real reading, not a missing one',()=>{
 assert.equal(overviewTicketCount({},{state:'settled',value:0}),0)
 assert.equal(overviewTicketCount({tickets:{state:'settled',value:0}},{state:'settled',value:7}),0)
})

test('nothing loaded stays null and carries the state that explains it',()=>{
 assert.equal(overviewTicketCount({},{state:'not_requested',value:null}),null)
 assert.equal(overviewTicketState({},{state:'not_requested',value:null}),'not_requested')
 assert.equal(overviewTicketState({tickets:{state:'error',value:null}},{state:'not_requested',value:null}),'error')
})

test('the queue row borrows the ticket count for the ticket row only',()=>{
 const counts={promos:{state:'settled',value:3}}
 const mount={state:'settled',value:5}
 assert.equal(overviewQueueRowCount(counts,mount,'tickets').value,5)
 assert.equal(overviewQueueRowCount(counts,mount,'promos').value,3)
 assert.equal(overviewQueueRowCount(counts,mount,'community'),undefined)
})
