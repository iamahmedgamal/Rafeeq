import {dmy} from './dateFormat.js'
import {ENR_SAMPLE, ENR_SAMPLE_FARES, ENR_SAMPLE_FARES_SOURCED} from '../data/enrSampleFares.js'
import {ENR_TIME_CONFLICTS_1124,ENR_CONFLICT_DATES} from '../data/enrTimeConflicts.js'

const DIGITS=/[٠-٩]/g
const toMinutes=value=>{
  const text=String(value??'').replace(DIGITS,c=>String(c.charCodeAt(0)-1632))
  const m=text.match(/^\s*(\d{1,2}):(\d{2})\s*([صم])?\s*$/)
  if(!m)return null
  let h=Number(m[1]);const min=Number(m[2])
  if(m[3]){h=h%12+(m[3]==='م'?12:0)}
  return h*60+min
}
const isCairoOrigin=stop=>/رمسيس|^القاهرة/.test(String(stop||''))
const cityOf=stop=>isCairoOrigin(stop)?'القاهرة':String(stop||'').replace(/\s*\(.*\)\s*$/,'').trim()
const trainNumber=no=>String(no||'').match(/^\s*(\d+)/)?.[1]||''
const MAX_DEP_GAP_MIN=15

// Only exact matches count: same train number, same origin city, a destination that is one of the
// train's recorded stops, and a departure within 15 minutes of the recorded one (or no departure recorded in the sample). Anything else stays
// unmatched so the app keeps saying the price is not confirmed.
export function enrSampleFor(train,allTrains=[]){
  if(train?.contentEdit?.verification==='unconfirmed')return null
  const stops=Array.isArray(train?.stops)?train.stops:[]
  const no=trainNumber(train?.no)
  if(!no||stops.length<2)return null
  const from=cityOf(stops[0])
  const appDep=toMinutes(train.dep)
  const legs=[]
  for(const {from:pf,to:pt,trainNo:pno,departure:pdep,portalTrainType:ptype,classes,tripDate,datasetReadOn} of ENR_SAMPLE_FARES_SOURCED){
    if(pno!==no||pf!==from)continue
    if(!stops.some((s,i)=>i>0&&cityOf(s)===pt))continue
    // The sample did not record a departure for some rows. The train number, origin and destination
    // still match, so keep them and say the departure was not recorded.
    const depKnown=Boolean(pdep)
    // Without a recorded departure the sample cannot tell two services with the same number apart.
    if(!depKnown&&allTrains.some(o=>o!==train&&trainNumber(o?.no)===no&&cityOf(o?.stops?.[0])===from&&(o.stops||[]).some((s,i)=>i>0&&cityOf(s)===pt)))continue
    const gap=depKnown&&appDep!=null?Math.abs(toMinutes(pdep)-appDep):0
    if(depKnown&&(appDep==null||gap>MAX_DEP_GAP_MIN))continue
    // The dates ride on the row, not on the dataset: a leg can only claim the read that produced its own row.
    legs.push({to:pt,dep:pdep,type:ptype,classes,depKnown,depDiffers:depKnown&&gap>0,tripDate:String(tripDate||''),observedOn:String(datasetReadOn||'')})
  }
  return legs.length?legs:null
}

// The distinct (trip date, read date) pairs actually present in a set of rows or legs. A pair only
// exists if the row it came from carries both dates; nothing is inherited from a dataset scalar.
export function enrSampleDatePairs(rows){
  const seen=new Map()
  for(const r of rows||[]){
    const t=r&&r.tripDate, o=r&&r.observedOn
    if(!t||!o)continue
    const k=String(t)+'|'+String(o)
    if(!seen.has(k))seen.set(k,{tripDate:String(t),observedOn:String(o)})
  }
  return [...seen.values()]
}

// The date line for a block of sample legs, derived from the legs on screen. One read prints one
// pair; a block that mixes reads names every pair it shows.
export function enrSampleDateLine(legs){
  const pairs=enrSampleDatePairs(legs)
  if(!pairs.length)return ''
  const join=arr=>arr.map(dmy).join(' و ')
  const trips=[...new Set(pairs.map(p=>p.tripDate))]
  const reads=[...new Set(pairs.map(p=>p.observedOn))]
  return pairs.length===1
    ? `رحلة ${dmy(trips[0])}، اتراجعت ${dmy(reads[0])}.`
    : `رحلات ${join(trips)}، اتراجعت ${join(reads)}.`
}

