import {PUBLIC_BUSES} from '../data/transit.js'
import {isValidHttpsUrl,isValidIsoDate} from '../utils/dataValidation.js'
import {sameService} from './serviceEditor.js'
import {hubHasPricedFare} from '../utils/microbusFareRows.js'
export const BUS_EDIT_FIELDS={route:'نص مسار الأتوبيس',note:'ملاحظة الخط'}
export const HUB_EDIT_FIELDS={routes:'الوجهات والخطوط، سطر لكل وجهة',note:'ملاحظة الموقف'}
// An empty fare is a legitimate state: it says the row has no price yet. A fare that is written has to be a real one.
export const HUB_FARE_FIELDS={fare:'أجرة الموقف',currency:'العملة'}
export function hubForm(row){return{routes:(Array.isArray(row?.routes)?row.routes:Array.isArray(row?.lines)?row.lines:[]).join('\n'),note:row?.note||'',fare:row?.fare==null?'':String(row.fare),currency:row?.currency||'',sourceUrl:row?.contentEdit?.sourceUrl||row?.fareSourceUrl||'',sourceDate:row?.contentEdit?.sourceDate||''}}
export function hubDraft(form,before,today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})){
 const routeKey=Array.isArray(before?.routes)?'routes':'lines'
 if(before?.type!=='hub'||typeof before.hub!=='string'||!Array.isArray(before[routeKey])||before[routeKey].some(v=>typeof v!=='string')||before.note!=null&&typeof before.note!=='string')throw Error('التحرير متاح لخطوط وملاحظات موقف موجود ببيانات نصية سليمة فقط.')
 const routes=String(form.routes??'').split('\n').map(v=>v.trim()).filter(Boolean),note=String(form.note??'').trim()
 if(!routes.length||routes.length>80||routes.some(v=>v.length>250)||note.length>1600)throw Error('اكتب وجهة واحدة على الأقل، حتى80وجهة. الوجهة250حرف والملاحظة1600.')
 if(new Set(routes).size!==routes.length)throw Error('فيه وجهات مكررة في المسودة. راجعها قبل الحفظ.')
 if(before.note&&!note)throw Error('الملاحظة المنشورة ما تتمسحش ضمنيًا.')
 if(!isValidHttpsUrl(form.sourceUrl)||!isValidIsoDate(form.sourceDate)||form.sourceDate>today)throw Error('اكتب مصدر HTTPS وتاريخ قراءة صحيح غير مستقبلي.')
 const fareText=String(form.fare??'').trim(),currency=String(form.currency??'').trim().toUpperCase()
 const fareChanged=fareText!==String(before?.fare??'').trim(),currencyChanged=currency!==String(before?.currency??'').trim().toUpperCase()
 if(currency&&!/^[A-Za-z]{3}$/.test(currency))throw Error('العملة اختيارية، ولو مكتوبة لازم تبقى ثلاث حروف لاتينية، زي EGP.')
 if(currencyChanged&&!fareText)throw Error('العملة معناها مبلغ مكتوب. اكتب الأجرة الأول، أو سيب العملة فاضية.')
 // A fare is money: it needs a number a person can pay, and the page and day it was read from. «حسب التعريفة» is not a
 // price, so the editor refuses it here rather than letting a placeholder look finished.
 if(fareChanged&&!fareText)throw Error('الأجرة المنشورة ما تتمسحش ضمنويًا. لو مش متأكد منها سيبها زي ما هي.')
 if(fareChanged&&!hubHasPricedFare(fareText))throw Error('الأجرة لازم يكون فيها رقم حقيقي، زي 8 أو 8.5. «حسب التعريفة» مش سعر.')
 const fields=[];if(!sameService(routes,before[routeKey]))fields.push(routeKey);if(note!==String(before.note??''))fields.push('note')
 if(fareChanged)fields.push('fare');if(currencyChanged)fields.push('currency')
 if(!fields.length)throw Error('مفيش تغيير في خطوط أو ملاحظات الموقف أو الأجرة.')
 const after={...before,[routeKey]:routes,note,contentEdit:{sourceUrl:form.sourceUrl,sourceDate:form.sourceDate,fields,verification:'unconfirmed'}}
 if(fareChanged){after.fare=fareText;if(currency)after.currency=currency;else delete after.currency
  // The fare now carries the read it came from; the routes' own stamp is untouched by a fare save.
  after.fareVerifiedAt=form.sourceDate;after.fareSourceUrl=form.sourceUrl}
 // Only the stamp whose own field moved is dropped: a save that did not touch the route list does not un-verify it.
 if(fields.includes(routeKey))delete after.scheduleVerifiedAt
 return after
}
export async function commitHubEdit({transaction,ref,auditRef,expected,after,actor,timestamp}){
 const fresh=await transaction.get(ref)
 if(!fresh.exists()||!sameService(fresh.data(),expected))throw Error('السجل اتغيّر أو اتشال. ألغِ المراجعة وحدّث القائمة. المسودة لسه موجودة.')
 transaction.set(ref,after)
 transaction.set(auditRef,{action:expected.type==='bus'?'transit_bus_edit':'transit_hub_edit',target:ref.id,by:actor,ts:timestamp,before:expected,after})
}

