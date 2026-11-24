import {isValidHttpsUrl} from '../utils/dataValidation.js'
import {sameService} from './serviceEditor.js'
export const SCHOOL_EDIT_FIELDS={name:'اسم المدرسة',type:'نوع المدرسة',gov:'المحافظة',area:'المنطقة',address:'العنوان',phone:'التليفون',url:'الموقع HTTPS',fees:'نص المصروفات الاسترشادي'}
export function schoolEditorForm(row){return {...Object.fromEntries(Object.keys(SCHOOL_EDIT_FIELDS).map(k=>[k,row?.[k]==null?'':String(row[k])])),sourceUrl:row?.schoolEdit?.sourceUrl||'',sourceDate:row?.schoolEdit?.sourceDate||''}}
export function schoolEditorDraft(form,before,today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})){
 if(before&&(!before.name||before.items||Object.keys(SCHOOL_EDIT_FIELDS).some(k=>before[k]!=null&&!['string','number'].includes(typeof before[k]))))throw Error('سجل غير مدعوم للتحرير الفردي.')
 const patch=Object.fromEntries(Object.keys(SCHOOL_EDIT_FIELDS).map(k=>[k,String(form[k]??'').trim()]))
 if(!patch.name||Object.values(patch).some(v=>v.length>1200))throw Error('اكتب الاسم، وكل حقل لحد1200حرف.')
 if(patch.url&&!isValidHttpsUrl(patch.url))throw Error('الموقع لازم HTTPS صحيح.')
 if(!isValidHttpsUrl(form.sourceUrl)||!/^\d{4}-\d{2}-\d{2}$/.test(form.sourceDate)||!Number.isFinite(Date.parse(form.sourceDate))||new Date(form.sourceDate).toISOString().slice(0,10)!==form.sourceDate||form.sourceDate>today)throw Error('اكتب مصدر HTTPS وتاريخ قراءة صحيح غير مستقبلي.')
 const changed=Object.keys(patch).filter(k=>patch[k]!==String(before?.[k]??''))
 if(changed.some(k=>before?.[k]!=null&&String(before[k])!==''&&!patch[k]))throw Error('الحقل المنشور غير الفارغ ما يتمسحش ضمنيًا. اكتب قيمة بديلة واضحة أو ألغِ التعديل.')
 if(!changed.length)throw Error('مفيش تغيير في بيانات المدرسة.')
 const fieldSources={...before?.fieldSources};for(const key of changed)delete fieldSources[key]
 return {after:{...before,...patch,...(changed.some(k=>['name','address','area','gov'].includes(k))?{coordinatesVerified:false}:{}),fieldSources,schoolEdit:{sourceUrl:form.sourceUrl,sourceDate:form.sourceDate,fields:[...new Set([...(Array.isArray(before?.schoolEdit?.fields)?before.schoolEdit.fields:[]),...changed])],verification:'unconfirmed'}},changed}
}
export async function commitSchoolEdit({transaction,ref,auditRef,expected,after,actor,timestamp}){
 const fresh=await transaction.get(ref),before=fresh.exists()?fresh.data():null
 if(!sameService(before,expected))throw Error('المدرسة اتغيّرت. ألغِ المراجعة وحدّث القائمة قبل المحاولة. المسودة لسه موجودة.')
 transaction.set(ref,after)
 transaction.set(auditRef,{action:'school_directory_edit',target:ref.id,by:actor,ts:timestamp,before,after})
}
