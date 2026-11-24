export function captureDirectMessage({uid,name='',email='',title='',body=''}){
 const cleanBody=String(body).trim(),cleanTitle=String(title).trim()||'رسالة من إدارة رفيق'
 if(!uid||!cleanBody)throw Error('اختار المستخدم واكتب نص الرسالة الأول.')
 return Object.freeze({uid:String(uid),name:String(name),email:String(email),title:cleanTitle,body:cleanBody})
}
export function directMessageReview(message){
 return `مراجعة إرسال رسالة مباشرة\nالمستلم: ${message.name||'بدون اسم'}\nالبريد: ${message.email||'غير متاح'}\nهوية الحساب: ${message.uid}\nالعنوان: ${message.title}\nالنص:\n${message.body}\nهتتحفظ في صندوق المستخدم المحدد بس. إشعار الموبايل محاولة منفصلة ومش مضمون. تكمل؟`
}
export function writeDirectMessage({transaction,messageRef,auditRef,message,actor,timestamp}){
 transaction.set(messageRef,{title:message.title,body:message.body,kind:'inbox',to:'group',toUids:[message.uid],from:actor,ts:timestamp})
 transaction.set(auditRef,{action:'user_direct_message',messageId:messageRef.id,targetUid:message.uid,by:actor,ts:timestamp,title:message.title})
}
export async function deliverDirectMessage({commit,notify}){
 await commit()
 try{const response=await notify();return response?.ok&&response.sent>0?'تم حفظ الرسالة وإرسال إشعار.':'تم حفظ الرسالة والتدقيق. إشعار الموبايل ما اتأكدش، ما تبعتش نفس الرسالة تاني.'}
 catch{return 'تم حفظ الرسالة والتدقيق. محاولة إشعار الموبايل فشلت، ما تبعتش نفس الرسالة تاني.'}
}
