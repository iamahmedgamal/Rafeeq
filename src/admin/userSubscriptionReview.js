export function captureSubscriptionAction({uid,name='',email='',action,days=30}){
 if(!uid||!['admin_extend','admin_revoke_sub'].includes(action))throw Error('اختار مستخدم وإجراء صالح الأول.')
 const addDays=Number(days)
 if(action==='admin_extend'&&(!Number.isInteger(addDays)||addDays<1||addDays>365))throw Error('عدد الأيام لازم يكون من1 إلى365.')
 return Object.freeze({uid:String(uid),name:String(name),email:String(email),action,...(action==='admin_extend'?{addDays}:{})})
}
export function subscriptionActionReview(value){
 const effect=value.action==='admin_extend'?`منح/تمديد Pro لمدة ${value.addDays} يوم. لو الاشتراك ساري، الأيام بتضاف لتاريخ نهايته الحالي. غير كده بتبدأ من وقت الحفظ.`:'سحب اشتراك Pro الحالي وإيقاف مظهر Pro المرتبط بالاشتراك. العملية مش استرداد فلوس.'
 return `مراجعة تغيير اشتراك المستخدم\nالاسم: ${value.name||'بدون اسم'}\nالبريد: ${value.email||'غير متاح'}\nهوية الحساب: ${value.uid}\n${effect}\nتكمل؟`
}
