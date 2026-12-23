import {useCallback,useEffect,useRef,useState} from 'react'
import {collection,getDocsFromServer,limit,orderBy,query,startAfter,where} from 'firebase/firestore'
import {db} from '../firebase'
import {memberAuditLine} from './memberAuditLine.js'
import {arDateTime} from '../utils/dateFormat.js'
import {adminText} from './adminI18n.js'
import {toDate} from './analytics'

// «تاريخ العضو»: what the dashboard did to this account, read from auditLog where targetUid is the account and ordered
// by ts. Read-only on purpose - a log that can be edited is not a log - and every row shows the action id when it has
// no label, because a row that vanishes is a log that lies about being complete (owner's decision, 23 Dec 2026).
export const MEMBER_AUDIT_PAGE = 20


export default function MemberAuditHistory({uid, at: atProp, lang='ar'}){
  const at = atProp || ((ar,vars)=>adminText(lang,ar,vars))
  const [rows,setRows]=useState([])
  const [state,setState]=useState('idle')
  const [error,setError]=useState('')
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
    }catch{
      if(!mounted.current||epoch.current!==ticket)return
      setError(at('تاريخ العضو ما اتحمّلش. الصفوف السابقة اللي على الشاشة لسه هي هي، وإعادة المحاولة بتحافظ على المكان.'))
      setState('error')
    }finally{lock.current=false}
  },[uid,cursor,at])

  useEffect(()=>{mounted.current=true;setRows([]);setCursor(null);setMore(false);load(false);return()=>{mounted.current=false;epoch.current++}},[]) // eslint-disable-line react-hooks/exhaustive-deps

  const when=value=>{try{const d=toDate(value);return d&&Number.isFinite(d.getTime())?arDateTime(d,{lang}):''}catch{return ''}}

  return <section className="rounded-2xl border border-softgray p-3 text-xs dark:border-night-line" data-testid="member-audit-history">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="font-extrabold">{at('تاريخ العضو في سجل العمليات')}</h4>
      <button type="button" disabled={state==='loading'} onClick={()=>load(false)} className="min-h-11 rounded-lg bg-slate-100 px-3 py-1.5 font-bold sm:min-h-9 dark:bg-night">{at('تحديث')}</button>
    </div>
    <p className="mt-1 text-slate-500">{at('الصفوف اللي على الحساب ده في auditLog، الأحدث الأول. للقراءة بس — مفيش تعديل ولا حذف من هنا.')}</p>
    {state==='loading'&&<p role="status" className="mt-2">{at('جاري قراءة تاريخ العضو…')}</p>}
    {error&&<p role="alert" className="mt-2 text-rose-700 dark:text-rose-300">{error}</p>}
    {state==='ready'&&!rows.length&&<p className="mt-2 text-slate-500">{at('مفيش صفوف مسجلة على الحساب ده.')}</p>}
    {rows.length>0&&<ul className="mt-2 divide-y divide-softgray dark:divide-night-line">
      {rows.map(row=><li key={row.id} className="py-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <b className="min-w-0 break-words" dir="auto">{memberAuditLine(row,at)}</b>
          <bdi className="shrink-0 text-slate-500" dir="ltr">{when(row.ts)}</bdi>
        </div>
        {row.detail&&<p className="break-words text-slate-500" dir="auto">{String(row.detail)}</p>}
        <p className="text-slate-500" dir="ltr">{String(row.by||row.actor||'')}</p>
      </li>)}
    </ul>}
    {more&&<button type="button" disabled={state==='loading'} onClick={()=>load(true)} className="mt-2 min-h-11 rounded-lg bg-slate-100 px-3 py-1.5 font-bold sm:min-h-9 dark:bg-night">{at('تحميل المزيد')}</button>}
  </section>
}
