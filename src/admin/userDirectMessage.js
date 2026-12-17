const T=(lang,ar,en)=>lang==='en'?en:ar
export function captureDirectMessage({uid,name='',email='',title='',body='',lang='ar'}){
 const cleanBody=String(body).trim(),cleanTitle=String(title).trim()||'رسالة من إدارة رفيق'
 if(!uid||!cleanBody)throw Error(T(lang,'اختار المستخدم واكتب نص الرسالة الأول.','Choose user and write message text first.'))
 return Object.freeze({uid:String(uid),name:String(name),email:String(email),title:cleanTitle,body:cleanBody})
}
export function directMessageReview(message,lang='ar'){
 if(lang==='en')return `Review direct message sending\nRecipient: ${message.name||'No name'}\nEmail: ${message.email||'Not available'}\nAccount identity: ${message.uid}\nTitle: ${message.title}\nText:\n${message.body}\nWill save in specified user inbox only. Mobile notification is separate attempt and not guaranteed. Continue?`
 return `مراجعة إرسال رسالة مباشرة\nالمستلم: ${message.name||'بدون اسم'}\nالبريد: ${message.email||'غير متاح'}\nهوية الحساب: ${message.uid}\nالعنوان: ${message.title}\nالنص:\n${message.body}\nهتتحفظ في صندوق المستخدم المحدد بس. إشعار الموبايل محاولة منفصلة ومش مضمون. تكمل؟`
}
export function writeDirectMessage({transaction,messageRef,auditRef,message,actor,timestamp}){
 transaction.set(messageRef,{title:message.title,body:message.body,kind:'inbox',to:'group',toUids:[message.uid],from:actor,ts:timestamp})
 transaction.set(auditRef,{action:'user_direct_message',messageId:messageRef.id,targetUid:message.uid,by:actor,ts:timestamp,title:message.title})
}
export async function deliverDirectMessage({commit,notify,lang='ar'}){
 await commit()
 try{const response=await notify();return response?.ok&&response.sent>0?T(lang,'تم حفظ الرسالة وإرسال إشعار.','Message saved and notification sent.'):T(lang,'تم حفظ الرسالة والتدقيق. إشعار الموبايل ما اتأكدش، ما تبعتش نفس الرسالة تاني.','Message and audit saved. Mobile notification not confirmed; do not send same message again.')}
 catch{return T(lang,'تم حفظ الرسالة والتدقيق. محاولة إشعار الموبايل فشلت، ما تبعتش نفس الرسالة تاني.','Message and audit saved. Mobile notification attempt failed; do not send same message again.')}
}
