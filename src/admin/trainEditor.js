import {isValidHttpsUrl,isValidIsoDate} from '../utils/dataValidation.js'
import {isTrainPriceSource} from '../utils/intercityFareRule.js'
export const TRAIN_EDIT_FIELDS={trainClass:'درجة القطار المكتوبة',line:'وصف مسار القطار',dep:'قيام القطار الاسترشادي',arr:'وصول القطار الاسترشادي'}
// A ticket price is money, so it travels with the day it was read and the portal page it was read from, exactly like
// the intercity fare. It is stored as the portal printed it and refused when there is no real number in it.
export const TRAIN_PRICE_FIELDS={price:'سعر التذكرة',currency:'العملة'}
const PLAIN=/^\d+(?:\.\d+)?$/,RANGE=/^\d+(?:\.\d+)?\s*[-–—]\s*\d+(?:\.\d+)?$/,LETTERS=/[A-Za-z\u0600-\u06FF]/,CURRENCY=/^[A-Za-z]{3}$/
const GUESSED=/\d,\d{3}|[0-9][eE][+-]?[0-9]|0[xX][0-9a-fA-F]|\d\.(?!\d)|(?:^|[^\d])\.\d|^[+-]/
const ARABIC_INDIC=/[٠-٩۰-۹]/
function priceProblem(text){
 if(!text)return 'اكتب سعر التذكرة كرقم أو نطاق أو وصف قصير فيه رقم، أو سيب خانة السعر زي ما هي.'
 if(text.length>600)return 'سعر التذكرة لحد 600 حرف.'
 if(ARABIC_INDIC.test(text))return 'الأرقام العربية-الهندية مش بنحوّلها. اكتب السعر بأرقام إنجليزية، زي 250.'
 if(!/\d/.test(text))return 'السعر لازم يكون فيه رقم حقيقي، زي 250 أو 180-320. الوصف من غير رقم مش سعر.'
 if(GUESSED.test(text)||(!PLAIN.test(text)&&!RANGE.test(text)&&!LETTERS.test(text)))return 'السعر فيه رقم مش مكتوب بشكل سليم، ومش بنحوّل النص لرقم. اكتب 1200 بدل 1,200، وأرقام إنجليزية عادية.'
 return ''
}
export function trainForm(row){return{...Object.fromEntries(Object.keys(TRAIN_EDIT_FIELDS).map(k=>[k,row?.[k]||''])),price:row?.price==null?'':String(row.price),currency:row?.currency||'',sourceUrl:row?.contentEdit?.sourceUrl||row?.priceSourceUrl||'',sourceDate:row?.contentEdit?.sourceDate||''}}
export function trainDraft(form,before,today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})){
 if(before?.type!=='train'||typeof before.no!=='string'||!before.no||Object.keys(TRAIN_EDIT_FIELDS).some(k=>before[k]!=null&&typeof before[k]!=='string')||!Array.isArray(before.stops)||before.stops.length<2||before.stops.some(s=>typeof s!=='string'))throw Error('التحرير متاح لقطار سحابي بهوية ومحطات نصية سليمة فقط.')
 const patch=Object.fromEntries(Object.keys(TRAIN_EDIT_FIELDS).map(k=>[k,String(form[k]??'').trim()]))
 if(!patch.line||Object.values(patch).some(v=>v.length>450))throw Error('اكتب وصف المسار، وكل حقل حتى450حرف.')
 const priceText=String(form.price??'').trim(),currency=String(form.currency??'').trim().toUpperCase()
 const priceChanged=priceText!==String(before?.price??'').trim(),currencyChanged=currency!==String(before?.currency??'').trim().toUpperCase()
 if(currency&&!CURRENCY.test(currency))throw Error('العملة اختيارية، ولو مكتوبة لازم تبقى ثلاث حروف لاتينية، زي EGP.')
 if(currencyChanged&&!priceText)throw Error('العملة معناها مبلغ مكتوب. اكتب السعر الأول، أو سيب العملة فاضية.')
 if(priceChanged){
  const problem=priceProblem(priceText)
  if(problem)throw Error(problem)
  if(!isTrainPriceSource(form.sourceUrl))throw Error('سعر التذكرة محتاج رابط HTTPS من بوابة حجز السكة الحديد (obs.enr.gov.eg). الخبر أو الموقع التاني مش مصدر لسعر.')
 }
 if(!isValidHttpsUrl(form.sourceUrl)||!isValidIsoDate(form.sourceDate)||form.sourceDate>today)throw Error('اكتب مصدر HTTPS وتاريخ قراءة صحيح غير مستقبلي.')
 const changed=Object.keys(patch).filter(k=>patch[k]!==String(before[k]??''))
 if(changed.some(k=>before[k]&&!patch[k]))throw Error('الحقل المنشور غير الفارغ ما يتمسحش ضمنيًا.')
 if(!changed.length&&!priceChanged&&!currencyChanged)throw Error('مفيش تغيير في بيانات القطار.')
 const after={...before,...patch,currentOperationConfirmed:false}
 if(priceChanged){after.price=priceText;after.priceVerifiedAt=form.sourceDate;after.priceSourceUrl=form.sourceUrl}
 if(currencyChanged){if(currency)after.currency=currency;else delete after.currency}
 // A stamp is evidence for a value. Saving a row whose times did not change does not un-verify the times, and saving
 // a row whose price did not change does not un-verify the price. Only the stamp whose own field moved is dropped,
 // and the price gets its new stamp from the read it was just taken from.
 if(changed.includes('dep')||changed.includes('arr'))delete after.scheduleVerifiedAt
 after.contentEdit={sourceUrl:form.sourceUrl,sourceDate:form.sourceDate,fields:[...changed,...(priceChanged?['price']:[]),...(currencyChanged?['currency']:[])],verification:'unconfirmed'}
 return after
}
