export function promoAvailability(code,now=Date.now()){
 if(code.revoked)return{key:'revoked',label:'ملغي'}
 if(!code.active)return{key:'inactive',label:'غير مفعّل'}
 if(code.paused)return{key:'paused',label:'موقوف مؤقتًا'}
 const start=code.startsAt?Date.parse(code.startsAt):null,end=code.expiresAt?Date.parse(code.expiresAt):null
 if(start!==null&&!Number.isFinite(start)||end!==null&&!Number.isFinite(end))return{key:'unknown',label:'تاريخ غير صالح، راجعه'}
 if(start!==null&&start>now)return{key:'scheduled',label:'لسه ما بدأش'}
 if(end!==null&&end<now)return{key:'expired',label:'منتهي الصلاحية'}
 if((code.usedCount||0)>=(code.maxUses||1))return{key:'exhausted',label:'مستنفد الاستخدامات'}
 return{key:'available',label:'متاح مبدئيًا، التفعيل يراجعه الخادم'}
}
