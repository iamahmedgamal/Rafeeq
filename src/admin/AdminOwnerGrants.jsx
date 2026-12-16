import {useEffect,useState} from 'react'
import {collection,getDocsFromServer,query,orderBy,limit} from 'firebase/firestore'
import {auth,db} from '../firebase'
import {adminApi} from './api'
import {OWNER_EMAILS} from '../config'
import {exchangeUpdatedLabel} from '../utils/exchangeDisplay'
import {Button,Card,Field,inputCls} from './ui'

// Granting an owner used to be a code change and a deploy. It is a row now, written by the server in one
// transaction with its audit event, so this screen only sends the request and reads back what the server says.
// Only a root owner can grant: a granted owner reaching this screen is told so by the server, not by the UI alone.
const isRootOwner = email => OWNER_EMAILS.includes(String(email || '').trim().toLowerCase())

export default function AdminOwnerGrants(){
  const [email,setEmail]=useState(''),[note,setNote]=useState(''),[owners,setOwners]=useState(null),[audit,setAudit]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('')
  const signedIn=String(auth.currentUser?.email||'').toLowerCase()
  const allowed=isRootOwner(signedIn)
  const load=async()=>{
    try{
      const snap=await getDocsFromServer(collection(db,'ownerGrants'))
      setOwners(snap.docs.map(row=>({email:row.id,...row.data()})).sort((a,b)=>(a.email>b.email?1:-1)))
      // The trail is read from the collection itself, newest first and bounded, so the record of who granted
      // or took back authority is visible to the people who must use it instead of only written.
      const trail=await getDocsFromServer(query(collection(db,'ownerAudit'),orderBy('at','desc'),limit(20)))
      setAudit(trail.docs.map(row=>row.data()))
    }catch{setOwners(null);setAudit(null);setError('قائمة المنح ما اتقرأتش. اللي معروض مش دليل على إن مفيش منح.')}
  }
  useEffect(()=>{if(allowed)load()},[allowed]) // eslint-disable-line react-hooks/exhaustive-deps
  const send=async action=>{
    const target=String(email||'').trim().toLowerCase()
    if(busy||!target)return
    // The server refuses this too. Saying it here keeps the screen from ever reporting that a root owner was
    // granted or revoked when their authority never came from a grant row in the first place.
    if(isRootOwner(target)){setMessage('');setError('ده مالك أساسي أصلًا، وسلطته مش من منحة فمش بتتغيّر من هنا.');return}
    setBusy(true);setError('');setMessage('')
    try{
      // Every other admin call goes through adminApi: it resolves the API base, attaches the signed-in token and
      // keeps the preview-readonly guard. A raw fetch here was the reason the server answered Unauthorized.
      const result=await adminApi('/api/account',{action,email:target,note})
      // A refused write says why: the commit's own status and the message Firestore printed travel back with the
      // error, so «ما اتأكدتش» stops being the whole answer.
      if(!result.ok){const c=result.commit;setError((result.error||'الطلب ما اتنفذش.')+(c&&c.status?` (commit ${c.status}${c.message?': '+c.message:''})`:''));return}
      setMessage(action==='owner_grant'?`اتمنح. ${target} بقى مالك، والحدث اتسجل في سجل التدقيق.`:`اتلغت منحة ${target}. الصلاحية بتسقط من أول طلب، والحدث اتسجل.`)
      setEmail('');setNote('');await load()
    }catch{setError('الطلب ما وصلش. مفيش حاجة اتغيّرت.')}
    finally{setBusy(false)}
  }
  if(!allowed)return null
  return <Card title="منح مالك" subtitle="المنح بيتكتب من السيرفر في معاملة واحدة مع حدث السجل. المالك الممنوح بياخد سلطة المالك في الـrules وفي الـAPI، ومايقدرش يمنح حد تاني.">
    <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">التلاتة الأساسيين ({OWNER_EMAILS.join(' · ')}) جذر الثقة ومش بيتشالوا من هنا.</p>
    <Field label="بريد المالك الجديد"><input aria-label="بريد المالك الجديد" dir="ltr" className={inputCls} disabled={busy} value={email} onChange={event=>setEmail(event.target.value)}/></Field>
    <Field label="سبب المنحة (بيتسجل في السجل)"><input aria-label="سبب المنحة" className={inputCls} disabled={busy} value={note} onChange={event=>setNote(event.target.value)}/></Field>
    <div className="flex flex-wrap gap-2">
      <Button variant="primary" disabled={busy||!email.trim()} onClick={()=>send('owner_grant')}>منح مالك</Button>
      <Button variant="danger" disabled={busy||!email.trim()} onClick={()=>send('owner_revoke')}>إلغاء منحة</Button>
      <Button disabled={busy} onClick={load}>تحديث القائمة</Button>
    </div>
    {error&&<p role="alert" className="mt-2 text-sm">{error}</p>}
    {message&&<p role="status" className="mt-2 text-sm">{message}</p>}
    {owners===null?<p className="mt-2 text-xs text-slate-500 dark:text-slate-400">المنح لسه ما اتقرأتش.</p>:
      owners.length===0?<p className="mt-2 text-sm">مفيش منح مسجلة. السلطة دلوقتي للتلاتة الأساسيين بس.</p>:
      <div className="mt-2 space-y-1">{owners.map(row=><p key={row.email} className="text-xs"><bdi dir="ltr" className="break-all">{row.email}</bdi> · {row.active===true?'شغالة':'ملغية'}{row.grantedBy?` · منحها ${row.grantedBy}`:''}{row.revokedBy?` · شالها ${row.revokedBy}`:''}</p>)}</div>}

    <div className="mt-4 border-t border-softgray pt-3 dark:border-night-line">
      <h4 className="text-sm font-bold">آخر أحداث السجل</h4>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">آخر 20 حدث، الأحدث الأول، مقروءة من مجموعة السجل نفسها. الأحداث دي مش بتتمسح لما منحة تتشال — دي سجل.</p>
      {audit===null?<p className="mt-2 text-xs text-slate-500 dark:text-slate-400">السجل ما اتقرأش.</p>:
        audit.length===0?<p className="mt-2 text-sm">مفيش أحداث في السجل.</p>:
        <div className="mt-2 space-y-1">{audit.map((row,i)=><p key={i} className="text-xs">
          <b>{row.action==='owner_grant'?'منح':row.action==='owner_revoke'?'إلغاء':String(row.action||'')}</b> · <bdi dir="ltr" className="break-all">{row.email}</bdi> · بواسطة <bdi dir="ltr">{row.by}</bdi> · {exchangeUpdatedLabel(row.at)}
        </p>)}</div>}
    </div>
  </Card>
}
