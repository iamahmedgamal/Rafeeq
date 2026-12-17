const T=(lang,ar,en)=>lang==='en'?en:ar
export function captureSubscriptionAction({uid,name='',email='',action,days=30,reason='',lang='ar'}){
 if(!uid||!['admin_extend','admin_revoke_sub'].includes(action))throw Error(T(lang,'اختار مستخدم وإجراء صالح الأول.','Choose user and valid action first.'))
 const addDays=Number(days)
 if(action==='admin_extend'&&(!Number.isInteger(addDays)||addDays<1||addDays>365))throw Error(T(lang,'عدد الأيام لازم يكون من1 إلى365.','Days must be from 1 to 365.'))
 const written=String(reason||'').trim()
 if(action==='admin_revoke_sub'&&written.length<5)throw Error(T(lang,'سبب سحب Pro مطلوب (5 حروف على الأقل) وبينتسجل في سجل Pro.','Pro revocation reason required (at least 5 characters) and recorded in Pro log.'))
 return Object.freeze({uid:String(uid),name:String(name),email:String(email),action,...(action==='admin_extend'?{addDays}:{reason:written})})
}
export function subscriptionActionReview(value,lang='ar'){
 if(lang==='en'){const effect=value.action==='admin_extend'?`Grant/extend Pro for ${value.addDays} days. If subscription active, days add to its current end date. Otherwise start from saving time.`:'Revoke current Pro subscription and stop Pro appearance linked to subscription. Operation is not money refund.';const why=value.action==='admin_revoke_sub'?`\nRevocation reason (recorded in Pro log): ${value.reason||'Not written'}`:'';return `Review user subscription change\nName: ${value.name||'No name'}\nEmail: ${value.email||'Not available'}\nAccount identity: ${value.uid}\n${effect}${why}\nContinue?`}
 const effect=value.action==='admin_extend'?`منح/تمديد Pro لمدة ${value.addDays} يوم. لو الاشتراك ساري، الأيام بتضاف لتاريخ نهايته الحالي. غير كده بتبدأ من وقت الحفظ.`:'سحب اشتراك Pro الحالي وإيقاف مظهر Pro المرتبط بالاشتراك. العملية مش استرداد فلوس.'
 const why=value.action==='admin_revoke_sub'?`\nسبب السحب (بينتسجل في سجل Pro): ${value.reason||'غير مكتوب'}`:''
 return `مراجعة تغيير اشتراك المستخدم\nالاسم: ${value.name||'بدون اسم'}\nالبريد: ${value.email||'غير متاح'}\nهوية الحساب: ${value.uid}\n${effect}${why}\nتكمل؟`
}
