import { BUILTIN, EMERGENCY } from '../data/services.js'
import { HEALTH_FEATURES } from './features.js'
import { METRO_STATIONS, INTERCITY_BUSES } from '../data/transit.js'
import { SCHOOLS } from '../data/schools.js'

const normalize = value => String(value||'').toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ًٌٍَُِّْ]/g,'').trim()

export function maskPrivateQuestion(value) {
  return String(value||'')
    .replace(/[0-9٠-٩۰-۹][0-9٠-٩۰-۹ .-]{9,}[0-9٠-٩۰-۹]/g,'[رقم محجوب]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,'[بريد محجوب]')
}

export function localSmartAnswer(value, lang='ar') {
  const question=normalize(value)
  const en=lang==='en'||(/[a-z]/i.test(question)&&!/[\u0600-\u06ff]/.test(question))
  const say=(arabic,english)=>en?english:arabic
  if (/جرعه|جرعات|وصفه طبي|dose|dosage|prescription|diagnos/i.test(question)) {
    return say((HEALTH_FEATURES?'اسأل الطبيب أو الصيدلي عن الجرعة والعلاج. قسم «بيتك» يساعدك تسجّل تعليمات الطبيب وتتابعها.':'اسأل الطبيب أو الصيدلي عن الجرعة والعلاج.'),(HEALTH_FEATURES?'Ask your doctor or pharmacist about doses or treatments. Family care can help you track their instructions.':'Ask your doctor or pharmacist about doses or treatments.'))
  }
  if (/طوارئ|اسعاف|نجده|مطافي|حريق|emergency|ambulance/.test(question)) {
    return say('أهم أرقام الطوارئ في مصر:','Emergency contacts in Egypt:')+'\n'+EMERGENCY.slice(0,5).map(([name,number])=>`• ${name}: ${number}`).join('\n')
  }
  const serviceId=[
    ['id',/بطاقتي|بطاقه|رقم قومي|سجل مدني|national id/],
    ['passport',/باسبور|جواز سفر|جوازات|passport/],
    ['criminal-record',/فيش|صحيفه الحاله|تشبيه|criminal record/],
    ['notary',/توكيل|شهر عقاري|notary/]
  ].find(([,pattern])=>pattern.test(question))?.[0]
  const service=BUILTIN.find(row=>row.id===serviceId)
  if(service){
    const date=service.checkedAt||say('غير مسجل','Unavailable')
    return [service.name,say('افتح قسم الخدمات الحكومية عشان تراجع الأوراق وطريقة التقديم.','Open Government services to check the paperwork and application steps.'),say('تاريخ قراءة الصفحة الرسمية (مش تأكيد لكل بيانات الخدمة)','Official page read on (not a check of every field)')+' '+date+(service.unresolvedFields?.length?' · '+say('غير محسوم: ','Unresolved: ')+service.unresolvedFields.join(', '):''),service.link||''].filter(Boolean).join('\n')
  }
  if (/رمسيس|محطه مصر|الشهداء|ramses/.test(question)) {
    return say('محطة «الشهداء» بتخدم ميدان رمسيس. راجع تفاصيل المسار والتعريفة في قسم المواصلات.','Al-Shohadaa metro serves Ramses Square. Check the route and fare in Transit.')
  }
  const station=METRO_STATIONS.find(row=>normalize(row.name).length>3&&question.includes(normalize(row.name)))
  if(station) return say(`محطة «${station.name}» في دليل المترو. افتح المواصلات عشان تحدد البداية والنهاية وتراجع المسار.`,`“${station.name}” is in the metro directory. Open Transit to select your origin and destination.`)
  const route=INTERCITY_BUSES.find(row=>row.route&&question.includes(normalize(row.route)))
  if(route||/سوبر جيت|جو باص|بلو باص|سفر|train|bus|metro|transit|مواصلات|قطار|مترو/.test(question)){
    return say('افتح قسم المواصلات وحدد منين لفين. اتأكد من الميعاد والسعر عند شركة النقل قبل ما تحجز.','Open Transit and choose your origin and destination. Confirm fares and schedules with the operator before booking.')
  }
  const school=SCHOOLS.find(row=>normalize(row.name).length>5&&question.includes(normalize(row.name)))
  if(school||/مدرسه|مدارس|مصروفات|school/.test(question)) {
    return say('افتح قسم المدارس وابحث باسم المدرسة والمنطقة. راجع المصروفات مع إدارة المدرسة.','Open Schools and search by name and area. Confirm fees directly with the school.')
  }
  return say('اكتب اسم الخدمة أو نقطة البداية والنهاية. تقدر كمان تستخدم بحث الرئيسية عشان تفتح القسم بنفسك.','Enter the service name or your origin and destination. You can also open a section from the home search.')
}
