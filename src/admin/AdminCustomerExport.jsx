import { useEffect, useRef, useState } from 'react'
import { GoogleAuthProvider, onAuthStateChanged, reauthenticateWithPopup } from 'firebase/auth'
import { collection, documentId, getDocsFromServer, limit, orderBy, query, startAfter } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { Button, Card, PageHeader, inputCls } from './ui'
import CardState from './CardState'
import { adminApi } from './api'
import {createExportSession} from './exportSession'
import {useAdminDraftProtection} from './useAdminDraftProtection'
import { createExportWriter } from './customerExportFormat'
import {EXPORT_AUDIT_PAGE,exportAuditPage,mergeExportAudit,exportAuditDate} from './exportAuditPages'
import { withDeadline } from './queueState'
import LastRead, { useReadState } from './LastReadLine'
import {sectionText,auditField} from './exportAuditText'
import DateInput from '../components/ui/DateInput.jsx'
import { failureText } from '../utils/failureText'
import { adminDir, adminText } from './adminI18n'

const SECTIONS = [['all','كل الأقسام'],['accounts','الحسابات والملفات الشخصية'],['payments','الاشتراكات والمدفوعات'],['support','تذاكر الدعم ورسائلها'],['community','المجتمع والبلاغات'],['rewards','الإحالات والنقاط'],['activity','النشاط والمواصلات'],['notifications','الإشعارات والأتمتة']]
const exclusions = [
  'مفاتيح وأسرار تسجيل الدخول ورموز الأجهزة وبيانات المصادقة.',
  'بيانات الخزنة والسجلات المحلية، وبيانات الأسرة والأدوية السحابية اللي سياسة الخصوصية بتقصرها على أفراد الأسرة.',
  'صور الإيصالات والأكواد القابلة للاستخدام وعناوين IP ونصوص محادثات المساعد. بيانات المعاملات وسجلات استخدام المساعد متاحة.',
  'السجلات المعلّمة كمحذوفة أو مجهولة الهوية. عند تحديد فترة، السجلات من غير تاريخ بتتستبعد.',
  'Firestore بيتقرأ من لقطة واحدة. حسابات Firebase Auth بتتقرأ مباشرة وممكن تتغيّر أثناء التصدير.'
]
const MAX_BUFFER = 4 * 1024 * 1024
const emptyScope = { section: 'all', uid: '', from: '', to: '' }

