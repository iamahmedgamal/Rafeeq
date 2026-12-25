import {useEffect,useState} from 'react'
import {collection,getDocsFromServer,query,orderBy,limit} from 'firebase/firestore'
import {auth,db} from '../firebase'
import {adminApi} from './api'
import {OWNER_EMAILS} from '../config'
import {exchangeUpdatedLabel} from '../utils/exchangeDisplay'
import {Button,Card,Field,inputCls} from './ui'
import {adminDir,adminText} from './adminI18n'
import { confirmAction } from './confirmAction'

// Granting an owner used to be a code change and a deploy. It is a row now, written by the server in one
// transaction with its audit event, so this screen only sends the request and reads back what the server says.
// Only a root owner can grant: a granted owner reaching this screen is told so by the server, not by the UI alone.
const isRootOwner = email => OWNER_EMAILS.includes(String(email || '').trim().toLowerCase())

export default function AdminOwnerGrants({lang='ar'}){
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [email,setEmail]=useState(''),[note,setNote]=useState(''),[owners,setOwners]=useState(null),[audit,setAudit]=useState(null),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('')
  const signedIn=String(auth.currentUser?.email||'').toLowerCase()
  const allowed=isRootOwner(signedIn)
  const load=async()=>{
    if(loading)return
    setLoading(true)
    try{
      const snap=await getDocsFromServer(collection(db,'ownerGrants'))
      setOwners(snap.docs.map(row=>({email:row.id,...row.data()})).sort((a,b)=>(a.email>b.email?1:-1)))
    }catch{setOwners(null);setError(at('قائمة المنح ما اتقرأتش. اللي معروض مش دليل على إن مفيش منح.'))}
    // The trail is its own read: its failure must not blank a grants list that was read fine.
    try{
      const trail=await getDocsFromServer(query(collection(db,'ownerAudit'),orderBy('at','desc'),limit(20)))
      setAudit(trail.docs.map(row=>row.data()))
    }catch{setAudit(null)}
    finally{setLoading(false)}
  }
  useEffect(()=>{if(allowed)load()},[allowed]) // eslint-disable-line react-hooks/exhaustive-deps
  const send=async action=>{
    const target=String(email||'').trim().toLowerCase()
    if(busy||!target)return
    if(!/^[^\s/@]+@[^\s/@]+\.[^\s/@]+$/.test(target)){setMessage('');setError(at('اكتب بريد صحيح.'));return}
    // The server refuses this too. Saying it here keeps the screen from ever reporting that a root owner was
    // granted or revoked when their authority never came from a grant row in the first place.
    if(isRootOwner(target)){setMessage('');setError(at('ده مالك أساسي أصلًا، وسلطته مش من منحة فمش بتتغيّر من هنا.'));return}
    // Granting an owner is the widest door in the panel; it never happens on one stray click.
    if(!(await confirmAction({message: action==='owner_grant'?at('منح {email} سلطة مالك كاملة على اللوحة والبيانات؟ الحدث هيتسجل في السجل.',{email:target}):at('إلغاء منحة {email}؟ صلاحية المالك هتسقط من أول طلب.',{email:target})})))return
    setBusy(true);setError('');setMessage('')
    try{
      // Every other admin call goes through adminApi: it resolves the API base, attaches the signed-in token and
      // keeps the preview-readonly guard. A raw fetch here was the reason the server answered Unauthorized.
      const result=await adminApi('/api/account',{action,email:target,note})
      // A refused write says why: the commit's own status and the message Firestore printed travel back with the
      // error, so «ما اتأكدتش» stops being the whole answer.
      if(!result.ok){const c=result.commit;setError((result.error||at('الطلب ما اتنفذش.'))+(c&&c.status?` (commit ${c.status}${c.message?': '+c.message:''})`:''));return}
      setMessage(action==='owner_grant'?at('اتمنح. {email} بقى مالك، والحدث اتسجل في سجل التدقيق.',{email:target}):at('اتلغت منحة {email}. الصلاحية بتسقط من أول طلب، والحدث اتسجل.',{email:target}))
      setEmail('');setNote('');await load()
    }catch{setError(at('الطلب ما وصلش. مفيش حاجة اتغيّرت.'))}
    finally{setBusy(false)}
  }
  if(!allowed)return null
  return <div dir={adminDir(lang)}><Card title={at('منح مالك')} subtitle={at('المنح بيتكتب من السيرفر في معاملة واحدة مع حدث السجل. المالك الممنوح بياخد سلطة المالك في الـrules وفي الـAPI، ومايقدرش يمنح حد تاني.')}>
    <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{at('الأساسيين ({n}: {emails}) جذر الثقة ومش بيتشالوا من هنا.',{n:OWNER_EMAILS.length,emails:OWNER_EMAILS.join(' · ')})}</p>
    <Field label={at('بريد المالك الجديد')}><input type="email" autoComplete="off" aria-label={at('بريد المالك الجديد')} dir="ltr" className={inputCls} disabled={busy} value={email} onChange={event=>setEmail(event.target.value)}/></Field>
    <Field label={at('سبب المنحة (بيتسجل في السجل)')}><input aria-label={at('سبب المنحة')} className={inputCls} disabled={busy} value={note} onChange={event=>setNote(event.target.value)}/></Field>
    <div className="flex flex-wrap gap-2">
      <Button variant="primary" disabled={busy||!email.trim()} title={!email.trim()?at('اكتب بريد صحيح.'):undefined} onClick={()=>send('owner_grant')}>{at('منح مالك')}</Button>
      <Button variant="danger" disabled={busy||!email.trim()} title={!email.trim()?at('اكتب بريد صحيح.'):undefined} onClick={()=>send('owner_revoke')}>{at('إلغاء منحة')}</Button>
      <Button disabled={busy||loading} onClick={load}>{at(loading?'بيتحمّل…':'تحديث القائمة')}</Button>
    </div>
    {error&&<p role="alert" className="mt-2 text-sm">{error}</p>}
    {message&&<p role="status" className="mt-2 text-sm">{message}</p>}
    {owners===null?<p role="status" className="mt-2 text-xs text-slate-500 dark:text-slate-400">{at(loading?'بيتحمّل…':'المنح لسه ما اتقرأتش.')}</p>:
      owners.length===0?<p className="mt-2 text-sm">{at('مفيش منح مسجلة. السلطة دلوقتي للأساسيين بس.')}</p>:
      <div className="mt-2 space-y-1">{owners.map(row=><p key={row.email} className="text-xs"><bdi dir="ltr" className="break-all">{row.email}</bdi> · {at(row.active===true?'شغالة':'ملغية')}{row.grantedBy?at(' · منحها {by}',{by:row.grantedBy}):''}{row.revokedBy?at(' · شالها {by}',{by:row.revokedBy}):''}</p>)}</div>}

    <div className="mt-4 border-t border-softgray pt-3 dark:border-night-line">
      <h4 className="text-sm font-bold">{at('آخر أحداث السجل')}</h4>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{at('آخر 20 حدث، الأحدث الأول، مقروءة من مجموعة السجل نفسها. الأحداث دي مش بتتمسح لما منحة تتشال — دي سجل.')}</p>
      {audit===null?<p role="status" className="mt-2 text-xs text-slate-500 dark:text-slate-400">{at(loading?'بيتحمّل…':'السجل ما اتقرأش.')}</p>:
        audit.length===0?<p className="mt-2 text-sm">{at('مفيش أحداث في السجل.')}</p>:
        <div className="mt-2 space-y-1">{audit.map((row,i)=><p key={i} className="text-xs">
          <b>{at(row.action==='owner_grant'?'منح':row.action==='owner_revoke'?'إلغاء':String(row.action||''))}</b> · <bdi dir="ltr" className="break-all">{row.email}</bdi> · {at('بواسطة')} <bdi dir="ltr">{row.by}</bdi> · {exchangeUpdatedLabel(row.at, lang)}
        </p>)}</div>}
    </div>
  </Card></div>
}