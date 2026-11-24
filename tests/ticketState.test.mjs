import test from 'node:test'
import assert from 'node:assert/strict'
import {commitTicketState} from '../src/admin/ticketState.js'
test('ticket state checks changed field and makes state plus audit one transaction',async()=>{
 let current={status:'open',text:'retained'},exists=true,writes=[]
 const transaction={get:async()=>({exists:()=>exists,data:()=>current}),update:(...args)=>writes.push(['update',...args]),set:(...args)=>writes.push(['set',...args])},args={transaction,ref:{id:'ticket'},auditRef:'audit',field:'status',expected:'open',after:'closed',actor:'fictional',timestamp:'now'}
 await commitTicketState(args);assert.deepEqual(writes[0][2],{status:'closed',updatedAt:'now'});assert.equal(writes[1][2].before,'open');assert.equal(writes[1][2].after,'closed')
 writes=[];current.status='answered';await assert.rejects(()=>commitTicketState(args));assert.equal(writes.length,0)
 await commitTicketState({...args,field:'escalated',expected:false,after:true});assert.deepEqual(writes[0][2],{escalated:true,updatedAt:'now'})
 exists=false;await assert.rejects(()=>commitTicketState(args));await assert.rejects(()=>commitTicketState({...args,field:'uid'}));await assert.rejects(()=>commitTicketState({...args,after:'invented'}))
})
