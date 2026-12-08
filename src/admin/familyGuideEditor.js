import {isValidHttpsUrl,isValidIsoDate} from '../utils/dataValidation.js'
import {sameService} from './serviceEditor.js'
export const FAMILY_GUIDE_FIELDS={q:'السؤال',a:'الإجابة',age:'الفئة العمرية المذكورة'}
export function familyGuideForm(row){return{q:row?.q||'',a:row?.a||'',age:row?.age||'',sourceUrl:row?.contentEdit?.sourceUrl||row?.sourceUrl||'',sourceDate:row?.contentEdit?.sourceDate||''}}
export function familyGuideDraft(form,before,today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})){
 if(before&&(before.type!=null&&before.type!=='qa'||typeof before.q!=='string'||typeof before.a!=='string'||before.age!=null&&typeof before.age!=='string'))throw Error('التحرير متاح لسجلات سؤال وإجابة فقط. السجل غير المدعوم يفضل محفوظ زي ما هو.')
 const patch=Object.fromEntries(Object.keys(FAMILY_GUIDE_FIELDS).map(k=>[k,String(form[k]??'').trim()]))
 if(!patch.q||!patch.a||patch.q.length>300||patch.a.length>5000||patch.age.length>120)throw Error('اكتب السؤال والإجابة. السؤال لحد300حرف والإجابة5000والعمر120.')
 if(before?.age&&!patch.age)throw Error('الفئة العمرية المنشورة ما تتمسحش ضمنيًا.')
 if(!isValidHttpsUrl(form.sourceUrl)||!isValidIsoDate(form.sourceDate)||form.sourceDate>today)throw Error('اكتب مصدر HTTPS وتاريخ قراءة صحيح غير مستقبلي.')
 const changed=Object.keys(patch).filter(k=>patch[k]!==String(before?.[k]??''))
 if(!changed.length)throw Error('مفيش تغيير في نص الإرشاد.')
 return{...before,...(!before?{type:'qa'}:{}),...patch,contentEdit:{sourceUrl:form.sourceUrl,sourceDate:form.sourceDate,fields:changed,verification:'unconfirmed'}}
}
export async function commitFamilyGuideEdit({transaction,ref,auditRef,expected,after,actor,timestamp}){
 const fresh=await transaction.get(ref)
 if(!sameService(fresh.exists()?fresh.data():null,expected))throw Error('الإرشاد اتغيّر أو اتشال. ألغِ المراجعة وحدّث القائمة. المسودة لسه موجودة.')
 transaction.set(ref,after)
 transaction.set(auditRef,{action:expected===null?'family_guide_create':'family_guide_edit',target:ref.id,by:actor,ts:timestamp,before:expected,after})
}
