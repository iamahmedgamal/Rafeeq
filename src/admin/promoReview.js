// Past this many days a code needs the owner to confirm it in the review, not just a keystroke in the form.
export const PROMO_MAX_DAYS = 90
import { adminText } from './adminI18n.js'

export function promoCreateReview({codes,packageName,durationDays,maxUses,expiresAt},now=Date.now(),lang='ar'){
 const at=ar=>adminText(lang,ar)
 if(!Array.isArray(codes)||codes.length<1||codes.length>50)throw Error(at('اختار من1لـ50كود.'))
 const clean=codes.map(value=>String(value).trim().toUpperCase())
 if(clean.some(value=>!/^[A-Z0-9_-]{4,32}$/.test(value))||new Set(clean).size!==clean.length)throw Error(at('الأكواد من4لـ32حرف إنجليزي أو رقم أو _ أو -، من غير تكرار.'))
 const days=Number(durationDays),uses=Number(maxUses),name=String(packageName||'').trim()
 if(!name||name.length>60||!Number.isInteger(days)||days<1||days>365||!Number.isInteger(uses)||uses<1||uses>10000)throw Error(at('راجع اسم الباقة والأيام1لـ365والاستخدامات1لـ10000.'))
 let expiry=''
 if(expiresAt){expiry=new Date(expiresAt).toISOString();if(Date.parse(expiry)<=now)throw Error(at('انتهاء الصلاحية لازم يكون في المستقبل.'))}
 return {action:'admin_create',codes:clean,packageName:name,durationDays:days,maxUses:uses,expiresAt:expiry,long:days>PROMO_MAX_DAYS}
}
export function promoExtendReview(uid,days,lang='ar'){
 const at=ar=>adminText(lang,ar)
 uid=String(uid||'').trim();days=Number(days)
 if(!uid||uid.length>128||!/^[A-Za-z0-9_-]+$/.test(uid)||!Number.isInteger(days)||days<1||days>365)throw Error(at('اكتب رقم حساب صحيح وأيام من 1 لـ365.'))
 return {action:'admin_extend',uid,addDays:days,long:days>PROMO_MAX_DAYS}
}
