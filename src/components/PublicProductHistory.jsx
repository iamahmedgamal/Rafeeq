import {useEffect,useRef,useState} from 'react'
import {collection,documentId,getDocsFromServer,limit,orderBy,query,startAfter,where} from 'firebase/firestore'
import {db} from '../firebase'
import {productHistoryDate,publicProductDecision} from '../utils/productHistory'
import {arDate} from '../utils/dateFormat'
export default function PublicProductHistory({productId,lang='ar'}){
 const en=lang==='en',tr=(ar,english)=>en?english:ar
 const [rows,setRows]=useState([]),[state,setState]=useState('idle'),[cursor,setCursor]=useState(null),[more,setMore]=useState(false)
 const lock=useRef(false),epoch=useRef(0)
 useEffect(()=>{epoch.current++;setRows([]);setCursor(null);setMore(false);setState('idle');return()=>{epoch.current++}},[productId])
 const load=async append=>{
  // A product id with a slash in it is not a document path the rules accept, and a missing id is a screen with nothing
  // to read: both used to return in silence, so the press did nothing and said nothing (23 Dec 2026).
  if(productId&&productId.includes('/')){setState('error');return}
  if(lock.current||!productId)return
  lock.current=true;const request=epoch.current;setState('loading')
  try{
   const page=await getDocsFromServer(query(collection(db,'products',productId,'history'),where('listed','==',true),orderBy(documentId()),...(append&&cursor?[startAfter(cursor)]:[]),limit(26)))
   if(request!==epoch.current)return
   const docs=page.docs.slice(0,25),next=docs.map(row=>publicProductDecision(row.id,row.data()))
   setRows(previous=>append?[...new Map([...previous,...next].map(row=>[row.id,row])).values()]:next)
   setCursor(docs.at(-1)||null);setMore(page.docs.length>25);setState('ready')
  }catch{if(request===epoch.current)setState('error')}
  finally{lock.current=false}
 }
 return <section className="min-w-0 space-y-2 text-xs" aria-label={tr('قرارات التصنيف المنشورة','Published classification decisions')}>
  <p>{tr('قرارات النشر المتاحة للعرض فقط، مش سجل المراجعة الخاص. ترتيب بالهوية مش بالأحدث؛ 25 في الدفعة، والقراءة مش لقطة ثابتة.','Public publication decisions only, not private review history. Identity order, not newest first; 25 per page. Reads are not a fixed snapshot.')}</p>
  <div className="flex flex-wrap gap-3"><button type="button" disabled={state==='loading'} className="font-bold underline disabled:opacity-50" onClick={()=>load(false)}>{tr('تحميل قرارات التصنيف','Load classification decisions')}</button>{more&&<button type="button" disabled={state==='loading'} className="font-bold underline disabled:opacity-50" onClick={()=>load(true)}>{tr('تحميل 25 قرار تالي','Load next 25 decisions')}</button>}</div>
  {state==='loading'&&<p role="status">{tr('جاري قراءة القرارات…','Loading decisions…')}</p>}
  {state==='error'&&<p role="alert">{tr('الدفعة ما اتحمّلتش. القرارات السابقة محفوظة. جرّب نفس زر التحميل تاني.','Could not load this page. Previous decisions kept. Retry the same load button.')}</p>}
  {state!=='idle'&&<p role="status">{tr('محمّل '+rows.length+' قرار.','Loaded '+rows.length+' decisions.')}{state==='ready'&&!more&&tr(' دي نهاية القراءة الحالية.',' End of the current read.')}</p>}
  {rows.map(row=><p key={row.id} className="break-words rounded-lg border border-line p-2 leading-6 dark:border-night-line">{/* The date is its own labelled field in the Egyptian day/month/year order, not a bare number at the
      start of a line: the public decision carries the day it was made and no separate day the source was read,
      so the row labels what it has instead of borrowing the card's wording for a date it does not hold. */}
    <span className="font-semibold">{tr('التاريخ ','Date ')}</span><bdi dir="auto">{arDate(productHistoryDate(row.at))||tr('غير متاح','unavailable')}</bdi> · {row.classification==='listed'?tr('مقاطعة','Boycott'):row.classification==='reviewed'?tr('مراجعة قديمة (مش حكم حالي)','Earlier review (not a current verdict)'):tr('من غير حكم','No verdict')}{row.campaign&&<span> · {row.campaign}</span>}{row.campaignSource&&<a className="mr-2 underline" href={row.campaignSource} target="_blank" rel="noreferrer">{tr('مصدر القرار القديم','Earlier decision source')}</a>}</p>)}
 </section>
}
