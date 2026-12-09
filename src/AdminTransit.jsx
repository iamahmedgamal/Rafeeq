import {catalogSearchKey} from './utils/catalogBrowse'
import ConfirmModal from './components/ui/ConfirmModal'
import {transitReviewBinding} from './utils/transitReviewBinding'
import AdminTransitRecords from './admin/AdminTransitRecords'
import {useAdminDraftProtection} from './admin/useAdminDraftProtection'
import { adminApi } from './admin/api'
import { readDocumentNow } from './utils/confirmedWrite'
import { Button, PageHeader } from './admin/ui'
import LastRead, { useReadState } from './admin/LastReadLine'
import { useEffect, useState,useRef } from 'react'
import { collection, doc, getDocsFromServer, limit, orderBy, query, serverTimestamp, startAfter, updateDoc } from 'firebase/firestore'
import { db } from './firebase'
import { ROUTE_STATUSES, REPORT_REASONS, REPORT_STATUSES, canApplyReport, fareEvidenceValid, proposalValue, promoteBlockedReason } from './utils/transitModeration'
import { failureText } from './utils/failureText'

// A count in a heading is a claim about a read. Before the read lands, or after it fails, the heading says so
// instead of printing a zero nobody fetched. A failed refresh keeps the rows it already had, so those still count.
export const loadedCount=(page,rows)=>page.state==='ready'||(page.state==='error'&&rows>0)?`${rows} محمّل`:page.state==='error'?'ما اتقرتش':'بتتقرا'
const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'