export default function AdminCustomerExport({lang='ar'}={}) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [scope, setScope] = useState(emptyScope)
  const [format, setFormat] = useState('json')
  const [authAt,setAuthAt]=useState(0)
  const [audit,setAudit]=useState([])
  const [auditState,setAuditState,lastRead]=useReadState('idle')
  const [auditCursor,setAuditCursor]=useState(null),[auditMore,setAuditMore]=useState(false)
  const auditEpoch=useRef(0),auditLock=useRef(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [resume, setResume] = useState(false)
  const [download, setDownload] = useState(null)
  const retained = useRef(null)
  const fallbackUrl = useRef('')
  const lock = useRef(false)
  const disposed = useRef(false)
  const session=useRef(createExportSession())
  useAdminDraftProtection(resume,busy)
  useEffect(() => {
    disposed.current = false
    session.current=createExportSession()
    session.current.account(auth.currentUser?.uid||null)
    const stop=onAuthStateChanged(auth,user=>{
      const next=user?.uid||null,previous=session.current.capture().uid
      session.current.account(next)
      if(previous===next)return
      auditEpoch.current++;auditLock.current=false;retained.current=null;setResume(false);setAuthAt(0);setAudit([]);setAuditCursor(null);setAuditMore(false);setAuditState('idle');setStatus('');setError('')
      URL.revokeObjectURL(fallbackUrl.current);fallbackUrl.current='';setDownload(null)
    })
    return () => {
      disposed.current = true
      auditEpoch.current++
      session.current.dispose();stop()
      URL.revokeObjectURL(fallbackUrl.current)
    }
  }, [])

  const savePart = (pieces, fileFormat, name) => {
    URL.revokeObjectURL(fallbackUrl.current)
    fallbackUrl.current = URL.createObjectURL(new Blob(pieces, { type: fileFormat === 'csv' ? 'text/csv;charset=utf-8' : 'application/json' }))
    setDownload({ url: fallbackUrl.current, name })
  }

  const recheck = async () => {
    if (lock.current || !auth.currentUser) return
    lock.current = true
    setBusy(true)
    setError('')
    setAuthAt(0)
    const stamp=session.current.capture()
    try {
      const user = auth.currentUser
      await reauthenticateWithPopup(user, new GoogleAuthProvider())
      const result = await user.getIdTokenResult(true)
      if (!session.current.valid(stamp,auth.currentUser?.uid)) return
      setAuthAt(Date.parse(result.authTime))
      setStatus(at('الدخول اتأكد. تقدر تبدأ التصدير.'))
    } catch { if(session.current.valid(stamp,auth.currentUser?.uid)){setStatus('');setError(at('تأكيد الدخول بجوجل ما اكتملش.'))} }
    finally { lock.current = false;setBusy(false) }
  }

  const loadAudit = async (append=false) => {
    if(auditLock.current)return
    auditLock.current=true
    const stamp=session.current.capture(),epoch=++auditEpoch.current
    setAuditState('loading')
    try {
      const records=await withDeadline(getDocsFromServer(query(collection(db,'customerExportAudit'),orderBy('ts','desc'),orderBy(documentId(),'desc'),...(append&&auditCursor?[startAfter(auditCursor)]:[]),limit(EXPORT_AUDIT_PAGE+1))))
      // A read that never settles has to reach a state the reader can act on, not sit on «جاري التحميل».
      if(records?.timedOut)throw new Error('timeout')
      if(epoch!==auditEpoch.current||!session.current.valid(stamp,auth.currentUser?.uid))return
      const page=exportAuditPage(records.docs)
      setAudit(previous=>append?mergeExportAudit(previous,page.rows):page.rows)
      setAuditCursor(page.cursor);setAuditMore(page.more);setAuditState('ready')
    } catch { if(epoch===auditEpoch.current&&session.current.valid(stamp,auth.currentUser?.uid))setAuditState('error') }
    finally{if(epoch===auditEpoch.current)auditLock.current=false}
  }

  const exportData = async (continueFromPrevious = false) => {
    if (lock.current || !auth.currentUser) return
    if (!authAt || Date.now()-authAt >= 9 * 60000) {
      setAuthAt(0);setError(at('مدة تأكيد الدخول خلصت. أكد الدخول بجوجل تاني.'))
      return
    }
    lock.current = true
    setBusy(true)
    setError('')
    setStatus(at('جاري تجهيز التصدير…'))
    let output
    let progress
    let writer
    let partNumber
    let pieces = []
    let bytes = 0
    let next
    let interrupted=''
    const stamp=session.current.capture()
    const check=()=>{if(!session.current.valid(stamp,auth.currentUser?.uid))throw new Error(at('جلسة الإدارة اتغيرت. مفيش ملف جاهز من الجلسة القديمة.'))}
    try {
      check()
      progress = continueFromPrevious ? (retained.current?{...retained.current}:null) : { scope: { ...scope, uid: scope.uid.trim() }, format, part: 0, total: 0 }
      if (!progress) throw new Error(at('مفيش تصدير محفوظ للاستكمال.'))
      partNumber = progress.part + 1
      const fileFormat = progress.format
      const name = `rafeeq-customer-data-part-${partNumber}.${fileFormat}`
      // Opening the picker first retains the user gesture. Nothing is written until authorization succeeds.
      const file = typeof window.showSaveFilePicker === 'function'
        ? await window.showSaveFilePicker({ suggestedName: name })
        : null
      const account = auth.currentUser
      if (!account) throw new Error(at('سجّل دخولك الأول.'))
      check()
      if (file){output = await file.createWritable();check()}
      URL.revokeObjectURL(fallbackUrl.current);fallbackUrl.current='';setDownload(null)
      const write = async value => {
        check()
        if (output) await output.write(value)
        else { pieces.push(value); bytes += new TextEncoder().encode(value).length }
      }
      next = progress.cursor
      do {
        if (disposed.current || auth.currentUser?.uid !== account.uid) throw new Error(at('جلسة الإدارة اتغيرت.'))
        let result
        try{
          result=await adminApi('/api/account', { action: 'customer_export', ...(next ? { cursor: next } : progress.scope) }, 55000)
          check()
          if(!result.ok)throw new Error(result.error||at('دفعة التصدير ما اتحمّلتش.'))
        }catch(reason){
          check()
          if(!writer)throw reason
          interrupted=failureText(reason, lang, at('دفعة التصدير ما اتحمّلتش.'))
          break
        }
        progress.metadata ||= { id: result.id, readTime: result.readTime, scope: result.scope, exclusions: result.exclusions }
        if (!writer) {
          writer = createExportWriter(fileFormat, { ...progress.metadata, part: partNumber })
          await write(writer.start)
        }
        await write(writer.page(result))
        check()
        progress.total += result.records.length
        next = result.cursor
        setStatus(at('اتجهز {n} سجل…',{n:progress.total.toLocaleString(lang==='en'?'en-GB':'ar-EG-u-nu-latn')}))
        // Bound browser memory on browsers without direct-to-file writing.
      } while (next && Date.now()-authAt < 8 * 60000 && (output || bytes < MAX_BUFFER))

      await write(writer.finish(Boolean(next)))
      check()
      if (output) await output.close()
      else savePart(pieces, fileFormat, name)
      check()
      retained.current = next ? { ...progress, cursor: next, part: partNumber } : null
      setResume(Boolean(next))
      if(interrupted)setError(at('التصدير متوقف: {detail} الجزء الجاهز فيه الدفعات المؤكدة فقط. احفظه ثم استكمل من نفس المؤشر؛ مفيش تكرار للسجلات المحفوظة.',{detail:interrupted}))
      setStatus(next ? at('الجزء {part} جاهز{detail}. استكمل باقي التصدير بعد حفظ الملف.',{part:partNumber,detail:interrupted?at(' رغم توقف الدفعة التالية'):''}) : at('التصدير اكتمل: {n} سجل.',{n:progress.total.toLocaleString(lang==='en'?'en-GB':'ar-EG-u-nu-latn')}))
    } catch (reason) {
      try { await output?.abort() } catch { /* ignore an already closed destination */ }
      if(!session.current.valid(stamp,auth.currentUser?.uid))return
      if (reason?.name === 'AbortError') setStatus(at('تم إلغاء اختيار الملف.'))
      else { setStatus('');setError(failureText(reason, lang, at('التصدير ما اكتملش.'))) }
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return <div className="space-y-4" dir={adminDir(lang)}>
    <PageHeader title={at('تصدير بيانات العملاء')} subtitle={at('للمالك فقط — بيطلب تأكيد دخول بجوجل وبيتسجل في سجل التدقيق.')}/>
    <LastRead at={lastRead} state={auditState} lang={lang} />
    <Card title={at('نطاق التصدير')}>
      <form className="space-y-4" onSubmit={event=>{event.preventDefault();exportData()}}>
        <div className="grid items-end gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-bold">{at('القسم')}<select className={inputCls} disabled={busy} value={scope.section} onChange={e=>setScope(s=>({...s,section:e.target.value}))}>{SECTIONS.map(([value,label])=><option key={value} value={value}>{at(label)}</option>)}</select></label>
          <label className="grid gap-1 text-sm font-bold">{at('معرّف مستخدم محدد')}<input className={inputCls} dir="ltr" maxLength={128} pattern="[A-Za-z0-9_\-]{1,128}" disabled={busy} placeholder="UID" value={scope.uid} onChange={e=>setScope(s=>({...s,uid:e.target.value}))}/>{!scope.uid.trim()&&<span role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-bold text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">{at('المعرّف فاضي = التصدير هيشمل كل الحسابات في القسم.')}</span>}</label>
          <label className="grid gap-1 text-sm font-bold">{at('من تاريخ')}<DateInput lang={lang} className={inputCls+' text-start'} disabled={busy} value={scope.from} onChange={e=>setScope(s=>({...s,from:e.target.value}))}/></label>
          <label className="grid gap-1 text-sm font-bold">{at('لحد تاريخ')}<DateInput lang={lang} className={inputCls+' text-start'} disabled={busy} min={scope.from||undefined} value={scope.to} onChange={e=>setScope(s=>({...s,to:e.target.value}))}/></label>
          <label className="grid gap-1 text-sm font-bold sm:col-span-2">{at('صيغة الملف')}<select className={inputCls+' w-full'} disabled={busy} value={format} onChange={e=>setFormat(e.target.value)}><option value="json">JSON</option><option value="csv">CSV</option></select></label>
        </div>
        <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{at('الفترة بتوقيت UTC. احفظ الملف في مكان خاص.')}</p>
        {!authAt&&<p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-bold text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">{at('أكّد الدخول بجوجل الأول — التصدير مقفول لحد ما تأكّد.')}</p>}
        <div className="flex flex-wrap gap-2">
          {/* Muse's Export note: the locked button was the prominent one and the action the screen was asking for was
              muted. The primary follows the step the person is on — confirm the sign-in until it is confirmed, then
              start the export. Nothing about what the buttons say changes, only which one leads. */}
          <Button variant={authAt ? undefined : 'primary'} onClick={recheck} disabled={busy}>{at('تأكيد الدخول بجوجل')}</Button>
          <Button type="submit" variant={authAt ? 'primary' : undefined} disabled={busy||!authAt}>{at(busy?'جاري التحضير…':'بدء التصدير')}</Button>
          {resume&&<Button onClick={()=>exportData(true)} disabled={busy||!authAt}>{at('استكمال التصدير')}</Button>}
          {download&&<a href={download.url} download={download.name} className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 py-2 text-sm font-bold">{at('تحميل الجزء الجاهز')}</a>}
        </div>
        {resume&&<p className="text-xs leading-6">{at('الاستكمال من نفس الصفحة والجلسة بس، لنفس القسم والفترة والصيغة، والمؤشر صالح 45 دقيقة من البداية. احفظ كل جزء قبل الاستكمال؛ بداية جديدة = تصدير منفصل.')}</p>}
        {status&&<p role="status" className="text-sm">{status}</p>}
        {error&&<p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{error}</p>}
      </form>
    </Card>
    <Card title={at('سجل التصدير')} actions={<Button disabled={auditState==='loading'} onClick={()=>loadAudit(false)}>{at('تحديث سجل التصدير')}</Button>}>
      <CardState lang={lang}
        state={auditState}
        empty={!audit.length}
        text={at(auditState==='error'?'دفعة سجل التصدير ما اتحمّلتش. النتائج السابقة والمؤشر محفوظين.':auditState==='ready'?'مفيش عمليات تصدير مسجلة.':'')}
        next={at(auditState==='ready'?'أول تصدير هيتسجل هنا.':auditState==='error'?'دوس «إعادة محاولة السجل» وجرّب تاني.':'دوس «تحديث سجل التصدير».')}
        action={auditState==='error'?<Button onClick={()=>loadAudit(false)}>{at('إعادة محاولة السجل')}</Button>:null}
      />
      {!!audit.length&&<><p className="text-xs">{at('محمّل {n} عملية.',{n:audit.length})}</p><ul className="space-y-2 text-sm">
        {audit.map(row=><li key={row.id} className="flex flex-wrap gap-x-3 gap-y-1 rounded-xl bg-paper p-2 dark:bg-night">
          <bdi>{exportAuditDate(row.ts,lang)}</bdi><span>{at('معرّف العملية')} <bdi className="break-all">{auditField(row.id,at('مش مسجّل'))}</bdi></span><span>{at('بواسطة')} <bdi>{auditField(row.by,at('مش مسجّل'))}</bdi></span><bdi>{sectionText(row.section,Object.fromEntries(SECTIONS.map(([k,v])=>[k,at(v)])),lang)}</bdi><span>{at('المجموعة')} <bdi>{auditField(row.collection,at('مش مسجّلة'))}</bdi></span>
          <span>{at(({ started:'بدأ',page:'دفعة',completed:'اكتمل',failed:'تعذر' })[row.status]||row.status)} · {Number.isFinite(row.count)?at('{n} سجل',{n:row.count}):at('عدد السجلات مش مسجّل')}</span>
        </li>)}
      </ul></>}
      {auditMore&&<Button disabled={auditState==='loading'} onClick={()=>loadAudit(true)}>{at('تحميل 20 عملية أقدم')}</Button>}
    </Card>
    <Card title={at('البيانات المستثناة')}><ul className="list-inside list-disc space-y-2 text-sm">{exclusions.map(item=><li key={item}>{at(item)}</li>)}</ul></Card>
  </div>
}
