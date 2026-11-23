import { invalidateRefCache } from './utils/refCache'
import { adminApi } from './admin/api'
import ConfirmModal from './components/ui/ConfirmModal'
import { Button, PageHeader } from './admin/ui'
import { apiUrl } from './utils/apiBase'
import { useEffect, useRef, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, getDocsFromServer, limit, orderBy, query, runTransaction, serverTimestamp } from 'firebase/firestore'
import { auth, db } from './firebase'
import { BUILTIN } from './data/services'
import { buildRadarChangeRecord, RADAR_CATEGORIES, RADAR_REVIEW_STATUSES } from './data/radarSchema'
import { audit } from './audit'

const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const inp = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'

export default function AdminRadar({ canPublishFamily, canPublishTips }) {
  const [section, setSection] = useState('gov') // gov | transit | trains | family | schools | tips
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

  const [readState,setReadState]=useState('loading')
  const [readErrors,setReadErrors]=useState([])
  const [confirmRemove,setConfirmRemove]=useState(null)
  const [reviewBusy,setReviewBusy]=useState(false)
  const reviewLock=useRef(false)
  const loadAll = async () => {
    setReadState('loading')
    const sources=[
      ['radarChanges','detectedAt',40,setStaged,'التغييرات'],
      ['radarQueue','createdAt',80,setQueue,'طابور المراجعة'],
      ['serviceVersions','archivedAt',20,setSnapshots,'النسخ السابقة']
    ]
    const results=await Promise.all(sources.map(async ([name,sort,max,setRows,label])=>{
      try{
        const snapshot=await getDocsFromServer(query(collection(db,name),orderBy(sort,'desc'),limit(max)))
        setRows(snapshot.docs.map(row=>({...row.data(),id:row.id})))
        return null
      }catch{return label}
    }))
    setReadErrors(results.filter(Boolean))
    setReadState('ready')
  }

  const review=async work=>{
    if(reviewLock.current)return
    reviewLock.current=true;setReviewBusy(true)
    try{await work()}
    catch{setMsg('التغيير ما اتحفظش. اتأكد من الاتصال والصلاحيات وحاول تاني.')}
    finally{reviewLock.current=false;setReviewBusy(false)}
  }
  useEffect(() => { loadAll() }, [])

  const stageItemsToQueue = async (items, modeOverride = section) => {
    let added = 0
    for (const item of items.slice(0, 8)) {
      if (readState!=='ready'||readErrors.includes('طابور المراجعة')) throw new Error('حدّث طابور المراجعة قبل إضافة نتائج جديدة.')
      if (queue.some(q => q.title === item.title && q.mode === (item.mode || modeOverride))) continue
      await addDoc(collection(db, 'radarQueue'), {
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
        sourceUrl: item.link || item.sourceUrl || '',
        sourceName: item.source || 'مصدر ويب',
        isVerifiedSource: !!item.isVerifiedSource,
        workflowStage: item.isVerifiedSource ? 'needs_verification' : 'detected',
        status: 'pending',
        createdAt: serverTimestamp()
      })
      added++
    }
    return added
  }

  const scanOnline = async () => {
    setRss(r => ({ ...r, loading: true }))
    setMsg('')
    try {
      const tok = await auth.currentUser.getIdToken()
      const r = await fetch(apiUrl(`/api/radar?mode=${section}`), { headers: { Authorization: 'Bearer ' + tok } })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'تعذر قراءة المصدر')
      const items = j.items || []
      setRss({ loading: false, items, checkedAt: j.checkedAt || '' })
      const added = await stageItemsToQueue(items, section)
      if (added) {
        setMsg(`تم استخراج ${items.length} سجل وإضافة ${added} عنصر لطابور المراجعة (Detected → Needs Verification).`)
        loadAll()
      } else {
        setMsg(`تم فحص ${items.length} نتيجة — كلها موجودة مسبقاً في طابور المراجعة (منع التكرار تلقائياً).`)
      }
    } catch {
      setRss(r => ({ ...r, loading: false }))
      setMsg('تعذر الفحص الأونلاين حالياً.')
    }
  }

  const runDirectWebExtraction = async e => {
    e.preventDefault()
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
      const added = await stageItemsToQueue(items, section)
      setExtractUrl('')
      setExtractRaw('')
      setMsg(`تم استخراج ${added} عنصر مهيكل من المصدر الخارجي وإضافته لطابور المراجعة والاعتماد!`)
      loadAll()
    } catch (err) {
      setMsg('تعذر الاستخراج من الرابط: ' + (err?.message || ''))
    } finally {
      setExtractBusy(false)
    }
  }

  const approveQueueItem = async (item) => {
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
      const ref = doc(db, 'radarQueue', item.id)
      await runTransaction(db, async transaction => {
        const current = await transaction.get(ref)
        if (!current.exists() || current.data().status !== 'pending') throw new Error('العنصر اتراجع بالفعل')
        const item = current.data()
        const publish = (name, data) => {
          const target = doc(collection(db, name))
          transaction.set(target, { ...data, id: target.id })
        }
        if (item.mode === 'schools') {
          publish('schoolsCatalog', {
            name: item.title,
            area: item.area || '',
            gov: item.gov || '',
            type: item.type || '',
            sourceUrl: item.sourceUrl || '',
            reviewedBy: reviewer,
            verifiedAt: new Date().toISOString().slice(0, 10),
            createdAt: serverTimestamp()
          })
        } else if (item.mode === 'transit') {
          publish('transitData', {
            type: 'bus',
            no: item.no || 'خط جديد',
            typeLabel: item.description || 'مواصلات عامة',
            route: item.route || item.summary || item.title,
            fare: item.fare || 'حسب التعريفة',
            sourceUrl: item.sourceUrl || '',
            reviewedBy: reviewer,
            verifiedAt: new Date().toISOString().slice(0, 10),
            createdAt: serverTimestamp()
          })
        } else if (item.mode === 'trains') {
          publish('transitData', {
            type: 'train',
            no: item.no || item.title,
            line: item.route || 'القاهرة ← المحافظات',
            dep: item.dep || 'راجع الجدول',
            arr: item.arr || 'راجع الجدول',
            price: item.fare || 'حسب الدرجة',
            stops: Array.isArray(item.stops) && item.stops.length ? item.stops : [item.summary || item.title],
            sourceUrl: item.sourceUrl || 'https://obs.enr.gov.eg',
            reviewedBy: reviewer,
            createdAt: serverTimestamp()
          })
        } else if (item.mode === 'family') {
          publish('familyTips', {
            title: item.title,
            description: item.summary || item.description || item.title,
            ageGroup: item.ageGroup || 'الكل',
            sourceUrl: item.sourceUrl || '',
            reviewedBy: reviewer,
            createdAt: serverTimestamp()
          })
          publish('familyGuides', {
            type: 'qa',
            age: item.ageGroup || 'الكل',
            q: item.title,
            a: item.summary || item.description || item.title,
            source: item.sourceName || 'دليل الأسرة',
            createdAt: serverTimestamp()
          })
        } else if (item.mode === 'tips') {
          publish('messages', {
            title: item.title,
            body: item.summary || item.description || item.title,
            kind: 'inbox',
            to: 'all',
            from: reviewer,
            ts: serverTimestamp()
          })
        } else {
          publish('services', {
            name: item.title,
            online: 'راجع الرابط الرسمي',
            docs: [],
            note: item.summary || item.description || '',
            steps: ['مراجعة التفاصيل من المصدر الرسمي'],
            fees: [{ label: 'الرسوم', price: item.fare || 'تحدد حسب المصلحة' }],
            link: item.sourceUrl || 'https://digital.gov.eg',
            source: item.sourceName || 'رادار رفيق',
            reviewedBy: reviewer,
            verifiedAt: new Date().toISOString().slice(0, 10)
          })
        }
        transaction.update(ref, {
          status: 'published',
          workflowStage: 'published',
          reviewedBy: reviewer,
          publishedAt: serverTimestamp()
        })
      })
      invalidateRefCache()
      await audit('radar_queue_publish', `${item.mode}: ${item.title} (by ${reviewer})`)
      setMsg('تم الاعتماد والنشر داخل التطبيق مباشرة مع توثيق هوية المراجع!')
      loadAll()
    } catch (e) {
      setMsg('تعذر النشر: ' + e.message)
    }
  }

  const removeQueueItem = async (id,knowledge) => {
    if(knowledge){
      const result=await adminApi('/api/community',{action:'points_knowledge_reject',reference:id})
      if(!result.ok)throw new Error(result.error)
    }else await deleteDoc(doc(db, 'radarQueue', id))
    setMsg('تم حذف العنصر من طابور المراجعة.')
    await loadAll()
  }

  const stageChange = e => {
    e.preventDefault()
    review(async()=>{
    if (!form.newInfo.trim()) return
    const svc = BUILTIN.find(x => x.id === form.serviceId)
    const rec = buildRadarChangeRecord({
      ...form,
      serviceName: svc?.name || form.serviceId,
      previousInfo: form.previousInfo || (svc?.fees?.[0]?.price ? `الرسوم الحالية: ${svc.fees[0].price}` : ''),
      reviewerEmail: auth.currentUser?.email || ''
    })
    await addDoc(collection(db, 'radarChanges'), rec)
    await audit('radar_stage', `${rec.serviceName}: ${rec.category}`)
    setForm(f => ({ ...f, previousInfo: '', newInfo: '', userExplanation: '' }))
    setMsg('تم حفظ التغيير في مرحلة (Detected → Needs Verification) ولن يُنشر للمستخدمين قبل الاعتماد.')
    await loadAll()
    })
  }

  const decide = async (item, status) => {
    try {
      const by = auth.currentUser?.email || ''
      const changeRef = doc(db, 'radarChanges', item.id)
      await runTransaction(db, async transaction => {
        const change = await transaction.get(changeRef)
        if (!change.exists()) throw new Error('التغيير مش موجود')
        const record = change.data()
        if (['approved', 'published', 'rejected', 'rolled_back'].includes(record.reviewStatus)) throw new Error('التغيير اتراجع بالفعل')
        const verifiedAt = new Date().toISOString().slice(0, 10)
        if (status === 'approved' && record.serviceId) {
          const serviceRef = doc(db, 'services', record.serviceId)
          const service = await transaction.get(serviceRef)
          const live = service.exists() ? service.data() : BUILTIN.find(entry => entry.id === record.serviceId)
          if (!live) throw new Error('الخدمة مش موجودة')
          transaction.set(doc(collection(db, 'serviceVersions')), {
            serviceId: record.serviceId, serviceName: live.name, radarChangeId: item.id,
            previousInfo: record.previousInfo || '', newInfo: record.newInfo || '',
            snapshot: live, archivedAt: serverTimestamp(), by
          })
          transaction.set(serviceRef, {
            ...live, verifiedAt, source: record.sourceAuthority || live.source || '',
            link: record.officialSourceUrl || live.link || '',
            lastChangeNote: record.userExplanation || record.newInfo || '',
            reviewedBy: by, radarChangeId: item.id
          })
        }
        transaction.update(changeRef, {
          reviewStatus: status, workflowStage: status, reviewerEmail: by, lastVerified: verifiedAt,
          approvalHistory: [...(record.approvalHistory || []), { status, by, at: new Date().toISOString() }]
        })
      })
      invalidateRefCache('services')
      await audit('radar_decide', `${item.id} → ${status}`)
      setMsg(`تم تحديث حالة السجل إلى (${RADAR_REVIEW_STATUSES[status]?.label || status}).`)
      loadAll()
    } catch (e) {
      setMsg('تعذر اعتماد التغيير: ' + e.message)
    }
  }

  const rollbackSnapshot = async snap => {
    if (!snap?.serviceId || !snap?.snapshot || !snap.radarChangeId) return
    try {
      const by = auth.currentUser?.email || ''
      const serviceRef = doc(db, 'services', snap.serviceId)
      await runTransaction(db, async transaction => {
        const service = await transaction.get(serviceRef)
        if (service.data()?.radarChangeId !== snap.radarChangeId) throw new Error('فيه نسخة أحدث أو النسخة دي اتراجعت بالفعل')
        transaction.set(serviceRef, {
          ...snap.snapshot, rolledBackAt: new Date().toISOString().slice(0, 10), rolledBackBy: by
        })
        transaction.update(doc(db, 'radarChanges', snap.radarChangeId), {
          reviewStatus: 'rolled_back', workflowStage: 'rolled_back'
        })
      })
      invalidateRefCache('services')
      await audit('radar_rollback', `${snap.serviceId} restored by ${by}`)
      setMsg(`تم استرجاع النسخة السابقة من «${snap.serviceName || snap.serviceId}».`)
      loadAll()
    } catch (e) {
      setMsg('فشل استعادة النسخة السابقة: ' + e.message)
    }
  }

  const visibleQueue = queue.filter(q => q.mode === section && !['published','rejected'].includes(q.status))

  const SECTION_LABELS = {
    gov: 'المصالح الحكومية والرسوم',
    transit: 'خطوط المواصلات والمترو والـ BRT',
    trains: 'القطارات ومواعيد السكة الحديد',
    family: 'الأسرة والطفل والبيت',
    schools: 'المدارس والتنسيق',
    tips: 'النصائح الذكية اليومية'
  }

  return (
    <div className="space-y-4">
      <PageHeader title="الرادار ومراجعة البيانات" actions={<Button disabled={readState==='loading'||reviewBusy} onClick={loadAll}>تحديث السجلات</Button>}/>
      {readState==='loading'&&<p role="status" className="text-sm">جاري تحميل سجلات المراجعة…</p>}
      {!!readErrors.length&&<p role="alert" className="text-sm text-rose-700 dark:text-rose-300">تعذر تحميل {readErrors.join('، ')}.</p>}
      <ConfirmModal open={!!confirmRemove} danger title="حذف نتيجة من طابور المراجعة" message="النتيجة هتتشال من طابور المراجعة."
        onCancel={()=>setConfirmRemove(null)} onConfirm={()=>{const {id,knowledgeCandidate}=confirmRemove;setConfirmRemove(null);review(()=>removeQueueItem(id,knowledgeCandidate))}}/>
      <p className="text-xs text-slate-500 dark:text-slate-400">عدادات القوائم من أحدث 80 نتيجة مراجعة وأحدث 20 نسخة سابقة فقط، مش إجمالي التاريخ.</p>
      {/* Workflow Pipeline Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand/30 bg-mint-wash/40 px-4 py-2.5 text-xs dark:bg-night">
        <span className="font-extrabold text-nile dark:text-mint">مسار حوكمة البيانات الصارم:</span>
        <div className="flex flex-wrap items-center gap-1.5 font-bold">
          <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-amber-900">1. Detected (مرصود)</span>
          <span>←</span>
          <span className="rounded-lg bg-orange-100 px-2.5 py-1 text-orange-900">2. Needs Verification (مراجعة)</span>
          <span>←</span>
          <span className="rounded-lg bg-teal-100 px-2.5 py-1 text-teal-900">3. Approved (معتمد)</span>
          <span>←</span>
          <span className="rounded-lg bg-brand px-2.5 py-1 text-white">4. Published (منشور + نسخة Rollback)</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[
          ['gov', '🏛️ مصالح حكومية'],
          ['transit', '🚇 مواصلات وخطوط جديدة'],
          ['trains', '🚆 القطارات والسكة الحديد'],
          ['family', '👶 الأسرة والطفل (حسب العمر)'],
          ['schools', '🎓 مدارس'],
          ['tips', '💡 نصائح ذكية للبيت والمشاوير']
        ].map(([k, l]) => (
          <button key={k} onClick={() => setSection(k)} className={'rounded-xl px-3.5 py-2 text-xs font-bold transition ' + (section === k ? 'bg-nile text-white dark:bg-brand' : 'bg-white text-slate-600 dark:bg-night-2 dark:text-slate-300')}>{l}</button>
        ))}
      </div>

      <div className={card + ' space-y-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-sm">⚡ المهام التلقائية واستخراج البيانات الذكي — {SECTION_LABELS[section]}</h2>
            <p className="text-xs text-slate-500">يستخرج بيانات مهيكلة (خطوط مواصلات، قطارات، إرشادات أسرة، مصالح، ونصائح) من المصادر الرسمية والإنترنت ويضعها في طابور المراجعة لتعتمدها بضغطة زر.</p>
          </div>
          <button onClick={scanOnline} disabled={rss.loading} className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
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
            <button type="submit" disabled={extractBusy} className="rounded-xl bg-nile px-4 py-2 text-xs font-bold text-white dark:bg-brand disabled:opacity-50">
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
          <h3 className="text-xs font-bold text-slate-500">قائمة الانتظار للمراجعة والاعتماد ({visibleQueue.length})</h3>
          {visibleQueue.map(item => (
            <div key={item.id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-night-line">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-extrabold text-brand dark:text-mint">{item.description || item.mode}</span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">{item.workflowStage || 'detected'}</span>
                  <p className="font-bold text-sm">{item.title}</p>
                </div>
                {item.sourcePostId&&<p dir="auto">مرجع مشاركة المجتمع: {item.sourcePostId}</p>}
                {item.summary && <p className="text-slate-600 dark:text-slate-300 leading-5">{item.summary}</p>}
                {(item.route || item.fare) && <p className="text-[11px] font-bold text-nile dark:text-mint">{item.route ? `المسار: ${item.route}` : ''} {item.fare ? `· السعر: ${item.fare}` : ''}</p>}
                <p className="text-[11px] text-slate-500">{item.ageGroup ? `الفئة: ${item.ageGroup} · ` : ''}{item.sourceName} · {item.isVerifiedSource ? '✓ مصدر رسمي موثق' : 'يحتاج تحقق المشرف'}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 shrink-0">
                <button disabled={reviewBusy||(item.mode==='family'&&!canPublishFamily)||(item.mode==='tips'&&!canPublishTips)} onClick={() => review(()=>approveQueueItem(item))} className="rounded-lg bg-brand px-3 py-1.5 font-bold text-white">اعتماد وإضافة للتطبيق</button>
                {section === 'gov' && <button onClick={() => setForm(f => ({ ...f, newInfo: item.title || f.newInfo, officialSourceUrl: item.sourceUrl || f.officialSourceUrl, sourceAuthority: item.sourceName || f.sourceAuthority }))} className="rounded-lg bg-slate-100 px-2.5 py-1.5 font-bold text-nile dark:bg-night dark:text-slate-200">مقارنة قبل/بعد</button>}
                <button disabled={reviewBusy} onClick={() => setConfirmRemove(item)} className="rounded-lg bg-rose-50 px-2.5 py-1.5 font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">تجاهل</button>
              </div>
            </div>
          ))}
          {!visibleQueue.length && <p className="text-xs text-slate-400">اضغط «بحث وجلب بيانات مهيكلة الآن» أو الصق رابطاً/نصاً لاستخراج أحدث البيانات في قسم ({SECTION_LABELS[section]}).</p>}
        </div>
      </div>

      {section === 'gov' && (
        <>
          <form onSubmit={stageChange} className={card + ' space-y-2'}>
            <h3 className="text-sm font-bold">تسجيل ومقارنة تحديث على مصلحة قائمة (Before / After Comparison)</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select className={inp} value={form.serviceId} onChange={e => setForm({ ...form, serviceId: e.target.value })}>
                {BUILTIN.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select className={inp} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {RADAR_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <textarea className={inp} rows={2} placeholder="المعلومة السابقة (Before)" value={form.previousInfo} onChange={e => setForm({ ...form, previousInfo: e.target.value })} />
              <textarea className={inp} rows={2} placeholder="المعلومة الجديدة المرصودة (After)" value={form.newInfo} onChange={e => setForm({ ...form, newInfo: e.target.value })} />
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
            <button type="submit" className="rounded-xl bg-brand px-5 py-2 text-xs font-bold text-white">إضافة لقائمة المراجعة</button>
          </form>

          <div className={card + ' space-y-2'}>
            <h3 className="text-sm font-bold">قائمة التغييرات المسجلة ومقارنة قبل/بعد ({staged.length})</h3>
            {staged.map(item => (
              <div key={item.id} className="space-y-2 rounded-xl border border-slate-200 dark:border-night-line p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">{item.serviceName} · {RADAR_CATEGORIES.find(c => c.id === item.category)?.label}</span>
                  <span className="rounded-full bg-mint-wash px-2.5 py-0.5 text-[11px] font-bold text-brand dark:bg-brand/20 dark:text-mint">
                    {RADAR_REVIEW_STATUSES[item.reviewStatus]?.label || item.reviewStatus}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-lg bg-rose-50/70 p-2 dark:bg-rose-950/20">
                    <span className="block text-[10px] font-bold text-rose-700 dark:text-rose-300">السابق (Before):</span>
                    <p className="text-slate-600 dark:text-slate-300">{item.previousInfo || '—'}</p>
                  </div>
                  <div className="rounded-lg bg-emerald/10 p-2 dark:bg-emerald/15">
                    <span className="block text-[10px] font-bold text-brand dark:text-mint">الجديد (After):</span>
                    <p className="font-bold text-nile dark:text-white">{item.newInfo}</p>
                  </div>
                </div>
                {item.reviewerEmail && (
                  <p className="text-[10px] text-slate-400">آخر مراجع: {item.reviewerEmail} · {item.lastVerified || ''}</p>
                )}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button disabled={reviewBusy} onClick={() => review(()=>decide(item, 'needs_verification'))} className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">طلب تحقق (Needs Verification)</button>
                  <button disabled={reviewBusy} onClick={() => review(()=>decide(item, 'approved'))} className="rounded-lg bg-brand px-2.5 py-1 font-bold text-white">اعتماد ونشر (Approve & Publish)</button>
                  <button disabled={reviewBusy} onClick={() => review(()=>decide(item, 'rejected'))} className="rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">رفض</button>
                </div>
              </div>
            ))}
          </div>

          {/* Historical Snapshots & 1-Click Rollback */}
          <div className={card + ' space-y-2'}>
            <h3 className="text-sm font-bold">⏪ النسخ التاريخية والتراجع الفوري (Historical Snapshots & Rollback — {snapshots.length})</h3>
            <p className="text-xs text-slate-500">يتم حفظ لقطة تلقائية قبل نشر أي تعديل على الخدمات الحكومية لتتمكن من استعادتها بضغطة زر.</p>
            {snapshots.map(s => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs dark:bg-night">
                <div>
                  <p className="font-bold text-nile dark:text-white">{s.serviceName || s.serviceId}</p>
                  <p className="text-[10px] text-slate-500">بواسطة: {s.by || 'admin'} · التعديل: {s.newInfo || 'نسخة مؤرشفة'}</p>
                </div>
                <button
                  type="button"
                  disabled={reviewBusy} onClick={() => review(()=>rollbackSnapshot(s))}
                  className="rounded-lg border border-brand px-3 py-1 font-bold text-brand hover:bg-brand hover:text-white transition"
                >
                  استعادة هذه النسخة (Rollback)
                </button>
              </div>
            ))}
            {!snapshots.length && <p className="text-xs text-slate-400">لا توجد نسخ مؤرشفة بعد — ستظهر تلقائياً فور اعتماد أي تعديل.</p>}
          </div>
        </>
      )}
    </div>
  )
}