export default function AdminTransit({go,publishedBuild}) {
  const [routes, setRoutes] = useState([])
  const [reports, setReports] = useState([])
  const [stops, setStops] = useState([])
  const [fareEvidence, setFareEvidence] = useState({})
  const [loadState, setLoadState, lastRead] = useReadState('loading')
  const [reviewing, setReviewing] = useState('')
  const [reviewMsg, setReviewMsg] = useState('')
  const [proposal,setProposal]=useState(null),[reviewError,setReviewError]=useState('')
  const [promoteDecision,setPromoteDecision]=useState(null)
  const reviewLock=useRef(false),readLocks=useRef({}),readEpoch=useRef({}),mounted=useRef(true)
  const [pages,setPages]=useState({routes:{state:'idle'},reports:{state:'idle'},stops:{state:'idle'}}),[routeSearch,setRouteSearch]=useState(''),[reportSearch,setReportSearch]=useState('')
  const [reportEvidence,setReportEvidence]=useState({}),[reportDecision,setReportDecision]=useState(null),[reportError,setReportError]=useState('')

  const loadPage=async(key,append=false)=>{
    if(readLocks.current[key])return
    readLocks.current[key]=true
    const ticket=(readEpoch.current[key]||0)+1;readEpoch.current[key]=ticket
    const name=key==='routes'?'transitRoutes':key==='stops'?'transitStops':'transitReports',size=key==='routes'?50:40,setRows=key==='routes'?setRoutes:key==='stops'?setStops:setReports
    setPages(old=>({...old,[key]:{...old[key],state:'loading'}}))
    try{
      const snapshot=await getDocsFromServer(query(collection(db,name),orderBy('__name__'),...(append&&pages[key].cursor?[startAfter(pages[key].cursor)]:[]),limit(size+1))),page=snapshot.docs.slice(0,size)
      if(!mounted.current||readEpoch.current[key]!==ticket)return
      setRows(old=>append?[...old,...page.map(item=>({...item.data(),id:item.id})).filter(item=>!old.some(row=>row.id===item.id))]:page.map(item=>({...item.data(),id:item.id})))
      setPages(old=>({...old,[key]:{state:'ready',cursor:page.at(-1)||null,more:snapshot.docs.length>size}}))
    }catch{if(mounted.current&&readEpoch.current[key]===ticket)setPages(old=>({...old,[key]:{...old[key],state:'error'}}))}
    finally{readLocks.current[key]=false}
  }
  const load=async()=>{setLoadState('loading');await Promise.all([loadPage('routes'),loadPage('reports'),loadPage('stops')]);if(mounted.current)setLoadState('ready')}
  useEffect(()=>{mounted.current=true;load();return()=>{mounted.current=false;readEpoch.current.routes++;readEpoch.current.reports++}},[]) // eslint-disable-line react-hooks/exhaustive-deps
  useAdminDraftProtection(!!proposal||!!reportDecision,!!reviewing)

  const reviewFare = async (route, clear) => {
    if(reviewLock.current)return;reviewLock.current=true
    setReviewing(route.id);setReviewError('')
    setReviewMsg('')
    try {
      const result = await adminApi('/api/transit', { action: 'fare_review', routeId: route.id, evidence: proposal?.evidence || '', clear: !!clear,expected:proposal?.expected })
      if (!result.ok) throw new Error(result.error)
      setReviewMsg(clear ? 'اتشالت مراجعة الأجرة.' : 'اتسجلت مراجعة الأجرة بتاريخها ومصدرها.')
      setProposal(null);await load()
    } catch (error) { setReviewError(failureText(error, 'ar', 'تعذر حفظ مراجعة الأجرة.')) }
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
    } catch(error) { setReviewError(failureText(error, 'ar', 'تعذر تحديث حالة الخط.')) }
    finally { setReviewing('');reviewLock.current=false }
  }

  // Publishing is the only path from a reviewed suggestion to what riders see. The server refuses
  // an unverified route, an existing line with the same number and endpoints, and a route that
  // changed since this list was loaded; points already awarded are never touched here.
  const promoteRoute = async (route) => {
    if(reviewLock.current)return;reviewLock.current=true
    setReviewing(route.id);setReviewError('');setReviewMsg('')
    try {
      const result=await adminApi('/api/transit',{ action:'promote', routeId:route.id, expected:promoteDecision?.expected })
      if(!result.ok)throw new Error(result.error)
      setReviewMsg(`اتنشر الخط في البيانات المعروضة كسجل ${result.rowId}. سجل الاقتراح والنقاط الممنوحة مش بيتغيّروا.`)
      setPromoteDecision(null);await load()
    } catch(error) { setReviewError(failureText(error, 'ar', 'تعذر نشر الخط في البيانات المعروضة.')) }
    finally { setReviewing('');reviewLock.current=false }
  }


  // A stop suggestion is closed, not applied: the rider's words stay as written, and the fix itself is a
  // manual edit to the stop record, so nothing here can change what the screens read.
  const decideStop = async (row, status) => {
    if (reviewLock.current) return
    reviewLock.current = true
    setReviewing(row.id); setReviewError(''); setReviewMsg('')
    try {
      await updateDoc(doc(db, 'transitStops', row.id), { status, reviewedAt: serverTimestamp() })
      // updateDoc resolves once the write is queued on this device, so the decision is only real when the
      // server's own copy of the stop carries the status we wrote. A read that fails is a failure.
      const savedStop = await readDocumentNow(doc(db, 'transitStops', row.id))
      if (savedStop?.status !== status) throw new Error('قرار اقتراح الموقف ما اتأكدش على السيرفر. جرّب تاني.')
      setReviewMsg(status === 'reviewed' ? 'اتقفل اقتراح الموقف بعد المراجعة. نص الراكب زي ما هو.' : 'اترفض اقتراح الموقف من غير أي تغيير في البيانات المعروضة.')
      await load()
    } catch (error) { setReviewError(failureText(error, 'ar', 'تعذر حفظ قرار اقتراح الموقف.')) }
    finally { setReviewing(''); reviewLock.current = false }
  }

  const decideReport = async (decision) => {
    if(reviewLock.current)return;reviewLock.current=true
    setReviewing(decision.report.id);setReportError('');setReviewMsg('')
    try{
      const route=routes.find(row=>row.id===decision.report.routeId)
      const result=await adminApi('/api/transit',{
        action:decision.kind==='apply'?'apply_report':'dismiss_report',
        routeId:decision.report.routeId,
        reportId:decision.report.id,
        evidence:decision.kind==='apply'?(reportEvidence[decision.report.id]||''):'',
        note:decision.note||'',
        expected:route?transitReviewBinding(route):null
      })
      if(!result.ok)throw new Error(result.error)
      setReviewMsg(decision.kind==='apply'?'اتطبق التصحيح بعد المراجعة، والبلاغ اتقفل.':'اترفض البلاغ من غير تغيير بيانات الخط.')
      setReportDecision(null);await load()
    }catch(error){setReportError(failureText(error, 'ar', 'تعذر حفظ قرار البلاغ.'))}
    finally{setReviewing('');reviewLock.current=false}
  }

  const shownRoutes=routes.filter(row=>[row.id,row.name,row.origin,row.destination,row.status].some(v=>catalogSearchKey(v).includes(catalogSearchKey(routeSearch))))
  const shownReports=reports.filter(row=>[row.id,row.routeId,row.routeName,row.reason,row.proposed,row.note].some(v=>catalogSearchKey(v).includes(catalogSearchKey(reportSearch))))
  const prepare=(route,kind,value)=>{setReviewError('');setProposal({route,kind,value,evidence:fareEvidence[route.id]||'',expected:transitReviewBinding(route)})}
  return (
    <div className="space-y-4">
      <PageHeader title="إدارة المواصلات" subtitle="راجع الخطوط المقترحة والبلاغات واستورد بيانات المواصلات."
        actions={<Button disabled={loadState==='loading'||!!reviewing} onClick={load}>تحديث البيانات</Button>} />
      <LastRead at={lastRead} state={loadState} />
      {loadState==='loading'&&<p role="status" className="text-sm">لسه ما اتقرأش: بيانات المواصلات.</p>}
      {reviewMsg&&<p role="status" className="text-sm font-semibold">{reviewMsg}</p>}
      <ConfirmModal open={!!proposal} title={'مراجعة قرار الخط: '+(proposal?.route.name||proposal?.route.id||'')} message={proposal?`الهوية: ${proposal.route.id}. ${proposal.route.origin} إلى ${proposal.route.destination}. الأجرة المعروضة: ${proposal.route.fare||'غير مكتوبة'}. ${proposal.kind==='status'?'الحالة المطلوبة: '+(ROUTE_STATUSES[proposal.value]?.label||proposal.value)+(['verified','community_confirmed'].includes(proposal.value)?'. الاعتماد قد يضيف مكافأة المساهمة حسب إعدادات النقاط الحالية، ولا يوثق الأجرة.':'. القرار ده مش اعتماد أجرة ولا مكافأة جديدة.'):proposal.value?'إزالة مراجعة الأجرة فقط.':'مصدر مراجعة هذه الأجرة فقط: '+proposal.evidence}. أي تغيير في بيانات المسار المعروضة هيوقف القرار لحد التحديث.`:''} confirmDisabled={!!reviewing||!!reviewError} cancelDisabled={!!reviewing} error={reviewError} onCancel={()=>{if(!reviewing)setProposal(null)}} onConfirm={()=>proposal.kind==='status'?setStatus(proposal.route,proposal.value):reviewFare(proposal.route,proposal.value)}/>
      <ConfirmModal open={!!promoteDecision} title={'نشر الخط في البيانات المعروضة: '+(promoteDecision?.route.name||'')} message={promoteDecision?`الهوية: ${promoteDecision.route.id}. ${promoteDecision.route.origin} إلى ${promoteDecision.route.destination}. هيتعمل سجل جديد في البيانات اللي التطبيق بيقراها، وفيه مين نشر الخط وإمتى ومن أنهي اقتراح. ${promoteDecision.route.fare?'الأجرة هتتنشر بس لو عليها مراجعة أجرة منفصلة.':'مفيش أجرة على الخط، فمش هيتنشر رقم أجرة.'} لو فيه خط بنفس الرقم ونفس الطرفين في البيانات المعروضة، النشر هيتوقف ومش هيتعمل نسخة تانية. النقاط الممنوحة مش هتتلغي، وسجل الاقتراح مش هيتغيّر.`:''} confirmText="تأكيد النشر" confirmDisabled={!!reviewing||!!reviewError} cancelDisabled={!!reviewing} error={reviewError} onCancel={()=>{if(!reviewing){setPromoteDecision(null);setReviewError('')}}} onConfirm={()=>promoteRoute(promoteDecision.route)}/>
      <div className={card + ' space-y-2'}>
        <h2 className="font-bold">استيراد بيانات المواصلات</h2>
        <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">الاستيراد من مسار مراجعة الدليل: اختار النوع «المواصلات الداخلية» أو «السفر وسوبر جيت»، راجع الحقول والمصدر والفرق، وبعدها اعتمد الصفوف المختارة. الصفحة دي مبتكتبش في الدليل مباشرة.</p>
        <Button onClick={()=>go('data')}>فتح استيراد ومراجعة الدليل</Button>
      </div>
      <AdminTransitRecords canEdit bundled collectionName="transitData" label="سجلات المواصلات الداخلية"/>
      <AdminTransitRecords canEdit bundled collectionName="intercityData" label="سجلات السفر وسوبر جيت" publishedBuild={publishedBuild}/>
      <div className={card + ' space-y-2'}>
        <h2 className="font-bold" title="ترتيب ثابت بالهوية، مش بالأحدث. 50 سجل في الدفعة، البحث في المحمّل فقط. يشمل السجلات القديمة من غير تاريخ.">اقتراحات الخطوط ({loadedCount(pages.routes,routes.length)})</h2>
        <label className="grid gap-1 text-xs">بحث الاقتراحات المحمّلة<input aria-label="بحث الاقتراحات المحمّلة" className="rounded-xl border p-2 dark:bg-night" value={routeSearch} onChange={e=>setRouteSearch(e.target.value)}/></label>
        {pages.routes.state==='loading'&&<p role="status">لسه ما اتقرأتش: اقتراحات الخطوط.</p>}
        {pages.routes.state==='error'&&<p role="alert">قراءة اقتراحات الخطوط فشلت. القرارات مقفولة لحد تحديث ناجح.</p>}
        <Button disabled={!!reviewing||pages.routes.state==='loading'} onClick={()=>loadPage('routes')}>تحديث الاقتراحات</Button>
        {pages.routes.state==='ready'&&!shownRoutes.length&&<p>مفيش اقتراحات مطابقة في السجلات المحمّلة.</p>}
        {shownRoutes.map(r => (
          <div key={r.id} className="space-y-1.5 rounded-xl border border-slate-200 dark:border-night-line p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold">{r.name} ({r.origin} ← {r.destination})</span>
              <span className="font-bold">{ROUTE_STATUSES[r.status]?.label || r.status}{r.fare?` · أجرة مقترحة: ${r.fare}`:''}</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400">تأكيدات: {r.confirmCount || 0} · إبلاغات: {r.reportCount || 0}</p>
            <div className="flex flex-wrap gap-1.5">
              <button disabled={!!reviewing||pages.routes.state!=='ready'} onClick={() => prepare(r,'status','verified')} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-2.5 py-1 font-bold text-white">توثيق المسار</button>
              <button disabled={!!reviewing||pages.routes.state!=='ready'} onClick={() => prepare(r,'status','community_confirmed')} className="min-h-11 sm:min-h-9 rounded-lg bg-slate-100 dark:bg-night dark:text-line px-2.5 py-1 font-bold">مؤكد مجتمعياً</button>
              <button disabled={!!reviewing||pages.routes.state!=='ready'} onClick={() => prepare(r,'status','stale')} className="min-h-11 sm:min-h-9 rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">قديم</button>
              <button disabled={!!reviewing||pages.routes.state!=='ready'} onClick={() => prepare(r,'status','rejected')} className="min-h-11 sm:min-h-9 rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">رفض</button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button disabled={!!reviewing||pages.routes.state!=='ready'||!!promoteBlockedReason(r.status)} onClick={() => {setReviewError('');setPromoteDecision({route:r,expected:transitReviewBinding(r)})}} className="min-h-11 sm:min-h-9 rounded-lg bg-emerald-700 px-2.5 py-1 font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">نشر في البيانات المعروضة</button>
              {promoteBlockedReason(r.status)&&<span className="text-slate-500 dark:text-slate-400">{promoteBlockedReason(r.status)}</span>}
            </div>
            {r.fare && <div className="space-y-1.5 rounded-xl bg-slate-50 p-2 dark:bg-night">
              <p className="font-semibold">الأجرة المقترحة: {r.fare} · {r.fareReview?.verifiedAt && r.fareReview.fare === String(r.fare).trim() ? `اتراجعت ${String(r.fareReview.verifiedAt).slice(0,10)} (${r.fareReview.evidence})` : 'غير مراجعة (مش بتظهر للمستخدمين)'}</p>
              <input aria-label="مصدر مراجعة الأجرة" className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-night-line dark:bg-night-2" placeholder="مصدر مراجعة الأجرة وتاريخه" value={fareEvidence[r.id] || ''} onChange={e => setFareEvidence({ ...fareEvidence, [r.id]: e.target.value })} />
              <div className="flex flex-wrap gap-1.5">
                <button disabled={!!reviewing||pages.routes.state!=='ready'} onClick={() => prepare(r,'fare',false)} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-2.5 py-1 font-bold text-white">تسجيل مراجعة الأجرة</button>
                {r.fareReview && <button disabled={!!reviewing||pages.routes.state!=='ready'} onClick={() => prepare(r,'fare',true)} className="min-h-11 sm:min-h-9 rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-night-2">شيل مراجعة الأجرة</button>}
              </div>
            </div>}
          </div>
        ))}
        {pages.routes.more&&<Button disabled={!!reviewing||pages.routes.state!=='ready'} onClick={()=>loadPage('routes',true)}>تحميل 50 اقتراح آخر</Button>}
      </div>

      <ConfirmModal open={!!reportDecision} title={reportDecision?.kind==='apply'?'تطبيق تصحيح من بلاغ: '+(reportDecision?.report.routeName||''):'رفض بلاغ: '+(reportDecision?.report.routeName||'')} message={reportDecision?`البلاغ: ${reportDecision.report.id}. ${REPORT_REASONS.find(x=>x.id===reportDecision.report.reason)?.label||reportDecision.report.reason}. ${reportDecision.kind==='apply'?'هيظهر للمستخدمين بعد الحفظ: '+(reportDecision.field==='fare'?`أجرة «${reportDecision.value}» مع مراجعة مصدرها «${reportEvidence[reportDecision.report.id]||''}»`:`محطات «${(reportDecision.value||[]).join(' · ')}»`)+'. أي تغيير في بيانات الخط من حد تاني هيوقف القرار.':'الخط مش هيتغير، والبلاغ هيتقفل كمرفوض.'}`:''} confirmDisabled={!!reviewing||!!reportError} cancelDisabled={!!reviewing} error={reportError} onCancel={()=>{if(!reviewing)setReportDecision(null)}} onConfirm={()=>decideReport(reportDecision)}/>
      <div className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold" title="مواقف ومحطات قال الراكب إنها ناقصة، مع مكانها. القرار هنا بيقفل الاقتراح بس، ومش بيغيّر البيانات المعروضة.">اقتراحات المحطات والمواقف ({loadedCount(pages.stops,stops.length)})</h3>
        {pages.stops.state==='loading'&&<p role="status">لسه ما اتقرأتش: اقتراحات المحطات.</p>}
        {pages.stops.state==='error'&&<p role="alert">قراءة اقتراحات المحطات فشلت. القرارات مقفولة لحد تحديث ناجح.</p>}
        <Button disabled={!!reviewing||pages.stops.state==='loading'} onClick={()=>loadPage('stops')}>تحديث اقتراحات المحطات</Button>
        {pages.stops.state==='ready'&&!stops.length&&<p>مفيش اقتراحات محطات في السجلات المحمّلة.</p>}
        {stops.map(row => (
          <div key={row.id} className="space-y-1.5 rounded-xl border border-slate-200 p-3 text-xs dark:border-night-line">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold">{row.name}{row.line?` · ${row.line}`:''}</span>
              <span className="font-bold">{row.status==='reviewed'?'اتراجع':row.status==='rejected'?'مرفوض':'مستني مراجعة'}</span>
            </div>
            <p className="font-semibold">المكان: {row.place}</p>
            {row.note&&<p className="text-slate-600 dark:text-slate-300">{row.note}</p>}
            <p className="text-slate-500 dark:text-slate-400">{row.mode||''}{row.createdAt?.seconds?` · ${new Date(row.createdAt.seconds*1000).toISOString().slice(0,10)}`:''}</p>
            {(row.status||'unconfirmed')==='unconfirmed'&&<div className="flex flex-wrap gap-1.5">
              <button disabled={!!reviewing||pages.stops.state!=='ready'} onClick={()=>decideStop(row,'reviewed')} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-2.5 py-1 font-bold text-white">اتراجع واتقفل</button>
              <button disabled={!!reviewing||pages.stops.state!=='ready'} onClick={()=>decideStop(row,'rejected')} className="min-h-11 sm:min-h-9 rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">مرفوض</button>
            </div>}
          </div>
        ))}
        {pages.stops.more&&<Button disabled={!!reviewing||pages.stops.state!=='ready'} onClick={()=>loadPage('stops',true)}>تحميل اقتراحات أكتر</Button>}
      </div>

      <div className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold" title="ترتيب ثابت بالهوية. 40 سجل في الدفعة، البحث في المحمّل فقط، مش عدد البلاغات الكلي.">بلاغات الخطوط ({loadedCount(pages.reports,reports.length)})</h3>
        <label className="grid gap-1 text-xs">بحث البلاغات المحمّلة<input aria-label="بحث البلاغات المحمّلة" className="rounded-xl border p-2 dark:bg-night" value={reportSearch} onChange={e=>setReportSearch(e.target.value)}/></label>
        {pages.reports.state==='loading'&&<p role="status">لسه ما اتقرأتش: بلاغات الخطوط.</p>}
        {pages.reports.state==='error'&&<p role="alert">قراءة بلاغات الخطوط فشلت. القائمة المحفوظة ممكن تكون قديمة.</p>}
        <Button disabled={!!reviewing||pages.reports.state==='loading'} onClick={()=>loadPage('reports')}>تحديث البلاغات</Button>
        {pages.reports.state==='ready'&&!shownReports.length&&<p>مفيش بلاغات مطابقة في السجلات المحمّلة.</p>}
        {shownReports.map(p => {
          const route=routes.find(row=>row.id===p.routeId)
          const check=canApplyReport(p,route)
          const st=REPORT_STATUSES[p.status||'open']||REPORT_STATUSES.open
          const reasonLabel=REPORT_REASONS.find(x=>x.id===p.reason)?.label||p.reason
          const proposed=proposalValue(p.reason,p.proposed)
          return (
          <div key={p.id} className="space-y-1.5 rounded-xl border border-slate-200 dark:border-night-line p-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold">{p.routeName} · {reasonLabel}</span>
              <span className="font-bold">{st.label}</span>
            </div>
            {p.proposed && <p className="font-semibold">المقترح: {p.proposed}</p>}
            {p.note && <p className="text-slate-600">{p.note}</p>}
            <p className="text-slate-500 dark:text-slate-400">الخط: {p.routeId}{route?` · المعروض الآن: ${route.fare||'بدون أجرة'}${route.status?` · ${ROUTE_STATUSES[route.status]?.label||route.status}`:''}`:' · مش محمّل في القائمة'}</p>
            {p.resolution?.by && <p className="text-slate-500 dark:text-slate-400">قرار: {p.resolution.by} · {String(p.resolution.at||'').slice(0,10)}</p>}
            {(p.status||'open')==='open' && <>
              {check.ok && check.field==='fare' && <input aria-label="مصدر مراجعة الأجرة المقترحة" className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-night-line dark:bg-night-2" placeholder="مصدر مراجعة الأجرة وتاريخه (10 أحرف على الأقل)" value={reportEvidence[p.id] || ''} onChange={e => setReportEvidence({ ...reportEvidence, [p.id]: e.target.value })} />}
              {!check.ok && <p className="text-slate-500 dark:text-slate-400">مينفعش يتطبق: {check.reason}</p>}
              {check.ok && <p className="text-slate-600">هيتغيّر: {check.field==='fare'?`الأجرة من «${route?.fare||'بدون'}» إلى «${check.value}»`:`المحطات من «${(route?.stops||[]).join(' · ')||'بدون'}» إلى «${check.value.join(' · ')}»`}</p>}
              <div className="flex flex-wrap gap-1.5">
                <button disabled={!!reviewing||!check.ok||pages.reports.state!=='ready'||(check.field==='fare'&&!fareEvidenceValid(reportEvidence[p.id]))} onClick={() => { setReportError(''); setReportDecision({ report: p, kind: 'apply', field: check.field, value: proposed }) }} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-2.5 py-1 font-bold text-white">تطبيق التصحيح بعد المراجعة</button>
                <button disabled={!!reviewing||pages.reports.state!=='ready'} onClick={() => { setReportError(''); setReportDecision({ report: p, kind: 'dismiss', note: '' }) }} className="min-h-11 sm:min-h-9 rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">رفض البلاغ</button>
              </div>
            </>}
          </div>
          )
        })}
        {pages.reports.more&&<Button disabled={!!reviewing||pages.reports.state!=='ready'} onClick={()=>loadPage('reports',true)}>تحميل 40 بلاغ آخر</Button>}
      </div>
    </div>
  )
}

