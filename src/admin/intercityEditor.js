import {hasArabicIndicDigits,isValidHttpsUrl,isValidIsoDate} from '../utils/dataValidation.js'
import {OFFICIAL_OPERATORS,operatorOf,operatorOfUrl} from '../utils/officialSources.js'
import {sameService} from './serviceEditor.js'
export const INTERCITY_EDIT_FIELDS={company:'الشركة',route:'المسار',from:'مدينة المغادرة',to:'مدينة الوصول',schedule:'نص المواعيد الاسترشادي',duration:'المدة الاسترشادية',url:'رابط الحجز HTTPS'}
// A fare is money, so it is not one more text field: it travels with the date and the link someone read it from, and a
// row that already carries one keeps it - stamp and all - until the fare itself is rewritten. What gets written is
// what the operator's own page says: a plain amount, a range, or a short line carrying the class breakdown. It is
// stored as written, and refused when there is no real number in it, when a number would have to be guessed out of it,
// or when the link behind it is not the operator's own site.
export const INTERCITY_FARE_FIELDS={fare:'الأجرة',currency:'العملة'}
const PLAIN=/^\d+(?:\.\d+)?$/,RANGE=/^\d+(?:\.\d+)?\s*[-–—]\s*\d+(?:\.\d+)?$/,LETTERS=/[A-Za-z\u0600-\u06FF]/,CURRENCY=/^[A-Za-z]{3}$/
// Shapes we would have to read a number out of: a thousands separator, an exponent, hex, a stray or doubled dot, a
// leading sign. A number nobody typed is a number we made up, so these are refused rather than normalised.
const GUESSED=/\d,\d{3}|[0-9][eE][+-]?[0-9]|0[xX][0-9a-fA-F]|\d\.(?!\d)|(?:^|[^\d])\.\d|^[+-]/
export function intercityForm(row){return{...Object.fromEntries(Object.keys(INTERCITY_EDIT_FIELDS).map(k=>[k,row?.[k]||''])),fare:row?.fare==null?'':String(row.fare),currency:row?.currency||'',sourceUrl:row?.contentEdit?.sourceUrl||row?.source||'',sourceDate:row?.contentEdit?.sourceDate||''}}
// A fare is a price, so it takes the price rule the services fee rows already use, plus the part only a fare needs:
// the link has to be the operator's own site. A press report is official for nothing, and a company this list cannot
// place gets no fare until someone adds it, because "some site said so" is exactly what put a newspaper on the screen.
function fareProblem(text,company,sourceUrl){
 if(!text)throw Error('اكتب الأجرة كرقم أو نطاق أو وصف قصير فيه رقم، أو سيب خانة الأجرة زي ما هي. الأجرة المنشورة ما تتمسحش من هنا.')
 if(text.length>600)throw Error('الأجرة لحد600حرف.')
 if(hasArabicIndicDigits(text))throw Error('الأرقام العربية-الهندية مش بنحوّلها. اكتب الأجرة بأرقام إنجليزية، زي 250.')
 if(!/\d/.test(text))throw Error('الأجرة لازم يكون فيها رقم حقيقي، زي 250 أو 280-350. الوصف من غير رقم مش أجرة.')
 if(GUESSED.test(text)||(!PLAIN.test(text)&&!RANGE.test(text)&&!LETTERS.test(text)))throw Error('الأجرة فيها رقم مش مكتوب بشكل سليم، ومش بنحوّل النص لرقم. اكتب 1200 بدل 1,200، وأرقام إنجليزية عادية.')
 if(!isValidHttpsUrl(sourceUrl))throw Error('تعديل سعر أو رسم محتاج رابط HTTPS للمصدر. حطه في خانة المصدر، أو سيب الأجرة زي ما هي.')
 const operator=operatorOf(company),cited=operatorOfUrl(sourceUrl)
 if(!operator)throw Error(`تعديل سعر أو رسم محتاج مصدر رسمي من الشركة نفسها. «${String(company??'').trim()}» مش في قائمة الشركات اللي ليها مصدر رسمي: ${OFFICIAL_OPERATORS.map(row=>row.label).join('، ')}.`)
 if(!cited||cited.id!==operator.id)throw Error(`تعديل سعر أو رسم محتاج رابط HTTPS من موقع الشركة نفسها: ${operator.domain}. الخبر أو الموقع التاني مش مصدر لسعر.`)
}
// A fare is evidence for one line, not for the company's prices in general: 31 of the bundled fare texts cite the
// line page or the route search response they were read from, and the one reverse-direction pair in the data is
// priced differently in each direction. So a save that moves from or to cannot leave the old fare marked reviewed.
// The fare text itself belongs to the person, so it is kept as they left it; what goes is the stamp and the link that
// answered for the old pair, and the record keeps the pair the fare was read for.
const fareHasNumber=row=>/\d/.test(String(row?.fare??'').trim())
const hasTimetable=row=>Boolean(String(row?.schedule??'').trim()||String(row?.duration??'').trim())
export function intercityFarePairNotice(form,before,lang='ar'){
 const fare=String(form?.fare??'').trim()
 if(!fareHasNumber(before)||fare!==String(before?.fare??'').trim())return ''
 const moved=[String(form?.from??'').trim()!==String(before?.from??''),String(form?.to??'').trim()!==String(before?.to??'')]
 if(!moved.includes(true))return ''
 return lang==='en'?`This fare was read for the ${before.from} ← ${before.to} line. If the route changed, it is not documented for the new line: read it from the new line page and write its source and date, or leave it as it is and it will be saved undocumented.`:`الأجرة دي اتقريت لخط ${before.from} ← ${before.to}. لو المسار اتغيّر، مش موثقة للخط الجديد: اقرأها من صفحة الخط الجديد واكتب مصدرها وتاريخها، أو سيبها زي ما هي وهتتحفظ غير موثقة.`
}
// The timetable is read for one line the same way the fare is, and a company moves its times more often than its
// prices, so the same rule holds: the text stays as the person left it, the stamp that answered for the old pair goes,
// and the record keeps the pair it was read for.
export function intercitySchedulePairNotice(form,before,lang='ar'){
 const text=String(form?.schedule??'').trim(),duration=String(form?.duration??'').trim()
 if(!hasTimetable(before))return ''
 if(text!==String(before?.schedule??'').trim()||duration!==String(before?.duration??'').trim())return ''
 const moved=[String(form?.from??'').trim()!==String(before?.from??''),String(form?.to??'').trim()!==String(before?.to??'')]
 if(!moved.includes(true))return ''
 return lang==='en'?`These times were read for the ${before.from} ← ${before.to} line. If the route changed, they are not documented for the new line: read them from the new line page and write their source and date, or leave them as they are and they will be saved undocumented.`:`المواعيد دي اتقريت لخط ${before.from} ← ${before.to}. لو المسار اتغيّر، مش موثقة للخط الجديد: اقرأها من صفحة الخط الجديد واكتب مصدرها وتاريخها، أو سيبها زي ما هي وهتتحفظ غير موثقة.`
}
export function intercityDraft(form,before,today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'})){
 if(before&&Object.keys(INTERCITY_EDIT_FIELDS).some(k=>before[k]!=null&&typeof before[k]!=='string'))throw Error('السجل فيه بيانات غير مدعومة للتحرير النصي. مفيش حاجة اتغيّرت.')
 const patch=Object.fromEntries(Object.keys(INTERCITY_EDIT_FIELDS).map(k=>[k,String(form[k]??'').trim()]))
 if(['company','route','from','to'].some(k=>!patch[k])||Object.values(patch).some(v=>v.length>1200))throw Error('اكتب الشركة والمسار ومدينتي المغادرة والوصول. كل حقل لحد1200حرف.')
 if(patch.url&&!isValidHttpsUrl(patch.url))throw Error('رابط الحجز لازم HTTPS صحيح.')
 const fareText=String(form.fare??'').trim(),currency=String(form.currency??'').trim().toUpperCase()
 const fareChanged=fareText!==String(before?.fare??'').trim(),currencyChanged=currency!==String(before?.currency??'').trim().toUpperCase()
 if(currency&&!CURRENCY.test(currency))throw Error('العملة اختيارية، ولو مكتوبة لازم تبقى ثلاث حروف لاتينية، زي EGP.')
 if(currencyChanged&&!fareText)throw Error('العملة معناها مبلغ مكتوب. اكتب الأجرة الأول، أو سيب العملة فاضية.')
 if(fareChanged)fareProblem(fareText,patch.company,form.sourceUrl)
 if(!isValidHttpsUrl(form.sourceUrl)||!isValidIsoDate(form.sourceDate)||form.sourceDate>today)throw Error('اكتب مصدر HTTPS وتاريخ قراءة صحيح غير مستقبلي.')
 const changed=Object.keys(patch).filter(k=>patch[k]!==String(before?.[k]??''))
 if(changed.some(k=>before?.[k]&&!patch[k]))throw Error('الحقل المنشور غير الفارغ ما يتمسحش ضمنيًا.')
 if(!changed.length&&!fareChanged&&!currencyChanged)throw Error('مفيش تغيير في بيانات الرحلة.')
 const after={...before,...patch}
 // A stamp is evidence for a value. The schedule stamp answers for the timetable text and the duration, so it is dropped
 // only when one of those moved; a note, a fare or a link edit does not un-verify a timetable nobody touched.
 if(changed.includes('schedule')||changed.includes('duration'))delete after.scheduleVerifiedAt
 if(fareChanged){after.fare=fareText;after.fareVerifiedAt=form.sourceDate;after.fareSourceUrl=form.sourceUrl}
 if(currencyChanged){if(currency)after.currency=currency;else delete after.currency}
 const pairMoved=changed.includes('from')||changed.includes('to'),scheduleChanged=changed.includes('schedule')||changed.includes('duration')
 const pairReadFor=()=>({from:String(before?.from??''),to:String(before?.to??'')})
 const farePairMoved=pairMoved&&!fareChanged&&fareHasNumber(before)?pairReadFor():null
 const schedulePairMoved=pairMoved&&!scheduleChanged&&hasTimetable(before)?pairReadFor():null
 if(farePairMoved){delete after.fareVerifiedAt;delete after.fareSourceUrl}
 if(schedulePairMoved)delete after.scheduleVerifiedAt
 return{...after,contentEdit:{sourceUrl:form.sourceUrl,sourceDate:form.sourceDate,fields:[...changed,...(fareChanged?['fare']:[]),...(currencyChanged?['currency']:[])],verification:'unconfirmed',...(farePairMoved?{farePairMoved}:{}),...(schedulePairMoved?{schedulePairMoved}:{})}}
}
export async function commitIntercityEdit({transaction,ref,auditRef,expected,after,actor,timestamp}){
 const fresh=await transaction.get(ref)
 if(!fresh.exists()||!sameService(fresh.data(),expected))throw Error('السجل اتغيّر أو اتشال. ألغِ المراجعة وحدّث القائمة. المسودة لسه موجودة.')
 transaction.set(ref,after)
 transaction.set(auditRef,{action:'intercity_record_edit',target:ref.id,by:actor,ts:timestamp,before:expected,after})
}
