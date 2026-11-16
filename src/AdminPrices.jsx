import {useEffect,useState} from 'react'
import {addDoc,collection,doc,getDocs,limit,orderBy,query,serverTimestamp,setDoc} from 'firebase/firestore'
import {auth,db} from './firebase'
import {BUILTIN} from './data/services'
import {audit} from './audit'
import {getServiceGovernance,isStaleRecord} from './data/governance'

const inp='w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy dark:border-[#1E4D54] dark:bg-[#0B1215] dark:text-[#E9EEE9]'
const card='rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#111C21]'

export default function AdminPrices(){
  const [over,setOver]=useState({}),[id,setId]=useState(BUILTIN[0].id),[vals,setVals]=useState({}),[src,setSrc]=useState(''),[log,setLog]=useState([]),[st,setSt]=useState('')
  const load=async()=>{
    try{const o={};(await getDocs(collection(db,'services'))).docs.forEach(d=>{o[d.id]=d.data()});setOver(o)}catch{}
    try{setLog((await getDocs(query(collection(db,'priceLog'),orderBy('ts','desc'),limit(30)))).docs.map(d=>({...d.data(),id:d.id})))}catch{}
  }
  useEffect(()=>{load()},[])
  const base=BUILTIN.find(x=>x.id===id),svc={...base,...(over[id]||{})},fees=svc.fees||[]
  const save=async()=>{
    const next=fees.map((f,i)=>({label:f.label,price:String(vals[i]??f.price).trim()}))
    const changed=next.map((n,i)=>({...n,old:fees[i].price})).filter(n=>n.price!==String(n.old))
    if(!changed.length){setSt('مفيش تغيير في الأسعار');return}
    try{
      await setDoc(doc(db,'services',id),{...svc,fees:next,verifiedAt:new Date().toISOString().slice(0,10),source:src.trim()||svc.source||''},{merge:true})
      for(const c of changed)await addDoc(collection(db,'priceLog'),{svc:id,svcName:svc.name,label:c.label,old:String(c.old),new:c.price,source:src.trim(),by:auth.currentUser.email,ts:serverTimestamp()})
      audit('تحديث سعر',svc.name+' · '+changed.map(c=>c.label+' '+c.old+'→'+c.price).join(' | '));setVals({});setSrc('');setSt('تم تحديث السعر وتسجيله');load()
    }catch(e){setSt('فشل: '+e.message)}}
  const reviewList = BUILTIN.map(x => {
    const merged = { ...x, ...(over[x.id] || {}) }
    const g = getServiceGovernance(x.id)
    const last = merged.verifiedAt || g.lastVerified
    return { id: x.id, name: x.name, last, stale: isStaleRecord(last, 90), sourceUrl: g.sourceUrl }
  })
  const staleCount = reviewList.filter(r => r.stale).length

  return <div className="space-y-3">
    <div className={card+' space-y-2'}>
      <div className="flex items-center justify-between">
        <h2 className="font-bold">حوكمة المحتوى وحالة المراجعة</h2>
        <span className={'rounded-full px-2.5 py-0.5 text-xs font-bold '+(staleCount?'bg-coral/15 text-coral':'bg-mint/50 text-navy')}>{staleCount?`${staleCount} تحتاج مراجعة (>90 يوم)`:'كل الخدمات محدثة'}</span>
      </div>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {reviewList.slice(0, 6).map(r => (
          <div key={r.id} className="flex items-center justify-between rounded-xl border border-softgray px-2.5 py-1.5 text-xs">
            <span className="truncate font-semibold">{r.name}</span>
            <span className={r.stale ? 'font-bold text-coral' : 'text-slate-500 dark:text-slate-400'} dir="ltr">{r.last}</span>
          </div>
        ))}
      </div>
    </div>
    <div className={card+' space-y-2'}>
      <h2 className="font-bold">تحديث سعر</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400">لما تلاقي تغيير سعر حقيقي (من مصدر رسمي أو خبر موثوق)، اختار الخدمة وعدّل الرقم واكتب المصدر. التغيير بيتسجل بالسعر القديم والجديد.</p>
      <select className={inp} value={id} onChange={e=>{setId(e.target.value);setVals({})}}>{BUILTIN.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>
      {fees.map((f,i)=><div key={i} className="flex items-center gap-2 text-sm"><span className="flex-1">{f.label}</span><span className="text-slate-500 dark:text-slate-400">{f.price}</span><span>←</span><input className="w-24 rounded-lg border border-slate-300 px-2 py-1" dir="ltr" placeholder={String(f.price)} value={vals[i]??''} onChange={e=>setVals({...vals,[i]:e.target.value})}/></div>)}
      {!fees.length&&<p className="text-xs text-slate-500 dark:text-slate-400">الخدمة دي مفيهاش رسوم.</p>}
      <input className={inp} dir="ltr" placeholder="رابط أو اسم المصدر" value={src} onChange={e=>setSrc(e.target.value)}/>
      <button className="rounded-xl bg-[#168B78] px-5 py-2 text-sm font-semibold text-white" onClick={save}>حفظ التغيير</button>
      {st&&<p className="text-xs font-semibold">{st}</p>}
    </div>
    <h3 className="text-sm font-bold">سجل تغييرات الأسعار</h3>
    {log.map(x=><div key={x.id} className={card+' text-sm'}><p className="font-bold">{x.svcName} · {x.label}</p><p>{x.old} ج ← {x.new} ج</p><p className="text-xs text-slate-500 dark:text-slate-400" dir="ltr">{x.source||''} · {x.by}</p></div>)}
    {!log.length&&<p className="text-sm text-slate-500 dark:text-slate-400">لسه مفيش تغييرات متسجلة.</p>}
  </div>
}
