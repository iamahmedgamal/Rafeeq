import {sameService} from './serviceEditor.js'
import {OWNER_EMAILS} from '../config.js'
export const STAFF_PERMS={users:'توثيق الحسابات، مع صلاحية التذاكر لفتح الملف',ai:'سجل وإدارة المساعد (بيانات خاصة)',services:'تعديل الخدمات والأسعار',catalog:'المدارس والمواصلات',payments:'مراجعة طلبات الدفع',tickets:'التذاكر وخدمة العملاء',outbound:'الرسائل والإشعارات',community:'مراجعة المجتمع وسجل النقاط',analytics:'الاطلاع على الإحصائيات',settings:'إعدادات التطبيق'}
export const STAFF_PRESETS={support:{tickets:true,outbound:true,analytics:true},editor:{services:true,catalog:true,analytics:true},full:{services:true,catalog:true,tickets:true,outbound:true,analytics:true,payments:true,settings:true}}
// The root list is imported, not copied: a second copy of the three addresses is a second thing to keep in step,
// and this one decides whether an owner's staff record can be edited at all.
const owners=new Set(OWNER_EMAILS.map(value=>String(value).trim().toLowerCase()))
export const staffEmail=v=>String(v||'').trim().toLowerCase()
export function staffDraft({email,role,perms},before,actor){
 email=staffEmail(email)
 if(before&&(typeof before!=='object'||Array.isArray(before)||before.perms!=null&&(typeof before.perms!=='object'||Array.isArray(before.perms))))throw Error('سجل الصلاحيات القديم غير مدعوم للتحرير. مفيش تغيير حصل.')
 if(!/^[^\s/@]+@[^\s/@]+\.[^\s/@]+$/.test(email)||email.length>254)throw Error('اكتب بريد صحيح، من غير شرطة مائلة.')
 if(owners.has(email))throw Error('حساب المالك الأساسي مش بيتعدل أو يتشال من الشاشة دي.')
 if(email===staffEmail(actor.email))throw Error('عدّل صلاحيات حسابك من حساب إدارة تاني عشان ما تقفلش دخولك.')
 if(!['superadmin','admin','community_mod','moderator'].includes(role))throw Error('دور غير مدعوم.')
 if(actor.role!=='owner'&&(actor.role!=='superadmin'||!['admin','moderator'].includes(role)||before&&!['admin','moderator'].includes(before.role)))throw Error('الدور ده يحتاج المالك، حسب حدود الصلاحيات الحالية.')
 // Keep unknown data and permissions, never silently erase legacy grants during a visible-field edit.
 const next={...before,role,perms:role==='superadmin'?{}:{...before?.perms,...Object.fromEntries(Object.keys(STAFF_PERMS).map(k=>[k,perms?.[k]===true]))}}
 if(sameService(next,before))throw Error('مفيش تغيير في حساب المشرف.')
 return {email,after:next}
}
export async function commitStaffChange({transaction,ref,auditRef,expected,after,actor,timestamp}){
 if(owners.has(ref.id)||ref.id===staffEmail(actor.email))throw Error('الحساب ده محمي من تعديل نفسه أو حذف نفسه.')
 const fresh=await transaction.get(ref),before=fresh.exists()?fresh.data():null
 if(!sameService(before,expected))throw Error('صلاحيات المشرف اتغيّرت. ألغِ المراجعة وأعد تحميل الحساب.')
 if(actor.role!=='owner'&&(actor.role!=='superadmin'||before&&!['admin','moderator'].includes(before.role)||after&&!['admin','moderator'].includes(after.role)))throw Error('الإجراء ده يحتاج المالك.')
 if(after===null)transaction.delete(ref);else transaction.set(ref,after)
 transaction.set(auditRef,{action:after===null?'staff_remove':'staff_save',target:ref.id,before,after,by:actor.email,ts:timestamp})
}
