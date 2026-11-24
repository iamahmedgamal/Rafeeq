import {isValidHttpsUrl,isValidIsoDate} from '../utils/dataValidation.js'
export const TRAIN_EDIT_FIELDS={trainClass:'درجة القطار المكتوبة',line:'وصف مسار القطار',dep:'قيام القطار الاسترشادي',arr:'وصول القطار الاسترشادي'}
export function trainForm(row){return{...Object.fromEntries(Object.keys(TRAIN_EDIT_FIELDS).map(k=>[k,row?.[k]||''])),sourceUrl:row?.contentEdit?.sourceUrl||'',sourceDate:row?.contentEdit?.sourceDate||''}}
export function trainDraft(form,before,today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})){
 if(before?.type!=='train'||typeof before.no!=='string'||!before.no||Object.keys(TRAIN_EDIT_FIELDS).some(k=>before[k]!=null&&typeof before[k]!=='string')||!Array.isArray(before.stops)||before.stops.length<2||before.stops.some(s=>typeof s!=='string'))throw Error('التحرير متاح لقطار سحابي بهوية ومحطات نصية سليمة فقط.')
 const patch=Object.fromEntries(Object.keys(TRAIN_EDIT_FIELDS).map(k=>[k,String(form[k]??'').trim()]))
 if(!patch.line||Object.values(patch).some(v=>v.length>450))throw Error('اكتب وصف المسار، وكل حقل حتى450حرف.')
 if(!isValidHttpsUrl(form.sourceUrl)||!isValidIsoDate(form.sourceDate)||form.sourceDate>today)throw Error('اكتب مصدر HTTPS وتاريخ قراءة صحيح غير مستقبلي.')
 const changed=Object.keys(patch).filter(k=>patch[k]!==String(before[k]??''))
 if(changed.some(k=>before[k]&&!patch[k]))throw Error('الحقل المنشور غير الفارغ ما يتمسحش ضمنيًا.')
 if(!changed.length)throw Error('مفيش تغيير في بيانات القطار.')
 const after={...before,...patch,currentOperationConfirmed:false,contentEdit:{sourceUrl:form.sourceUrl,sourceDate:form.sourceDate,fields:changed,verification:'unconfirmed'}}
 delete after.scheduleVerifiedAt;delete after.priceVerifiedAt;delete after.fareVerifiedAt
 return after
}
