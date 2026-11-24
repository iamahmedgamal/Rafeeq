export async function commitTicketReply({transaction,ticketRef,messageRef,auditRef,review,actor,timestamp}){
 const snapshot=await transaction.get(ticketRef)
 if(!snapshot.exists())throw Error('التذكرة اتشالت. ألغِ المراجعة وحدّث المصدر.')
 const ticket=snapshot.data()
 if((ticket.uid||'')!==review.uid||(ticket.status||'open')!==review.status)throw Error('المستلم أو حالة التذكرة اتغيروا. ألغِ المراجعة وأعد فتحها من الخادم.')
 transaction.set(messageRef,{by:'staff',text:review.text,staff:actor,ts:timestamp})
 transaction.update(ticketRef,{status:'answered',lastBy:'staff',lastReply:review.text,updatedAt:timestamp,unreadUser:true})
 transaction.set(auditRef,{action:'support_reply',target:ticketRef.id,messageId:messageRef.id,by:actor,ts:timestamp})
}