export function busForm(row){return{route:row?.route||'',note:row?.note||'',sourceUrl:row?.contentEdit?.sourceUrl||'',sourceDate:row?.contentEdit?.sourceDate||''}}
// A correction binds to a bundled row by its number, and the number no longer has to look like «نقل جماعي 49»: that
// shape was the only row family the editor would let anyone correct, so 464 of the 640 rows could not be edited at all.
// What still decides is the binding: the row says which number it targets, it prints that same number, exactly one
// bundled row prints it, and the source it carries is an https document with a real date.
export function validBoundBus(before){return before?.type==='bus'&&typeof before.targetNo==='string'&&!!before.targetNo.trim()&&before.no===before.targetNo&&PUBLIC_BUSES.filter(row=>row.no===before.targetNo).length===1&&isValidHttpsUrl(before.source)&&isValidIsoDate(before.sourceDocumentDate)}
export function busDraft(form,before,today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})){
 if(before?.type!=='bus'||before.targetNo!==undefined&&!validBoundBus(before)||typeof before.no!=='string'||!before.no||typeof before.route!=='string'||before.note!=null&&typeof before.note!=='string')throw Error('السجل لازم يكون خط مستقل سليم أو تصحيح مرتبط بهوية نقل جماعي أصلية ومصدر مؤرخ. الهوية والمصدر الأصلي مش بيتغيروا هنا.')
 const route=String(form.route??'').trim(),note=String(form.note??'').trim()
 if(!route||route.length>450||note.length>1600||before.note&&!note)throw Error('اكتب مسارًا حتى450حرف وملاحظة حتى1600، من غير مسح ملاحظة منشورة ضمنيًا.')
 if(!isValidHttpsUrl(form.sourceUrl)||!isValidIsoDate(form.sourceDate)||form.sourceDate>today)throw Error('اكتب مصدر HTTPS وتاريخ قراءة صحيح غير مستقبلي.')
 const fields=[];if(route!==before.route)fields.push('route');if(note!==String(before.note??''))fields.push('note');if(!fields.length)throw Error('مفيش تغيير في مسار أو ملاحظة الخط.')
 const after={...before,route,note,currentOperationConfirmed:false,contentEdit:{sourceUrl:form.sourceUrl,sourceDate:form.sourceDate,fields,verification:'unconfirmed'}}
 // Same rule as the hub, intercity and train editors: a stamp is evidence for a value, so only the stamp whose own field
 // moved is dropped. This editor does not touch the fare, so the fare's day stays; a note-only save un-verifies nothing.
 if(fields.includes('route'))delete after.scheduleVerifiedAt
 return after
}

export const NEW_HUB_FIELDS={hub:'اسم الموقف',city:'مدينة الموقف',...HUB_EDIT_FIELDS}
export const NEW_BUS_FIELDS={no:'رقم أو اسم خط الأتوبيس',...BUS_EDIT_FIELDS}
export function independentTransitDraft(form,type,today){
 if(!['hub','bus'].includes(type))throw Error('نوع سجل غير مدعوم.')
 if(type==='hub'){
  const hub=String(form.hub??'').trim(),city=String(form.city??'').trim()
  if(!hub||!city||hub.length>250||city.length>120)throw Error('اكتب اسم موقف ومدينة واضحين.')
  return hubDraft(form,{type:'hub',hub,city,routes:[],note:''},today)
 }
 const no=String(form.no??'').trim()
 if(!no||no.length>120)throw Error('اكتب رقم أو اسم الخط حتى120حرف.')
 return busDraft(form,{type:'bus',no,route:'',note:''},today)
}
