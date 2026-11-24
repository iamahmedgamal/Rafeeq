import {isValidHttpsUrl,isValidIsoDate} from '../utils/dataValidation.js'
import {sameService} from './serviceEditor.js'
export const HUB_EDIT_FIELDS={routes:'الوجهات والخطوط، سطر لكل وجهة',note:'ملاحظة الموقف'}
export function hubForm(row){return{routes:(Array.isArray(row?.routes)?row.routes:Array.isArray(row?.lines)?row.lines:[]).join('\n'),note:row?.note||'',sourceUrl:row?.contentEdit?.sourceUrl||'',sourceDate:row?.contentEdit?.sourceDate||''}}
export function hubDraft(form,before,today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})){
 const routeKey=Array.isArray(before?.routes)?'routes':'lines'
 if(before?.type!=='hub'||typeof before.hub!=='string'||!Array.isArray(before[routeKey])||before[routeKey].some(v=>typeof v!=='string')||before.note!=null&&typeof before.note!=='string')throw Error('التحرير متاح لخطوط وملاحظات موقف موجود ببيانات نصية سليمة فقط.')
 const routes=String(form.routes??'').split('\n').map(v=>v.trim()).filter(Boolean),note=String(form.note??'').trim()
 if(!routes.length||routes.length>80||routes.some(v=>v.length>250)||note.length>1600)throw Error('اكتب وجهة واحدة على الأقل، حتى80وجهة. الوجهة250حرف والملاحظة1600.')
 if(new Set(routes).size!==routes.length)throw Error('فيه وجهات مكررة في المسودة. راجعها قبل الحفظ.')
 if(before.note&&!note)throw Error('الملاحظة المنشورة ما تتمسحش ضمنيًا.')
 if(!isValidHttpsUrl(form.sourceUrl)||!isValidIsoDate(form.sourceDate)||form.sourceDate>today)throw Error('اكتب مصدر HTTPS وتاريخ قراءة صحيح غير مستقبلي.')
 const fields=[];if(!sameService(routes,before[routeKey]))fields.push(routeKey);if(note!==String(before.note??''))fields.push('note')
 if(!fields.length)throw Error('مفيش تغيير في خطوط أو ملاحظات الموقف.')
 const after={...before,[routeKey]:routes,note,contentEdit:{sourceUrl:form.sourceUrl,sourceDate:form.sourceDate,fields,verification:'unconfirmed'}}
 delete after.fareVerifiedAt;delete after.scheduleVerifiedAt
 return after
}
export async function commitHubEdit({transaction,ref,auditRef,expected,after,actor,timestamp}){
 const fresh=await transaction.get(ref)
 if(!fresh.exists()||!sameService(fresh.data(),expected))throw Error('السجل اتغيّر أو اتشال. ألغِ المراجعة وحدّث القائمة. المسودة لسه موجودة.')
 transaction.set(ref,after)
 transaction.set(auditRef,{action:'transit_hub_edit',target:ref.id,by:actor,ts:timestamp,before:expected,after})
}
