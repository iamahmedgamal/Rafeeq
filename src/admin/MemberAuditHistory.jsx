import {useCallback,useEffect,useRef,useState} from 'react'
import {collection,getDocsFromServer,limit,orderBy,query,startAfter,where} from 'firebase/firestore'
import {db} from '../firebase'
import {memberAuditLine,memberAuditStamp} from './memberAuditLine.js'
import {adminText} from './adminI18n.js'
import {toDate} from './analytics'

// «تاريخ العضو»: what the dashboard did to this account, read from auditLog where targetUid is the account and ordered
// by ts. Read-only on purpose - a log that can be edited is not a log - and every row shows the action id when it has
// no label, because a row that vanishes is a log that lies about being complete (owner's decision, 23 Dec 2026).
export const MEMBER_AUDIT_PAGE = 20


export default function MemberAuditHistory({uid, at: atProp, lang='ar', canRead=false}){
  const at = atProp || ((ar,vars)=>adminText(lang,ar,vars))
  const [rows,setRows]=useState([])
  const [state,setState]=useState('idle')
  const [error,setError]=useState('')
  const [code,setCode]=useState('')
  const [cursor,setCursor]=useState(null)
  const [more,setMore]=useState(false)
  const lock=useRef(false),epoch=useRef(0),mounted=useRef(true)

  const load=useCallback(async(append=false)=>{
    if(!uid||lock.current)return
    lock.current=true
    const ticket=++epoch.current
    setState('loading');setError('')
    try{
      const snap=await getDocsFromServer(query(
        collection(db,'auditLog'),
        where('targetUid','==',uid),
        orderBy('ts','desc'),
        ...(append&&cursor?[startAfter(cursor)]:[]),
        limit(MEMBER_AUDIT_PAGE+1)
      ))
      if(!mounted.current||epoch.current!==ticket)return
      const page=snap.docs.slice(0,MEMBER_AUDIT_PAGE)
      setRows(old=>append?[...new Map([...old,...page.map(d=>({...d.data(),id:d.id}))].map(r=>[r.id,r])).values()]:page.map(d=>({...d.data(),id:d.id})))
      setCursor(page.at(-1)||null);setMore(snap.docs.length>MEMBER_AUDIT_PAGE);setState('ready')
    }catch(e){
      if(!mounted.current||epoch.current!==ticket)return
      // Empty, refused and failed are three different answers and only one of them is about the member. A screen that
      // says «nothing recorded» when the rules refused the read tells the reader the account has no history, which is
      // the one thing it does not know (owner's decision, 23 Dec 2026).
      const code=String(e?.code||'')
      if(code==='permission-denied'||/permission/i.test(code)){
        setError(at('مش مسموح لك تقرا سجل العمليات — الصلاحية لسه مش مفعّلة.'))
        setState('denied')
      }else{
        // The server's prose never reaches a screen (the dashboard's own rule): the line is translated and the code,
        // which is a stable identifier and not a sentence, is shown beside it so the failure can be named exactly.
        setError(at('تاريخ العضو ما اتحمّلش. جرّب تحديث الصفحة، ولو استمر قول للمالك.'))
        setCode(code||'')
        setState('error')
      }
    }finally{lock.current=false}
  },[uid,cursor,at])

  useEffect(()=>{
    mounted.current=true
    if(!canRead){setState('denied');setError(at('مش مسموح لك تقرا سجل العمليات — الصلاحية لسه مش مفعّلة.'));return()=>{mounted.current=false;epoch.current++}}
    setRows([]);setCursor(null);setMore(false);load(false)
    return()=>{mounted.current=false;epoch.current++}
  },[]) // eslint-disable-line react-hooks/exhaustive-deps

  // The date and the clock are two pieces so the paragraph cannot reorder them, and the clock always carries ص/م.
  const when=value=>memberAuditStamp(value,{lang})

  return <section className="rounded-2xl border border-softgray p-3 text-xs dark:border-night-line" data-testid="member-audit-history">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="font-extrabold">{at('تاريخ العضو في سجل العمليات')}</h4>
      <button type="button" disabled={state==='loading'||!canRead} onClick={()=>load(false)} className="min-h-11 rounded-lg bg-slate-100 px-3 py-1.5 font-bold sm:min-h-9 dark:bg-night">{at('تحديث')}</button>
    </div>
    <p className="mt-1 text-slate-500">{at('الصفوف المسجّلة على هذا الحساب في سجل العمليات، الأحدث الأول، وكل الأوقات بتوقيت القاهرة. للقراءة فقط — لا تعديل ولا حذف من هنا.')}</p>
    <p className="mt-1 text-slate-500">{at('سطر تنفيذ الحذف مش بيظهر هنا: الصف بيتكتب من غير هوية العضو عن قصد، فالربط بالحساب مش موجود. الحذف نفسه ظاهر في «الطلبات».')}</p>
    {state==='loading'&&<p role="status" className="mt-2">{at('جاري قراءة تاريخ العضو…')}</p>}
    {(state==='denied'||state==='error')&&<p role="alert" className="mt-2 font-bold text-rose-700 dark:text-rose-300">{error}{code&&<> <bdi dir="ltr" className="font-normal">({code})</bdi></>}</p>}
    {state==='ready'&&!rows.length&&<p className="mt-2 text-slate-500">{at('مفيش عمليات مسجّلة على العضو ده.')}</p>}
    {rows.length>0&&<ul className="mt-2 divide-y divide-softgray dark:divide-night-line">
      {rows.map(row=><li key={row.id} className="py-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <b className="min-w-0 break-words" dir="auto">{memberAuditLine(row,at)}</b>
          <span className="shrink-0 text-slate-500" dir="rtl"><bdi>{when(row.ts).date}</bdi> · <bdi dir="ltr">{when(row.ts).time}</bdi> {when(row.ts).period}</span>
        </div>
        {row.detail&&<p className="break-words text-slate-500" dir="auto">{String(row.detail)}</p>}
        <p className="text-slate-500" dir="ltr">{String(row.by||row.actor||'')}</p>
      </li>)}
    </ul>}
    {more&&<button type="button" disabled={state==='loading'} onClick={()=>load(true)} className="mt-2 min-h-11 rounded-lg bg-slate-100 px-3 py-1.5 font-bold sm:min-h-9 dark:bg-night">{at('تحميل المزيد')}</button>}
  </section>
}