// The same span, phrased for the source sentence that describes the whole sample set. Derived from
// the rows, so a set that ever mixes reads says so instead of naming one date for all of them.
export function enrSampleSetSpan(rows){
  const pairs=enrSampleDatePairs(rows||ENR_SAMPLE_FARES_SOURCED.map(r=>({tripDate:r.tripDate,observedOn:r.datasetReadOn})))
  if(!pairs.length)return ''
  const span=p=>`يوم ${dmy(p.observedOn)} لرحلة ${dmy(p.tripDate)}`
  return pairs.length===1?span(pairs[0]):pairs.map(span).join('، و')
}

export const formatEnrClasses=classes=>classes.map(([label,fare])=>`${label}: ${Number(fare).toLocaleString('en-US')} ج`).join(' · ')

// Known gaps found by comparing the recorded trains with the sample. They only say what the sample showed.
const NOT_LISTED='محطة الوصول مش موجودة في قائمة محطات موقع الحجز وقت المراجعة (21/11/2026)، فمفيش سعر مؤكد من الموقع.'
const NO_NUMBER='مفيش قطار بالرقم ده في عينة الموقع الرسمي لرحلة 23/11/2026، وده مش دليل إنه مش شغال؛ السعر محتاج تأكيد.'
const SAMPLE_NOTES={
  '970':NO_NUMBER,
  '1110':NO_NUMBER,
  '4603':NOT_LISTED,
  '941':NOT_LISTED,
  '939':NOT_LISTED,
  '86':'قطارات النوم مش بتتباع على موقع حجز السكة الحديد اللي اتراجع، فمفيش سعر مؤكد من هناك.',
  '87':'قطارات النوم مش بتتباع على موقع حجز السكة الحديد اللي اتراجع، فمفيش سعر مؤكد من هناك.',
}
export function enrSampleNote(train){
  const no=trainNumber(train?.no)
  if(no==='2032')return 'محتاج تأكيد: مفيش قطار 2032 في عينة الموقع الرسمي؛ قطار القاهرة أسوان الساعة 19:00 فيها رقمه 2030.'
  if(no==='2026'&&/^القاهرة/.test(String(train?.line||'')))return 'محتاج تأكيد: في عينة الموقع الرسمي مفيش قطار 2026 من القاهرة للإسكندرية؛ بيظهر في الاتجاه العكسي 18:50 من الإسكندرية.'
  const conflict=ENR_TIME_CONFLICTS_1124[`${no}|${String(train?.dep||'').trim()}`]
  if(conflict){
    const [dep,arr,,classes]=conflict
    const fares=classes.length?`، والسعر ${classes.map(([label,fare])=>`\u2066${label}: ${fare}\u2069 ج`).join(' · ')}`:''
    const sameDep=toMinutes(dep)===toMinutes(train?.dep)
    const times=sameDep?`القيام ${dep} زي الدليل، والوصول ${arr} (الدليل ${String(train?.arr||'').trim()})`:`القيام ${dep} والوصول ${arr}`
    return `موعد مختلف في موقع الحجز الرسمي لرحلة ${dmy(ENR_CONFLICT_DATES.tripDate)} (اتراجع ${dmy(ENR_CONFLICT_DATES.readOn)}): ${times}${fares}. ده يوم واحد بس ومش بيلغي موعد الدليل، فراجع الحجز لتاريخ رحلتك.`
  }
  return SAMPLE_NOTES[no]||''
}

// Records whose number, direction or class conflicts with the official sample. The title says so up front,
// because a confident title with a warning below still reads as a confirmed schedule.
export function enrRecordFlag(train){
  if(train?.sampleDate)return ''
  const no=trainNumber(train?.no)
  if(no==='2032')return 'غير مؤكد: الرقم أو الموعد'
  if(no==='2026'&&/^القاهرة/.test(String(train?.line||'')))return 'غير مؤكد: الرقم أو الاتجاه'
  if(no==='965'&&/المنصورة/.test(String(train?.line||'')))return 'الدرجة غير مؤكدة'
  return ''
}
