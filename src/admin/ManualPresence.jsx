import {useEffect,useRef,useState} from 'react'
import {collection,getDocsFromServer,limit,orderBy,query,where} from 'firebase/firestore'
import {db} from '../firebase'
import {readAdminSource,sourceMessage} from './sourceStatus'
import {PRESENCE_LIMIT,PRESENCE_WINDOW_MS,presenceSample,currentPresenceCount} from './presenceMetrics'
import {useMetricClock} from './useMetricClock'
import {Button,fmtNum} from './ui'
import {arDateTime} from '../utils/dateFormat.js'
import {adminText} from './adminI18n.js'

export default function ManualPresence({lang='ar'}={}){
 const at=(ar,vars)=>adminText(lang,ar,vars)
 const now=useMetricClock(),[result,setResult]=useState({state:'not_requested',value:null}),lock=useRef(false),mounted=useRef(true)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
 const autoStarted=useRef(false)
 useEffect(()=>{if(autoStarted.current)return;autoStarted.current=true;load()},[])
 const load=async()=>{
  if(lock.current)return
  lock.current=true;setResult({state:'loading',value:null})
  const asOf=Date.now()
  const next=await readAdminSource(async()=>{
   const snapshot=await getDocsFromServer(query(collection(db,'presence'),where('ts','>=',new Date(asOf-PRESENCE_WINDOW_MS)),orderBy('ts','desc'),limit(PRESENCE_LIMIT+1)))
   return presenceSample(snapshot.docs.map(row=>({id:row.id,ts:row.data().ts})),asOf)
  })
  if(mounted.current)setResult(next)
  lock.current=false
 }
 const sample=result.value,count=currentPresenceCount(sample,Math.max(now,sample?.asOf||0))
 // A card that reads zero identities is a card that says nothing: the owner's bar is no empty card on the screen. The
 // read still happens once per open (it is the cheap one this card was built for), and the card appears the moment
 // somebody is actually present. A failed or partial read keeps the card, because then the zero is not a fact.
 if(result.state==='ready'&&sample&&!sample.partial&&count===0)return null
 return <section className="mt-3 rounded-xl border border-line p-3 text-sm" aria-label={at('آخر ظهور مسجّل للحسابات')}>
  <div className="flex flex-wrap items-center justify-between gap-2"><b>{at('آخر ظهور مسجّل خلال آخر 3 دقايق')}</b><Button onClick={load} disabled={result.state==='loading'}>{at('إعادة قراءة الظهور')}</Button></div>
  <p role="status" className="mt-2">{sample?<><strong>{sample.partial?at('على الأقل '):''}{fmtNum(count,lang)}</strong> {at('هوية حساب في اللقطة المحمّلة. لقطة:')} <time dateTime={new Date(sample.asOf).toISOString()}>{arDateTime(new Date(sample.asOf),{lang})}</time> {at('بتوقيت القاهرة')}.</>:at(sourceMessage(result.state))}</p>
  <p className="mt-1 text-xs leading-6">{at('مصدر Firestore presence، سجل لكل معرّف حساب، مش عدد أشخاص ولا ضمان اتصال حي. قراءة تلقائية مرة واحدة عند فتح الصفحة بحد 200 سجل ومعاينة سجل إضافي لاكتشاف النقص، ومفيش مستمع خلفية. الأرقام بتقل محلياً مع انتهاء 3 دقايق؛ الظهور الجديد مش هيتضاف غير بقراءة جديدة.')}</p>
  {sample?.partial&&<p className="mt-1 text-xs">{at('الحد اتملأ؛ الرقم حد أدنى من أحدث السجلات، مش إجمالي مؤكد.')}</p>}
  {sample?.excluded>0&&<p className="mt-1 text-xs">{at('مستبعد من اللقطة: {n} سجل بتوقيت أو هوية غير صالحين.',{n:fmtNum(sample.excluded,lang)})}</p>}
 </section>
}
