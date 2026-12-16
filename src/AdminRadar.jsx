import {commitRadarDecision,commitRadarRollback,radarServiceAfter} from './admin/radarDecision'
import {commitRadarQueueDelete} from './admin/radarQueueDelete'
import {radarQueuePayload} from './admin/radarQueuePayload'
import {assertReviewedRadarQueue,RADAR_QUEUE_DESTINATIONS} from './admin/radarQueueReview'
import {useAdminDraftProtection} from './admin/useAdminDraftProtection'
import {RADAR_LISTS,mergeRadarPage,radarPageResult} from './admin/radarPages'
import {funnelReadState,pageReadState} from './admin/radarReadState'
import { invalidateRefCache } from './utils/refCache'
import { afterRefChange } from './admin/packAutoPublish'
import { sharedTopics } from './utils/radarTopics'
import { adminApi } from './admin/api'
import ConfirmModal from './components/ui/ConfirmModal'
import { Button, PageHeader } from './admin/ui'
import LastRead, { useReadState } from './admin/LastReadLine'
import { apiUrl } from './utils/apiBase'
import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Eye, Radio, Rocket } from 'lucide-react'
import { addDoc, collection, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query, runTransaction, serverTimestamp, startAfter, documentId } from 'firebase/firestore'
import { addConfirmed } from './utils/confirmedWrite'
import { auth, db } from './firebase'
import { BUILTIN } from './data/services'
import { buildRadarChangeRecord, RADAR_CATEGORIES, RADAR_REVIEW_STATUSES } from './data/radarSchema'
import { audit } from './audit'
import { failureText } from './utils/failureText'

// A scan stages at most this many results, so every message after it has to say what was left out.
const RADAR_STAGE_CAP = 8
import {radarSourceUrl} from './admin/radarSource.js'
const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const inp = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'

// A service record's title is its name. An id is not a title: «dg-7551f8c9» tells a reader nothing and looks like
// machine output. A record with no name says so, and the id stays visible as the diagnostic it is.
const looksLikeServiceId = value => /^(dg-[0-9a-f]{6,}|[a-z]{2,}-[0-9a-f]{6,})$/i.test(String(value || '').trim())
const serviceTitle = row => {
  const name = String(row?.serviceName || '').trim()
  return name && !looksLikeServiceId(name) && name !== row?.serviceId ? name : 'بدون اسم'
}

