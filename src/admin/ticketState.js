const T=(lang,ar,en)=>lang==='en'?en:ar
export async function commitTicketState({transaction,ref,auditRef,field,expected,after,actor,timestamp,lang='ar'}){
 if(!['status','escalated'].includes(field)||field==='status'&&!['open','closed'].includes(after)||field==='escalated'&&typeof after!=='boolean')throw Error(T(lang,'طلب حالة غير صالح.','Invalid status request.'))
 const snapshot=await transaction.get(ref)
 if(!snapshot.exists())throw Error(T(lang,'التذكرة اتشالت. أعد قراءة القائمة.','Ticket was removed. Re-read list.'))
 const current=snapshot.data(),before=field==='status'?current.status||'open':!!current.escalated
 if(before!==expected)throw Error(T(lang,'حالة التذكرة اتغيرت. ألغِ المراجعة وأعد فتح التذكرة من الخادم.','Ticket status changed. Cancel review and reopen ticket from server.'))
 transaction.update(ref,{[field]:after,updatedAt:timestamp})
 transaction.set(auditRef,{action:field==='status'?'support_status_change':'support_escalation_change',target:ref.id,field,before,after,by:actor,ts:timestamp})
}
