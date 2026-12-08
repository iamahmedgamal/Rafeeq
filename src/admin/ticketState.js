export async function commitTicketState({transaction,ref,auditRef,field,expected,after,actor,timestamp}){
 if(!['status','escalated'].includes(field)||field==='status'&&!['open','closed'].includes(after)||field==='escalated'&&typeof after!=='boolean')throw Error('طلب حالة غير صالح.')
 const snapshot=await transaction.get(ref)
 if(!snapshot.exists())throw Error('التذكرة اتشالت. أعد قراءة القائمة.')
 const current=snapshot.data(),before=field==='status'?current.status||'open':!!current.escalated
 if(before!==expected)throw Error('حالة التذكرة اتغيرت. ألغِ المراجعة وأعد فتح التذكرة من الخادم.')
 transaction.update(ref,{[field]:after,updatedAt:timestamp})
 transaction.set(auditRef,{action:field==='status'?'support_status_change':'support_escalation_change',target:ref.id,field,before,after,by:actor,ts:timestamp})
}