export default function AdminRadar({ canPublishTips }) {
  const [section, setSection] = useState('gov') // gov | transit | trains | schools | tips | __other
  // Every mode a record can carry. A row written with anything else used to belong to no tab at all: the counter said
  // five loaded, every tab said zero, and the record could not be reached, reviewed or removed. Anything outside this
  // list now has its own tab instead of disappearing.
  const QUEUE_MODES = ['gov','transit','trains','schools','tips']
  const [rss, setRss] = useState({ loading: false, items: [], checkedAt: '' })
  const [queue, setQueue] = useState([])
  const [staged, setStaged] = useState([])
  const [snapshots, setSnapshots] = useState([])
  const [extractUrl, setExtractUrl] = useState('')
  const [extractRaw, setExtractRaw] = useState('')
  const [extractBusy, setExtractBusy] = useState(false)
  const [form, setForm] = useState({
    serviceId: BUILTIN[0].id,
    category: 'fees',
    previousInfo: '',
    newInfo: '',
    officialSourceUrl: '',
    sourceAuthority: '',
    sourceType: 'official',
    effectiveDate: '',
    confidence: 'high',
    userExplanation: ''
  })
  const [msg, setMsg] = useState('')

  const [readState,setReadState,lastRead]=useReadState('loading')
  const [readErrors,setReadErrors]=useState([])
  const [confirmRemove,setConfirmRemove]=useState(null),[removeError,setRemoveError]=useState('')
  const [rollbackReview,setRollbackReview]=useState(null),[rollbackError,setRollbackError]=useState('')
  const [decisionReview,setDecisionReview]=useState(null),[decisionError,setDecisionError]=useState(''),[decisionReason,setDecisionReason]=useState('')
  const [queueReview,setQueueReview]=useState(null),[queueReviewError,setQueueReviewError]=useState('')
  const [topicReview,setTopicReview]=useState(null)
  const [reviewBusy,setReviewBusy]=useState(false)
  const reviewLock=useRef(false)
  useAdminDraftProtection(!!queueReview||!!confirmRemove||!!decisionReview||!!rollbackReview,reviewBusy)
  const [pageState,setPageState]=useState({})
  const pageRefs=useRef({}),pageLocks=useRef({}),pageRetries=useRef({}),pageGeneration=useRef(0)
  useEffect(()=>()=>{pageGeneration.current++},[])
  const setters={radarChanges:setStaged,radarQueue:setQueue,serviceVersions:setSnapshots}
  const loadPage=async(name,append=false,scope=pageRefs.current[name]?.scope||'dated')=>{
    if(pageLocks.current[name])return
    pageLocks.current[name]=true
    const config=RADAR_LISTS[name],previous=pageRefs.current[name]||{},generation=pageGeneration.current
    pageRetries.current[name]={append,scope}
    setPageState(old=>({...old,[name]:{...old[name],state:'loading'}}))
    try{
      const snapshot=await getDocsFromServer(query(collection(db,name),...(scope==='all'?[orderBy(documentId(),'asc')]:[orderBy(config.sort,'desc'),orderBy(documentId(),'desc')]),...(append&&previous.cursor?[startAfter(previous.cursor)]:[]),limit(config.size+1)))
      if(generation!==pageGeneration.current)return
      const next=radarPageResult(snapshot.docs,config.size)
      setters[name](old=>mergeRadarPage(old,next.rows,append))
      pageRefs.current[name]={cursor:next.cursor,more:next.more,scope}
      setPageState(old=>({...old,[name]:{state:'ready',more:next.more,scope,count:append?(old[name]?.count||0)+next.rows.length:next.rows.length}}))
      setReadErrors(old=>old.filter(label=>label!==config.label))
    }catch{
      if(generation!==pageGeneration.current)return
      setPageState(old=>({...old,[name]:{...old[name],state:'error'}}))
      setReadErrors(old=>[...new Set([...old,config.label])])
    }finally{pageLocks.current[name]=false}
  }
  const loadAll=async()=>{
    if(Object.values(pageLocks.current).some(Boolean)||queueReview)return
    setReadState('loading')
    await Promise.all(Object.keys(RADAR_LISTS).map(name=>loadPage(name)))
    setReadState('ready')
  }
  const pageControls=name=><div className="space-y-2 text-xs" data-testid={'radar-page-'+name}>
    <div role="status">{(()=>{const st=pageReadState(pageState[name]);return st==='counted'?<>محمّل <bdi className="rf-num">{pageState[name].count||0}</bdi> سجل: {RADAR_LISTS[name].label}.</>:<>{st==='loading'?'جاري قراءة':'لسه ما اتقراش'}: {RADAR_LISTS[name].label}، فمفيش عدد محمّل.</>})()} <details className="inline"><summary className="inline cursor-pointer font-bold underline">تفاصيل القراءة</summary> {(pageState[name]?.scope||'dated')==='all'?'كل الهويات، بما فيها بلا تاريخ، بترتيب الهوية مش الأحدث.':'المرتب بالتاريخ فقط، السجلات بلا تاريخ مش ضمن القراءة دي.'} مش إجمالي التاريخ ولا لقطة ثابتة.</details></div>
    <label className="grid gap-1">نطاق {RADAR_LISTS[name].label}<select aria-label={'نطاق '+RADAR_LISTS[name].label} className={inp} value={pageState[name]?.scope||'dated'} disabled={reviewBusy||!!queueReview||pageState[name]?.state==='loading'} onChange={event=>loadPage(name,false,event.target.value)}><option value="dated">السجلات المرتبة بالتاريخ</option><option value="all">كل الهويات، بما فيها بلا تاريخ</option></select></label>
    {pageState[name]?.state==='error'&&<p role="alert">فشلت قراءة {RADAR_LISTS[name].label}. السجلات السابقة ظاهرة للمراجعة فقط. إعادة المحاولة تحتفظ بمكان القراءة.</p>}
    {pageState[name]?.state==='error'&&<Button disabled={reviewBusy||!!queueReview} onClick={()=>{const retry=pageRetries.current[name];loadPage(name,retry?.append||false,retry?.scope||'dated')}}>إعادة محاولة: {RADAR_LISTS[name].label}</Button>}
    <div className="flex flex-wrap gap-2"><Button disabled={reviewBusy||!!queueReview||pageState[name]?.state==='loading'} onClick={()=>loadPage(name)}>تحديث {RADAR_LISTS[name].label}</Button>
    {(pageState[name]?.more||pageRefs.current[name]?.more)&&<Button disabled={reviewBusy||!!queueReview||pageState[name]?.state==='loading'} onClick={()=>loadPage(name,true)}>تحميل المزيد: {RADAR_LISTS[name].label}</Button>}</div>
    {pageState[name]?.state==='loading'&&<p role="status">جاري قراءة الدفعة…</p>}
  </div>

  const review=async work=>{
    if(reviewLock.current)return
    reviewLock.current=true;setReviewBusy(true)
    try{await work()}
    catch{setMsg('التغيير ما اتحفظش. اتأكد من الاتصال والصلاحيات وحاول تاني.')}
    finally{reviewLock.current=false;setReviewBusy(false)}
  }
  useEffect(() => { loadAll() }, [])

  const stageItemsToQueue = async (items, modeOverride = section) => {
    let added = 0, duplicates = 0, unconfirmed = 0
    for (const item of items.slice(0, RADAR_STAGE_CAP)) {
      if (readState!=='ready'||pageState.radarQueue?.state!=='ready'||readErrors.includes('طابور المراجعة')) throw new Error('حدّث طابور المراجعة قبل إضافة نتائج جديدة.')
      if (queue.some(q => q.title === item.title && q.mode === (item.mode || modeOverride))) { duplicates++; continue }
      const created = await addDoc(collection(db, 'radarQueue'), {
        mode: item.mode || modeOverride,
        title: item.title || '',
        summary: item.summary || item.description || '',
        description: item.catAr || item.description || '',
        route: item.route || item.line || '',
        fare: item.fare || item.price || '',
        no: item.no || '',
        dep: item.dep || '',
        arr: item.arr || '',
        stops: Array.isArray(item.stops) ? item.stops : [],
        ageGroup: item.ageGroup || '',
        sourceUrl: radarSourceUrl(item),
        sourceName: item.source || 'مصدر ويب',
        isVerifiedSource: !!item.isVerifiedSource,
        workflowStage: item.isVerifiedSource ? 'needs_verification' : 'detected',
        status: 'pending',
        createdAt: serverTimestamp()
      })
      // addDoc resolves when the write is queued on this device (persistentLocalCache), not when the server
      // has it. The count this screen prints is a number an admin decides on, so a row only counts once the
      // server's own copy exists; anything else is reported as not confirmed instead of as staged.
      const savedRow = await getDocFromServer(doc(db, 'radarQueue', created.id))
      if (!savedRow.exists()) { unconfirmed++; continue }
      added++
    }
    return { added, duplicates, unconfirmed, found: items.length, cap: RADAR_STAGE_CAP, leftOut: Math.max(0, items.length - RADAR_STAGE_CAP) }
  }

  const scanOnline = async () => {
    // «غير مصنّف» is a view of records already here, not a source: there is no feed to scan into it.
    if (section === '__other') { setMsg('القسم «غير مصنّف» بيعرض سجلات موجودة. اختار قسم قبل الاستخراج.'); return }
    setRss(r => ({ ...r, loading: true }))
    setMsg('')
    try {
      const tok = await auth.currentUser.getIdToken()
      const r = await fetch(apiUrl(`/api/radar?mode=${section}`), { headers: { Authorization: 'Bearer ' + tok } })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'تعذر قراءة المصدر')
      const items = j.items || []
      setRss({ loading: false, items, checkedAt: j.checkedAt || '' })
      const staged = await stageItemsToQueue(items, section)
      // An empty result from a source that never answered is not «مفيش جديد». The scan says which happened.
      if (j.sourceFailed) {
        setMsg('المصدر ما ردّش المرة دي، فده مش «مفيش جديد» — جرّب تاني بعد شوية.')
      } else if (j.failedTopics) {
        setMsg(`الفحص رجّع ${items.length} نتيجة، بس ${j.failedTopics} مصدر ما ردّش المرة دي، فالنتيجة ناقصة. جرّب تاني.`)
      } else if (!items.length) {
        setMsg('الفحص ما رجّعش نتايج في المرة دي، فمفيش حاجة اتضافت للطابور.')
      } else if (staged.unconfirmed && !staged.added) {
        setMsg(`الفحص رجّع ${items.length} نتيجة، بس مفيش ولا واحدة اتأكدت في طابور المراجعة على السيرفر. جرّب تاني.`)
      } else if (staged.added) {
        setMsg(`الفحص رجّع ${items.length} نتيجة، ودخل ${staged.added} منهم طابور المراجعة${staged.duplicates ? `، و${staged.duplicates} كانوا موجودين قبل كده` : ''}${staged.unconfirmed ? `، و${staged.unconfirmed} ما اتأكدوش على السيرفر` : ''}.${staged.leftOut ? ` ${staged.leftOut} مش مدخلين: الدفعة بتاخد ${staged.cap} نتيجة كحد أقصى، افحص تاني بعد ما تراجع دول.` : ''}`)
        loadAll()
      } else {
        setMsg(`الفحص رجّع ${items.length} نتيجة، وكلهم موجودين قبل كده في طابور المراجعة (منع التكرار تلقائياً).`)
      }
    } catch {
      setRss(r => ({ ...r, loading: false }))
      setMsg('تعذر الفحص الأونلاين حالياً.')
    }
  }

  const runDirectWebExtraction = async e => {
    e.preventDefault()
    if (section === '__other') { setMsg('القسم «غير مصنّف» بيعرض سجلات موجودة. اختار قسم قبل الاستخراج.'); return }
    if (!extractUrl.trim() && !extractRaw.trim()) return
    setExtractBusy(true)
    setMsg('')
    try {
      const tok = await auth.currentUser.getIdToken()
      const r = await fetch(apiUrl('/api/radar'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
        body: JSON.stringify({ targetMode: section, url: extractUrl.trim(), rawText: extractRaw.trim() })
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'تعذر قراءة المصدر')
      const items = j.items || []
      const staged = await stageItemsToQueue(items, section)
      setExtractUrl('')
      setExtractRaw('')
      setMsg(items.length
        ? `المصدر رجّع ${items.length} عنصر، ودخل ${staged.added} منهم طابور المراجعة (من مرصود لمراجعة)${staged.duplicates ? `، و${staged.duplicates} كانوا موجودين قبل كده` : ''}${staged.leftOut ? `، و${staged.leftOut} مش مدخلين لأن الدفعة بتاخد ${staged.cap} كحد أقصى` : ''}. مفيش حاجة اتعمدت ولا اتنشرت، كله مستني مراجعتك.`
        : 'المصدر ما رجّعش عناصر مهيكلة، فمفيش حاجة اتضافت للطابور.')
      if (staged.added) loadAll()
    } catch (err) {
      setMsg('تعذر الاستخراج من الرابط: ' + (failureText(err, 'ar', '')))
    } finally {
      setExtractBusy(false)
    }
  }

  const approveQueueItem = async (item, options = {}) => {
    const silent = options.silent === true
    if(item.knowledgeCandidate){
      const title=window.prompt('عنوان الدليل بعد المراجعة:')
      if(!title)return
      const summary=window.prompt('ملخص جديد من غير بيانات شخصية أو جرعات علاجية:')
      if(!summary)return
      const sourceUrl=window.prompt('الرابط الرسمي اللي راجعت منه المعلومة:')
      if(!sourceUrl||!window.confirm('راجعت صحة الملخص، والحقوق، والخصوصية؟'))return
      const result=await adminApi('/api/community',{action:'points_knowledge_publish',reference:item.id,title,summary,sourceUrl,confirmed:true})
      setMsg(result.ok?'تم نشر الدليل وتسجيل الاعتماد.':result.error)
      if(result.ok)await loadAll()
      return
    }
    try {
      const reviewer = auth.currentUser?.email || 'admin'
      radarQueuePayload(item,{reviewer,timestamp:null})
      const {id,...expected}=item
      const ref = doc(db, 'radarQueue', id),auditRef=doc(collection(db,'auditLog'))
      await runTransaction(db, async transaction => {
        const current = await transaction.get(ref)
        assertReviewedRadarQueue(current.exists()?current.data():null,expected)
        const item = current.data()
        const publish = (name, data) => {
          const target = doc(collection(db, name))
          transaction.set(target, { ...data, id: target.id })
        }
        for(const row of radarQueuePayload(item,{reviewer,timestamp:serverTimestamp()}))publish(row.collection,row.data)
        transaction.set(auditRef,{action:'radar_queue_publish',target:id,mode:item.mode,title:item.title||'',before:expected,by:reviewer,ts:serverTimestamp()})
        transaction.update(ref, {
          status: 'published',
          workflowStage: 'published',
          reviewedBy: reviewer,
          publishedAt: serverTimestamp()
        })
      })
      invalidateRefCache()
      setQueueReview(null);setQueueReviewError('')
      if(!silent){
        setMsg('تم الاعتماد والنشر داخل التطبيق مباشرة مع توثيق هوية المراجع!')
        await Promise.all(Object.keys(RADAR_LISTS).map(name=>loadPage(name)))
      }
      return true
    } catch (error) {
      if(silent)return false
      setQueueReviewError(failureText(error, 'ar', 'تعذر النشر. النتيجة ما اتغيرتش.'));
      setMsg('تعذر النشر: ' + failureText(error, 'ar'))
      return false
    }
  }

  // One decision over a topic approves every source under it as it stands at this moment. Each source still goes through
  // its own reviewed-payload check, so a source edited after the confirmation opened fails that check and stays in the
  // queue on its own: the group approval never covers content that changed after it was given.
  const approveTopic = group => review(async () => {
    const targets = group.items.filter(item => !item.knowledgeCandidate)
    let done = 0, held = 0
    for (const item of targets) { if (await approveQueueItem(item, { silent: true })) done++; else held++ }
    const skipped = group.items.length - targets.length
    setMsg(`اتعمد ${done} من ${targets.length} مصدر في موضوع «${group.label}».${held ? ` ${held} ما اتحفظش، غالبًا اتغيّر بعد فتح المراجعة، ورجع للطابور لوحده.` : ''}${skipped ? ' المصادر اللي محتاجة عنوان وملخص بنفسها بتتعمد لوحدها.' : ''}`)
    setTopicReview(null)
    await Promise.all(Object.keys(RADAR_LISTS).map(name=>loadPage(name)))
  })

  const removeQueueItem = async (item) => {
    try{
      if(item.knowledgeCandidate){
        const result=await adminApi('/api/community',{action:'points_knowledge_reject',reference:item.id})
        if(!result.ok)throw new Error(result.error)
      }else{
        const {id,...expected}=item
        await runTransaction(db,transaction=>commitRadarQueueDelete({transaction,ref:doc(db,'radarQueue',id),auditRef:doc(collection(db,'auditLog')),expected,actor:auth.currentUser?.email||'',timestamp:serverTimestamp()}))
      }
      setConfirmRemove(null);setRemoveError('');setMsg('تم حذف العنصر من طابور المراجعة. سجل التدقيق محفوظ.')
      await loadPage('radarQueue')
    }catch(e){setRemoveError(failureText(e, 'ar', 'تعذر إزالة النتيجة.'))}
  }

  const stageChange = e => {
    e.preventDefault()
    review(async()=>{
    if (!form.newInfo.trim()) return
    const svc = BUILTIN.find(x => x.id === form.serviceId)
    const rec = buildRadarChangeRecord({
      ...form,
      // The id is not a name. Writing it here is how «dg-7551f8c9» ended up as a record's title; the id already has
      // its own field, and the list renders «بدون اسم» when the name is missing.
      serviceName: svc?.name || '',
      previousInfo: form.previousInfo || (svc?.fees?.[0]?.price ? `الرسوم الحالية: ${svc.fees[0].price}` : ''),
      reviewerEmail: auth.currentUser?.email || ''
    })
    // «تم حفظ التغيير» waits for the server's own copy: a queued write proves nothing (confirmedWrite.js).
    await addConfirmed({ db, path: 'radarChanges', payload: rec })
    await audit('radar_stage', `${rec.serviceName}: ${rec.category}`)
    setForm(f => ({ ...f, previousInfo: '', newInfo: '', userExplanation: '' }))
    setMsg('تم حفظ التغيير في مرحلة «مراجعة» ولن يُنشر للمستخدمين قبل الاعتماد.')
    await loadAll()
    })
  }

  const openDecision=async(item,status)=>{
    setDecisionError('');setDecisionReason('')
    try{
      const {id,...expectedChange}=item
      let expectedService=null,effectiveService=null
      if(status==='approved'){
        if(!item.serviceId)throw Error('هوية الخدمة ناقصة.')
        const fresh=await getDocFromServer(doc(db,'services',item.serviceId))
        expectedService=fresh.exists()?fresh.data():null
        effectiveService=expectedService||BUILTIN.find(row=>row.id===item.serviceId)
        radarServiceAfter(effectiveService,expectedChange,id,auth.currentUser?.email||'')
      }
      setDecisionReview({id,status,expectedChange,expectedService,effectiveService})
    }catch(e){setMsg(failureText(e, 'ar', 'تعذر تحميل الخدمة للمراجعة.'))}
  }
  const decide=async()=>{
    const approved=decisionReview;if(!approved)return
    try{
      await runTransaction(db,transaction=>commitRadarDecision({transaction,changeRef:doc(db,'radarChanges',approved.id),serviceRef:approved.status==='approved'?doc(db,'services',approved.expectedChange.serviceId):null,versionRef:doc(collection(db,'serviceVersions')),auditRef:doc(collection(db,'auditLog')),...approved,reason:decisionReason,actor:auth.currentUser?.email||'',timestamp:serverTimestamp(),at:new Date().toISOString()}))
      afterRefChange('services');setDecisionReview(null);setMsg('اتحفظ القرار. اعتماد التحديث هنا ينشر ملاحظة مصدرية، مش استبدال الرسوم والأوراق أو توثيق الخدمة كلها.')
      await Promise.all(Object.keys(RADAR_LISTS).map(name=>loadPage(name)))
    }catch(e){setDecisionError(failureText(e, 'ar', 'تعذر حفظ القرار.'))}
  }

  const openRollback=async snapshot=>{
    setRollbackError('')
    try{
      const {id,...expectedVersion}=snapshot
      if(expectedVersion.schemaVersion!==2||!expectedVersion.after||!Object.hasOwn(expectedVersion,'previousCloud'))throw Error('النسخة القديمة مش مدعومة للاسترجاع الآمن. استخدم محرر الخدمة ومراجعة الحقول.')
      const [service,change]=await Promise.all([getDocFromServer(doc(db,'services',snapshot.serviceId)),getDocFromServer(doc(db,'radarChanges',snapshot.radarChangeId))])
      if(!service.exists()||!change.exists())throw Error('الخدمة أو قرار التحديث مش متاح.')
      setRollbackReview({id,expectedVersion,expectedService:service.data(),expectedChange:change.data()})
    }catch(e){setMsg(failureText(e, 'ar', 'تعذر تحميل مراجعة الاسترجاع.'))}
  }
  const rollbackSnapshot=async()=>{
    const captured=rollbackReview;if(!captured)return
    try{
      await runTransaction(db,transaction=>commitRadarRollback({transaction,serviceRef:doc(db,'services',captured.expectedVersion.serviceId),changeRef:doc(db,'radarChanges',captured.expectedVersion.radarChangeId),versionRef:doc(db,'serviceVersions',captured.id),auditRef:doc(collection(db,'auditLog')),...captured,actor:auth.currentUser?.email||'',timestamp:serverTimestamp()}))
      afterRefChange('services');setRollbackReview(null);setMsg('اترجعت النسخة السابقة مع سجل تدقيق.');await loadAll()
    }catch(e){setRollbackError(failureText(e, 'ar', 'تعذر الاسترجاع.'))}
  }

  const isUnfiled = q => !QUEUE_MODES.includes(q.mode)
  const visibleQueue = queue.filter(q => (section === '__other' ? isUnfiled(q) : q.mode === section) && !['published','rejected'].includes(q.status))

  const SECTION_LABELS = {
    gov: 'المصالح الحكومية والرسوم',
    transit: 'خطوط المواصلات والمترو والأتوبيس السريع',
    trains: 'القطارات ومواعيد السكة الحديد',
    schools: 'المدارس والتنسيق',
    tips: 'النصائح الذكية اليومية'
  }

  return (
    <div className="space-y-4">
      {/* The sidebar calls this screen «مراجعة البيانات» and the page used to title itself «نظرة عامة», the same words
          as home, so a reader had two screens with one name and no way to tell which one they were on. The title now
          names the section and what it does. */}
      <PageHeader title="مراجعة البيانات" subtitle="اقتراحات تحديث الخدمات اللي مستنية قرار: اعتماد أو رفض، مع مصدر ومقارنة قبل/بعد." actions={<Button disabled={readState==='loading'||reviewBusy} onClick={loadAll}>تحديث السجلات</Button>}/>
      <LastRead at={lastRead} state={readState} />
      {readState==='loading'&&<p role="status" className="text-sm">لسه ما اتقرأش: سجلات المراجعة.</p>}
      {!!readErrors.length&&<p role="alert" className="text-sm text-rose-700 dark:text-rose-300">تعذر تحميل {readErrors.join('، ')}.</p>}
      <ConfirmModal open={!!rollbackReview} danger title="مراجعة استرجاع نسخة الخدمة" confirmText="تأكيد استرجاع الخدمة" confirmDisabled={reviewBusy||!!rollbackError} cancelDisabled={reviewBusy} error={rollbackError} onCancel={()=>{if(!reviewBusy){setRollbackReview(null);setRollbackError('')}}} onConfirm={()=>review(rollbackSnapshot)} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-words"><bdi className="block">{rollbackReview?.expectedVersion.serviceId}</bdi><b className="block">{rollbackReview?.expectedVersion.serviceName}</b><span className="block">الاسترجاع يعيد السجل السابق بالكامل، أو يزيل التجاوز السحابي لو الخدمة كانت مدمجة فقط. أي تعديل أحدث يوقف العملية. النسخ القديمة غير المسجلة بالمقارنة الآمنة لا تُسترجع تلقائيًا.</span><span className="block whitespace-pre-wrap" dir="auto">{rollbackReview&&JSON.stringify(rollbackReview.expectedVersion.previousCloud,null,2)}</span></span>}/>
      <ConfirmModal open={!!decisionReview} title="مراجعة قرار تحديث الخدمة" confirmText="تأكيد قرار التحديث" confirmDisabled={reviewBusy||!!decisionError} cancelDisabled={reviewBusy} error={decisionError} onCancel={()=>{if(!reviewBusy){setDecisionReview(null);setDecisionError('');setDecisionReason('')}}} onConfirm={()=>review(decide)} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-words"><bdi className="block">{decisionReview?.id}</bdi><b className="block">{decisionReview?.expectedChange.serviceName}</b><span className="block">القرار: {RADAR_REVIEW_STATUSES[decisionReview?.status]?.label}</span><span className="block">قبل: {decisionReview?.expectedChange.previousInfo||'غير مسجل'}</span><span className="block">المقترح: {decisionReview?.expectedChange.newInfo}</span><bdi className="block">{decisionReview?.expectedChange.officialSourceUrl}</bdi><span className="block">الاعتماد ينشر ملاحظة مصدرية فقط، مش تعديل تلقائي للرسوم أو الأوراق أو الخطوات، ومش توثيق جديد لكل حقول الخدمة. استخدم محرر الخدمة للتعديل المنظم. أي تغيير متزامن في التحديث أو الخدمة يوقف الحفظ.</span>{decisionReview?.status!=='approved'&&<label className="block font-bold">سبب القرار (اختياري)<input className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-night-line dark:bg-night" value={decisionReason} maxLength={300} placeholder="مثال: المصدر مش رسمي أو النص مش مطابق" onChange={event=>setDecisionReason(event.target.value)}/><span className="mt-1 block text-xs font-normal text-slate-500 dark:text-slate-400">بيتحفظ مع القرار في سجل التدقيق. سيبته فاضي = مفيش سبب مسجّل.</span></label>}</span>}/>
      <ConfirmModal open={!!topicReview} title="اعتماد موضوع كامل" confirmText="تأكيد اعتماد الموضوع" cancelText="إلغاء" confirmDisabled={reviewBusy||!topicReview?.items?.length} cancelDisabled={reviewBusy} onCancel={()=>{if(!reviewBusy)setTopicReview(null)}} onConfirm={()=>approveTopic(topicReview)} message={topicReview?<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-words"><b className="block">{topicReview.label}</b><span className="block">{topicReview.items.length} مصدر تحت الموضوع ده:</span><ul className="list-disc space-y-1 ps-5">{topicReview.items.map(item=><li key={item.id}><span className="block">{item.title||'بدون عنوان'}</span><bdi className="block text-xs">{item.id}</bdi></li>)}</ul><span className="block font-bold">الاعتماد ده بيغطي المصادر زي ما هي دلوقتي. أي مصدر يتعدّل بعد الاعتماد بيرجع للطابور لوحده، والاعتماد ما بيغطيهوش.</span><span className="block">كل مصدر بيتحفظ لوحده بنفس فحص المحتوى المراجَع، فالمصدر اللي اتغيّر بينهم ما بيتنشرش. النشر يضيف سجلات ظاهرة للمستخدمين، والنتيجة وسجل التدقيق بيتحفظوا مع بعض.</span></span>:''}/>
            <ConfirmModal open={!!queueReview} title="مراجعة نشر نتيجة الرادار" confirmText="تأكيد نشر النتيجة" confirmDisabled={reviewBusy||!!queueReviewError} cancelDisabled={reviewBusy} error={queueReviewError} onCancel={()=>{if(!reviewBusy){setQueueReview(null);setQueueReviewError('')}}} onConfirm={()=>review(()=>approveQueueItem(queueReview))} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-words"><bdi className="block">{queueReview?.id}</bdi><span className="block">الوجهة: {RADAR_QUEUE_DESTINATIONS[queueReview?.mode]||'غير مدعومة'}</span><b className="block">{queueReview?.title}</b><span className="block">{queueReview?.summary||queueReview?.description||'مفيش ملخص مسجل'}</span>{queueReview?.route&&<span className="block">المسار: {queueReview.route}</span>}{queueReview?.fare&&<span className="block">نص السعر في النتيجة: {queueReview.fare}</span>}<bdi className="block">{queueReview?.sourceUrl||'مفيش رابط مصدر مسجل'}</bdi><span className="block whitespace-pre-wrap" dir="auto">{queueReview&&JSON.stringify(Object.fromEntries(Object.entries(queueReview).filter(([key])=>key!=='id')),null,2)}</span><span className="block">النشر يضيف سجلات ظاهرة للمستخدمين، مش مجرد نقل لطابور تاني. اسم الجهة أو نطاقها مش تحقق من كل التفاصيل. راجع النص والمصدر وهوية الهدف قبل التأكيد. أي تغيير في النتيجة بعد فتح المراجعة يوقف الحفظ.</span></span>}/>
      <ConfirmModal open={!!confirmRemove} danger title={'حذف نتيجة الطابور: '+(confirmRemove?.title||'')} message={<span className="block break-words"><bdi className="block">{confirmRemove?.id}</bdi><span className="block">{confirmRemove?.summary||confirmRemove?.description||''}</span><span className="block">الإزالة من طابور المراجعة فقط، مش حذف سجلات منشورة أو سجل التدقيق. أي تغيير في النتيجة بعد فتح التأكيد يوقف الإزالة.</span></span>} error={removeError} confirmDisabled={reviewBusy||!!removeError} cancelDisabled={reviewBusy}
        onCancel={()=>{if(!reviewBusy){setConfirmRemove(null);setRemoveError('')}}} onConfirm={()=>review(()=>removeQueueItem(confirmRemove))}/>

      <details className="text-xs text-slate-500 dark:text-slate-400"><summary className="cursor-pointer font-bold">العدادات للمحمّل فقط</summary><p>عدادات القوائم تخص السجلات المحمّلة فقط. حمّل دفعات إضافية لكل قائمة للوصول للتاريخ الأقدم.</p></details>
      {/* Workflow Pipeline Banner */}
      {(()=>{const all=[...queue,...staged],cnt=k=>all.filter(q=>(q.workflowStage||q.status)===k||q.status===k).length,funnel=funnelReadState({readState,readErrors,listCount:Object.keys(RADAR_LISTS).length})
        const steps=[['detected','مرصود',Radio,'bg-amber-100 text-amber-900',cnt('detected')],['needs_verification','مراجعة',Eye,'bg-orange-100 text-orange-900',cnt('needs_verification')],['approved','معتمد',CheckCircle2,'bg-teal-100 text-teal-900',cnt('approved')],['published','منشور',Rocket,'bg-brand text-white',cnt('published')]]
        return <div data-testid="radar-strip" className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-brand/30 bg-mint-wash/40 px-4 py-2.5 text-xs font-bold dark:bg-night">
          {steps.map(([k,l,Icon,tone,n],i)=><span key={k} className="inline-flex items-center gap-1.5">{i>0&&<span aria-hidden="true">←</span>}<span className={'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 '+tone}><Icon size={13}/>{l} {funnel==='ready'?<bdi className="rf-num">{n}</bdi>:<span className="font-normal">{funnel==='loading'?'جاري':funnel==='unread'?'مش مقروء':'ناقص'}</span>}</span></span>)}
          {/* The funnel and the queue count different things unless both say their scope on the line: the funnel is
              every loaded record, the queue is the records of the section being reviewed. Two numbers with one small
              caveat below them read as a broken screen. */}
          <span className="font-normal text-slate-500 dark:text-slate-400">{funnel==='ready'?<>من <bdi className="rf-num">{all.length}</bdi> سجل محمّل، مش إجمالي التاريخ</>:funnel==='loading'?'الأعداد لسه ما اتقريتش، مش أصفار':funnel==='unread'?'السجلات ما اتقرتش، فالأعداد دي مش أصفار':'مش محسوب: '+readErrors.join('، ')}</span>
        </div>})()}

      <div className="flex flex-wrap gap-1.5">
        {[
          ['gov', 'مصالح حكومية'],
          ['transit', 'مواصلات وخطوط جديدة'],
          ['trains', 'القطارات والسكة الحديد'],
          ['schools', 'مدارس'],
          ['tips', 'نصائح ذكية للبيت والمشاوير'],
          ['__other', 'غير مصنّف']
        ].map(([k, l]) => {
          // Counted from the rows this page has already read, not from the server: the total the overview card shows is
          // a count query of its own, and the two are allowed to differ while a page is partly read. The caption under
          // the tabs says which one these are, so a reader is never left comparing two numbers that count different things.
          const loadedHere = queue.filter(q => (k === '__other' ? isUnfiled(q) : q.mode === k)).length
          return (
            <button key={k} onClick={() => setSection(k)} className={'rounded-xl px-3.5 py-2 text-xs font-bold transition ' + (section === k ? 'bg-nile text-white dark:bg-brand' : 'bg-white text-slate-600 dark:bg-night-2 dark:text-slate-300')}>{l}{pageReadState(pageState.radarQueue) === 'counted' ? ` · ${loadedHere}` : ''}</button>
          )
        })}
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400" data-testid="radar-tab-counts-note">
        {pageReadState(pageState.radarQueue) === 'counted'
          ? `التابات دي بتقسّم بالسؤال اللي المستخرج اتبعت له (mode)، مش بتحليل محتوى السجل: سجل في قسم «مصالح حكومية» ممكن يكون جواه حقول مواصلات من القالب. والأرقام جنب التابات هي صفوف محمّلة في الصفحة دي (${queue.length} سجل)، مش إجمالي السيرفر — الإجمالي المستني على السيرفر هو رقم كارت «تحديثات بيانات مستنية المراجعة» على الرئيسية.`
          : 'طابور المراجعة ما اتقراش لسه، فمفيش أرقام جنب التابات.'}
      </p>

      <div className={card + ' space-y-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-sm">⚡ المهام التلقائية واستخراج البيانات الذكي في {SECTION_LABELS[section]}</h2>
            <p className="text-xs text-slate-500">يستخرج بيانات مهيكلة (خطوط مواصلات، قطارات، إرشادات أسرة، مصالح، ونصائح) من المصادر الرسمية والإنترنت ويضعها في طابور المراجعة لتعتمدها بضغطة زر.</p>
          </div>
          <button onClick={scanOnline} disabled={rss.loading} className="min-h-11 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white disabled:opacity-50 sm:min-h-9">
            {rss.loading ? 'جاري السحب والاستخراج...' : 'بحث وجلب بيانات مهيكلة الآن'}
          </button>
        </div>

        <form onSubmit={runDirectWebExtraction} className="rounded-2xl border border-softgray bg-paper p-3 dark:border-night-line dark:bg-night space-y-2">
          <p className="text-xs font-extrabold text-nile dark:text-mint">🌐 استخراج مخصص من أي موقع ويب أو جدول بيانات (بدون أخبار)</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              dir="ltr"
              className={inp + ' sm:col-span-2'}
              value={extractUrl}
              onChange={e => setExtractUrl(e.target.value)}
              placeholder="https://... الصق رابط صفحة ويب (هيئة الأنفاق، السكة الحديد، وزارة الصحة...)"
            />
            <button type="submit" disabled={extractBusy} className="min-h-11 rounded-xl bg-nile px-4 py-2 text-xs font-bold text-white dark:bg-brand disabled:opacity-50 sm:min-h-9">
              {extractBusy ? 'جاري التحليل...' : 'استخراج لطابور المراجعة'}
            </button>
          </div>
          <textarea
            rows={2}
            className={inp}
            value={extractRaw}
            onChange={e => setExtractRaw(e.target.value)}
            placeholder="أو الصق نصاً / جدول محطات / مواعيد قطارات / نصائح هنا ليتم تفكيكه وتحويله لبطاقات جاهزة للمراجعة..."
          />
        </form>

        {msg && <p className="rounded-xl bg-mint/40 px-3 py-2 text-xs font-bold text-navy dark:bg-night dark:text-mint">{msg}</p>}

        <div className="space-y-2">
          <h3 className="text-xs font-bold text-slate-500">قائمة الانتظار للمراجعة والاعتماد {(()=>{const st=pageReadState(pageState.radarQueue);return st==='counted'?`(${visibleQueue.length} من ${queue.length} محمّل في القسم ده)`:st==='loading'?'(جاري قراءة القائمة، فمفيش عدد)':'(القائمة لسه ما اتقرتش، فمفيش عدد)'})()}</h3>
          {(()=>{const groups=sharedTopics(visibleQueue);if(!groups.length)return null;return <div className="rounded-xl border border-brand/30 bg-mint-wash/40 p-2 dark:bg-night"><p className="text-xs font-bold">مواضيع فيها أكتر من مصدر: قرار واحد لكل موضوع</p>{groups.map(group=><div key={group.key} className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs"><span className="min-w-0 break-words">{group.label} · {group.items.length} مصدر</span><button disabled={reviewBusy||pageState.radarQueue?.state!=='ready'} onClick={()=>setTopicReview(group)} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-2.5 py-1 font-bold text-white">اعتماد الموضوع كله</button></div>)}</div>})()}
          {pageControls('radarQueue')}{visibleQueue.map(item => (
            <div key={item.id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-night-line">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-brand/15 px-2 py-0.5 text-xs font-extrabold text-brand dark:text-mint">{item.description || SECTION_LABELS[item.mode] || item.mode}</span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">{({detected:'مرصود',needs_verification:'مراجعة',approved:'معتمد',published:'منشور'})[item.workflowStage||'detected']||<bdi dir="ltr" className="font-mono">{item.workflowStage}</bdi>}</span>
                  <p className="font-bold text-sm">{item.title}</p>
                </div>
                {item.sourcePostId&&<p dir="auto">مرجع مشاركة المجتمع: {item.sourcePostId}</p>}
                {item.summary && <p className="text-slate-600 dark:text-slate-300 leading-5">{item.summary}</p>}
                {(item.route || item.fare) && <p className="text-xs font-bold text-nile dark:text-mint">{item.route ? `المسار: ${item.route}` : ''} {item.fare ? `· السعر: ${item.fare}` : ''}</p>}
                <p className="text-xs text-slate-500">{item.ageGroup ? `الفئة: ${item.ageGroup} · ` : ''}{item.sourceName} · {item.isVerifiedSource ? '✓ مصدر رسمي موثق' : 'يحتاج تحقق المشرف'}</p>
              </div>
              <div className="flex min-w-0 max-w-full flex-wrap gap-1.5">
                <button disabled={reviewBusy||pageState.radarQueue?.state!=='ready'||(item.mode==='tips'&&!canPublishTips)} onClick={() => {if(item.knowledgeCandidate)review(()=>approveQueueItem(item));else{setQueueReview(item);try{radarQueuePayload(item,{reviewer:'',timestamp:null});setQueueReviewError('')}catch(e){setQueueReviewError(failureText(e, 'ar'))}}}} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-3 py-1.5 font-bold text-white">اعتماد وإضافة للتطبيق</button>
                {item.mode==='tips'&&!canPublishTips&&<p className="w-full text-xs text-slate-500">النشر لصندوق الرسائل محتاج صلاحية «الرسائل والإشعارات».</p>}
                {section === 'gov' && <button onClick={() => setForm(f => ({ ...f, newInfo: item.title || f.newInfo, officialSourceUrl: item.sourceUrl || f.officialSourceUrl, sourceAuthority: item.sourceName || f.sourceAuthority }))} className="min-h-11 sm:min-h-9 rounded-lg bg-slate-100 px-2.5 py-1.5 font-bold text-nile dark:bg-night dark:text-slate-200">مقارنة قبل/بعد</button>}
                <button disabled={reviewBusy||pageState.radarQueue?.state!=='ready'} onClick={() => {setConfirmRemove(item);setRemoveError('')}} className="min-h-11 sm:min-h-9 rounded-lg bg-rose-50 px-2.5 py-1.5 font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">تجاهل</button>
              </div>
            </div>
          ))}
          {!visibleQueue.length && (pageReadState(pageState.radarQueue)==='counted' ? <p className="text-xs text-slate-400">اضغط «بحث وجلب بيانات مهيكلة الآن» أو الصق رابطاً/نصاً لاستخراج أحدث البيانات في قسم ({SECTION_LABELS[section]}).</p> : <p className="text-xs text-slate-500">{pageReadState(pageState.radarQueue)==='loading' ? 'جاري قراءة طابور المراجعة…' : 'طابور المراجعة ما اتقراش، فالقائمة دي مش فاضية، هي لسه ما اتقرتش.'}</p>)}
        </div>
      </div>

      {section === 'gov' && (
        <>
          <form onSubmit={stageChange} className={card + ' space-y-2'}>
            <h3 className="text-sm font-bold">تسجيل ومقارنة تحديث على مصلحة قائمة</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select className={inp} value={form.serviceId} onChange={e => setForm({ ...form, serviceId: e.target.value })}>
                {BUILTIN.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select className={inp} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {RADAR_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <textarea className={inp} rows={2} placeholder="المعلومة السابقة" value={form.previousInfo} onChange={e => setForm({ ...form, previousInfo: e.target.value })} />
              <textarea className={inp} rows={2} placeholder="المعلومة الجديدة المرصودة" value={form.newInfo} onChange={e => setForm({ ...form, newInfo: e.target.value })} />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input className={inp} dir="ltr" placeholder="رابط المصدر الرسمي" value={form.officialSourceUrl} onChange={e => setForm({ ...form, officialSourceUrl: e.target.value })} />
              <input className={inp} placeholder="الجهة المصدرة" value={form.sourceAuthority} onChange={e => setForm({ ...form, sourceAuthority: e.target.value })} />
              <select className={inp} value={form.sourceType} onChange={e => setForm({ ...form, sourceType: e.target.value })}>
                <option value="official">إعلان رسمي</option>
                <option value="third_party">تقرير طرف ثالث</option>
              </select>
            </div>
            <input className={inp} placeholder="شرح مبسط للمستخدم (ما الذي تغير؟)" value={form.userExplanation} onChange={e => setForm({ ...form, userExplanation: e.target.value })} />
            <button type="submit" className="min-h-11 rounded-xl bg-brand px-5 py-2 text-xs font-bold text-white sm:min-h-9">إضافة لقائمة المراجعة</button>
          </form>

          <div className={card + ' space-y-2'}>
            <h3 className="text-sm font-bold">قائمة التغييرات المسجلة ومقارنة قبل/بعد {(()=>{const st=pageReadState(pageState.radarChanges);return st==='counted'?`(${staged.length})`:st==='loading'?'(جاري قراءة القائمة)':'(لسه ما اتقرتش، فمفيش عدد)'})()}</h3>
            {pageControls('radarChanges')}{staged.map(item => (
              <div key={item.id} className="space-y-2 rounded-xl border border-slate-200 dark:border-night-line p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold" title={item.serviceId || ''}>{serviceTitle(item)} · {RADAR_CATEGORIES.find(c => c.id === item.category)?.label}</span>
                  <span className="rounded-full bg-mint-wash px-2.5 py-0.5 text-xs font-bold text-brand dark:bg-brand/20 dark:text-mint">
                    {RADAR_REVIEW_STATUSES[item.reviewStatus]?.label || <bdi dir="ltr" className="font-mono">{item.reviewStatus}</bdi>}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-lg bg-rose-50/70 p-2 dark:bg-rose-950/20">
                    <span className="block text-xs font-bold text-rose-700 dark:text-rose-300">السابق:</span>
                    <p className="text-slate-600 dark:text-slate-300">{item.previousInfo || 'مفيش معلومات سابقة مسجلة'}</p>
                  </div>
                  <div className="rounded-lg bg-emerald/10 p-2 dark:bg-emerald/15">
                    <span className="block text-xs font-bold text-brand dark:text-mint">الجديد:</span>
                    <p className="font-bold text-nile dark:text-white">{item.newInfo}</p>
                  </div>
                </div>
                {item.reviewerEmail && (
                  <p className="text-xs text-slate-400">آخر مراجع: {item.reviewerEmail}{item.lastVerified ? ' · ' + item.lastVerified : ''}</p>
                )}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button disabled={reviewBusy||pageState.radarChanges?.state!=='ready'} onClick={() => review(()=>openDecision(item, 'needs_verification'))} className="min-h-11 sm:min-h-9 rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">طلب تحقق</button>
                  <button disabled={reviewBusy||pageState.radarChanges?.state!=='ready'} onClick={() => review(()=>openDecision(item, 'approved'))} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-2.5 py-1 font-bold text-white">اعتماد ونشر</button>
                  <button disabled={reviewBusy||pageState.radarChanges?.state!=='ready'} onClick={() => review(()=>openDecision(item, 'rejected'))} className="min-h-11 sm:min-h-9 rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">رفض</button>
                </div>
              </div>
            ))}
          </div>

          {/* Historical Snapshots & 1-Click Rollback */}
          <div className={card + ' space-y-2'}>
            <h3 className="text-sm font-bold">⏪ النسخ التاريخية والاسترجاع بعد المراجعة </h3>
            <p className="text-xs text-slate-500">يتم حفظ لقطة تلقائية قبل نشر أي تعديل على الخدمات الحكومية لمراجعة استرجاعها بأمان، من غير الكتابة فوق تعديلات أحدث.</p>
            {pageControls('serviceVersions')}{snapshots.map(s => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs dark:bg-night">
                <div>
                  <p className="font-bold text-nile dark:text-white">{serviceTitle(s)}</p>
                  {serviceTitle(s)==='بدون اسم'&&s.serviceId&&<bdi className="block text-xs font-normal text-slate-500 dark:text-slate-400" dir="ltr">{s.serviceId}</bdi>}
                  <p className="text-xs text-slate-500">بواسطة: {s.by || 'مش مسجل'} · التعديل: {s.newInfo || 'نسخة مؤرشفة'}</p>
                </div>
                <button
                  type="button"
                  disabled={reviewBusy||pageState.serviceVersions?.state!=='ready'} onClick={() => review(()=>openRollback(s))}
                  className="min-h-11 sm:min-h-9 rounded-lg border border-brand px-3 py-1 font-bold text-brand hover:bg-brand hover:text-white transition"
                >
                  استعادة هذه النسخة
                </button>
              </div>
            ))}
            {!snapshots.length && pageReadState(pageState.serviceVersions)==='counted' && <p className="text-xs text-slate-400">لا توجد نسخ مؤرشفة بعد، وهتظهر تلقائياً فور اعتماد أي تعديل.</p>}
          </div>
        </>
      )}
    </div>
  )
}
