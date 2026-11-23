import ConfirmModal from './components/ui/ConfirmModal'
import {transitReviewBinding} from './utils/transitReviewBinding'
import AdminTransitRecords from './admin/AdminTransitRecords'
import AdminCatalogImport from './admin/AdminCatalogImport'
import {useAdminDraftProtection} from './admin/useAdminDraftProtection'
import { adminApi } from './admin/api'
import { Button, PageHeader } from './admin/ui'
import { useEffect, useState,useRef } from 'react'
import { collection, getDocsFromServer, limit, orderBy, query } from 'firebase/firestore'
import { db } from './firebase'
import { ROUTE_STATUSES } from './utils/transitModeration'

const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'

export default function AdminTransit() {
  const [routes, setRoutes] = useState([])
  const [reports, setReports] = useState([])
  const [fareEvidence, setFareEvidence] = useState({})
  const [loadState, setLoadState] = useState('loading')
  const [loadErrors, setLoadErrors] = useState([])
  const [reviewing, setReviewing] = useState('')
  const [reviewMsg, setReviewMsg] = useState('')
  const [proposal,setProposal]=useState(null),[reviewError,setReviewError]=useState('')
  const reviewLock=useRef(false)

  const load = async () => {
    setLoadState('loading')
    const sources = [
      [query(collection(db, 'transitRoutes'), orderBy('createdAt', 'desc'), limit(50)), setRoutes, 'اقتراحات الخطوط'],
      [query(collection(db, 'transitReports'), orderBy('ts', 'desc'), limit(40)), setReports, 'بلاغات الخطوط']
    ]
    const failures = await Promise.all(sources.map(async ([q, setter, label]) => {
      try { setter((await getDocsFromServer(q)).docs.map(item => ({ ...item.data(), id: item.id }))) }
      catch { setter([]);return label }
      return null
    }))
    setLoadErrors(failures.filter(Boolean))
    setLoadState('ready')
  }

  useEffect(() => { load() }, [])
  useAdminDraftProtection(!!proposal,!!reviewing)

  const reviewFare = async (route, clear) => {
    if(reviewLock.current)return;reviewLock.current=true
    setReviewing(route.id);setReviewError('')
    setReviewMsg('')
    try {
      const result = await adminApi('/api/transit', { action: 'fare_review', routeId: route.id, evidence: proposal?.evidence || '', clear: !!clear,expected:proposal?.expected })
      if (!result.ok) throw new Error(result.error)
      setReviewMsg(clear ? 'اتشالت مراجعة الأجرة.' : 'اتسجلت مراجعة الأجرة بتاريخها ومصدرها.')
      setProposal(null);await load()
    } catch (error) { setReviewError(error.message || 'تعذر حفظ مراجعة الأجرة.') }
    finally { setReviewing('');reviewLock.current=false }
  }

  const setStatus = async (route, status) => {
    if(reviewLock.current)return;reviewLock.current=true
    setReviewing(route.id);setReviewError('')
    setReviewMsg('')
    try {
      const result=await adminApi('/api/transit',{ action:'moderate', routeId:route.id, status,expected:proposal?.expected })
      if(!result.ok)throw new Error(result.error)
      setReviewMsg(result.rewardedPts?`تم تحديث حالة الخط وإضافة ${result.rewardedPts} نقطة.`:'تم تحديث حالة الخط.')
      setProposal(null);await load()
    } catch(error) { setReviewError(error.message||'تعذر تحديث حالة الخط.') }
    finally { setReviewing('');reviewLock.current=false }
  }

  const prepare=(route,kind,value)=>{setReviewError('');setProposal({route,kind,value,evidence:fareEvidence[route.id]||'',expected:transitReviewBinding(route)})}
  return (
    <div className="space-y-4">
      <PageHeader title="إدارة المواصلات" subtitle="راجع الخطوط المقترحة والبلاغات واستورد بيانات المواصلات."
        actions={<Button disabled={loadState==='loading'||!!reviewing} onClick={load}>تحديث البيانات</Button>} />
      {loadState==='loading'&&<p role="status" className="text-sm">جاري تحميل البيانات…</p>}
      {!!loadErrors.length&&<p role="status" className="text-sm text-rose-700 dark:text-rose-300">تعذر تحميل: {loadErrors.join('، ')}.</p>}
      {reviewMsg&&<p role="status" className="text-sm font-semibold">{reviewMsg}</p>}
      <ConfirmModal open={!!proposal} title={'مراجعة قرار الخط: '+(proposal?.route.name||proposal?.route.id||'')} message={proposal?`الهوية: ${proposal.route.id}. ${proposal.route.origin} إلى ${proposal.route.destination}. الأجرة المعروضة: ${proposal.route.fare||'غير مكتوبة'}. ${proposal.kind==='status'?'الحالة المطلوبة: '+(ROUTE_STATUSES[proposal.value]?.label||proposal.value)+(['verified','community_confirmed'].includes(proposal.value)?'. الاعتماد قد يضيف مكافأة المساهمة حسب إعدادات النقاط الحالية، ولا يوثق الأجرة.':'. القرار ده مش اعتماد أجرة ولا مكافأة جديدة.'):proposal.value?'إزالة مراجعة الأجرة فقط.':'مصدر مراجعة هذه الأجرة فقط: '+proposal.evidence}. أي تغيير في بيانات المسار المعروضة هيوقف القرار لحد التحديث.`:''} confirmDisabled={!!reviewing||!!reviewError} cancelDisabled={!!reviewing} error={reviewError} onCancel={()=>{if(!reviewing)setProposal(null)}} onConfirm={()=>proposal.kind==='status'?setStatus(proposal.route,proposal.value):reviewFare(proposal.route,proposal.value)}/>
      <AdminCatalogImport initialKind="transit" allowedKinds={['transit','intercity']}/>
      <AdminTransitRecords canEdit collectionName="transitData" label="سجلات المواصلات الداخلية"/>
      <AdminTransitRecords canEdit collectionName="intercityData" label="سجلات السفر وسوبر جيت"/>
      <div className={card + ' space-y-2'}>
        <h2 className="font-bold">اقتراحات الخطوط: أحدث 50 بحد أقصى ({routes.length} محمّل)</h2>
        {routes.map(r => (
          <div key={r.id} className="space-y-1.5 rounded-xl border border-slate-200 dark:border-night-line p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold">{r.name} ({r.origin} ← {r.destination})</span>
              <span className="font-bold">{ROUTE_STATUSES[r.status]?.label || r.status}{r.fare?` · أجرة مقترحة: ${r.fare}`:''}</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400">تأكيدات: {r.confirmCount || 0} · إبلاغات: {r.reportCount || 0}</p>
            <div className="flex flex-wrap gap-1.5">
              <button disabled={!!reviewing||loadState!=='ready'||loadErrors.includes('اقتراحات الخطوط')} onClick={() => prepare(r,'status','verified')} className="rounded-lg bg-brand px-2.5 py-1 font-bold text-white">توثيق المسار</button>
              <button disabled={!!reviewing||loadState!=='ready'||loadErrors.includes('اقتراحات الخطوط')} onClick={() => prepare(r,'status','community_confirmed')} className="rounded-lg bg-slate-100 dark:bg-night dark:text-line px-2.5 py-1 font-bold">مؤكد مجتمعياً</button>
              <button disabled={!!reviewing||loadState!=='ready'||loadErrors.includes('اقتراحات الخطوط')} onClick={() => prepare(r,'status','stale')} className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">قديم</button>
              <button disabled={!!reviewing||loadState!=='ready'||loadErrors.includes('اقتراحات الخطوط')} onClick={() => prepare(r,'status','rejected')} className="rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">رفض</button>
            </div>
            {r.fare && <div className="space-y-1.5 rounded-xl bg-slate-50 p-2 dark:bg-night">
              <p className="font-semibold">الأجرة المقترحة: {r.fare} · {r.fareReview?.verifiedAt && r.fareReview.fare === String(r.fare).trim() ? `اتراجعت ${String(r.fareReview.verifiedAt).slice(0,10)} (${r.fareReview.evidence})` : 'غير مراجعة (مش بتظهر للمستخدمين)'}</p>
              <input aria-label="مصدر مراجعة الأجرة" className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-night-line dark:bg-night-2" placeholder="مصدر مراجعة الأجرة وتاريخه" value={fareEvidence[r.id] || ''} onChange={e => setFareEvidence({ ...fareEvidence, [r.id]: e.target.value })} />
              <div className="flex flex-wrap gap-1.5">
                <button disabled={!!reviewing||loadState!=='ready'||loadErrors.includes('اقتراحات الخطوط')} onClick={() => prepare(r,'fare',false)} className="rounded-lg bg-brand px-2.5 py-1 font-bold text-white">تسجيل مراجعة الأجرة</button>
                {r.fareReview && <button disabled={!!reviewing||loadState!=='ready'||loadErrors.includes('اقتراحات الخطوط')} onClick={() => prepare(r,'fare',true)} className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-night-2">شيل مراجعة الأجرة</button>}
              </div>
            </div>}
          </div>
        ))}
      </div>

      <div className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold">البلاغات: أحدث 40 بحد أقصى ({reports.length} محمّل)</h3>
        {reports.map(p => (
          <div key={p.id} className="rounded-xl border border-slate-200 dark:border-night-line p-2.5 text-xs">
            <p className="font-bold">{p.routeName} · {p.reason}</p>
            {p.proposed && <p className="font-semibold">المقترح: {p.proposed}</p>}
            {p.note && <p className="text-slate-600">{p.note}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}
