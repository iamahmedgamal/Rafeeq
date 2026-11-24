import {isValidHttpsUrl,isValidIsoDate} from '../utils/dataValidation.js'
import {sameService} from './serviceEditor.js'
export const INTERCITY_EDIT_FIELDS={company:'الشركة',route:'المسار',from:'مدينة المغادرة',to:'مدينة الوصول',schedule:'نص المواعيد الاسترشادي',duration:'المدة الاسترشادية',url:'رابط الحجز HTTPS'}
export function intercityForm(row){return{...Object.fromEntries(Object.keys(INTERCITY_EDIT_FIELDS).map(k=>[k,row?.[k]||''])),sourceUrl:row?.contentEdit?.sourceUrl||row?.source||'',sourceDate:row?.contentEdit?.sourceDate||''}}
export function intercityDraft(form,before,today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})){
 if(before&&Object.keys(INTERCITY_EDIT_FIELDS).some(k=>before[k]!=null&&typeof before[k]!=='string'))throw Error('السجل فيه بيانات غير مدعومة للتحرير النصي. مفيش حاجة اتغيّرت.')
 const patch=Object.fromEntries(Object.keys(INTERCITY_EDIT_FIELDS).map(k=>[k,String(form[k]??'').trim()]))
 if(['company','route','from','to'].some(k=>!patch[k])||Object.values(patch).some(v=>v.length>1200))throw Error('اكتب الشركة والمسار ومدينتي المغادرة والوصول. كل حقل لحد1200حرف.')
 if(patch.url&&!isValidHttpsUrl(patch.url))throw Error('رابط الحجز لازم HTTPS صحيح.')
 if(!isValidHttpsUrl(form.sourceUrl)||!isValidIsoDate(form.sourceDate)||form.sourceDate>today)throw Error('اكتب مصدر HTTPS وتاريخ قراءة صحيح غير مستقبلي.')
 const changed=Object.keys(patch).filter(k=>patch[k]!==String(before?.[k]??''))
 if(changed.some(k=>before?.[k]&&!patch[k]))throw Error('الحقل المنشور غير الفارغ ما يتمسحش ضمنيًا.')
 if(!changed.length)throw Error('مفيش تغيير في بيانات الرحلة.')
 const after={...before,...patch};delete after.fareVerifiedAt;delete after.scheduleVerifiedAt
 return{...after,contentEdit:{sourceUrl:form.sourceUrl,sourceDate:form.sourceDate,fields:changed,verification:'unconfirmed'}}
}
export async function commitIntercityEdit({transaction,ref,auditRef,expected,after,actor,timestamp}){
 const fresh=await transaction.get(ref)
 if(!fresh.exists()||!sameService(fresh.data(),expected))throw Error('السجل اتغيّر أو اتشال. ألغِ المراجعة وحدّث القائمة. المسودة لسه موجودة.')
 transaction.set(ref,after)
 transaction.set(auditRef,{action:'intercity_record_edit',target:ref.id,by:actor,ts:timestamp,before:expected,after})
}
