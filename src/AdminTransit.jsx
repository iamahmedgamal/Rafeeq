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
import { adminDir, adminText } from './admin/adminI18n'

// A count in a heading is a claim about a read. Before the read lands, or after it fails, the heading says so
// instead of printing a zero nobody fetched. A failed refresh keeps the rows it already had, so those still count.
export const loadedCount=(page,rows,lang='ar')=>page.state==='ready'||(page.state==='error'&&rows>0)?adminText(lang,'{n} محمّل',{n:rows}):page.state==='error'?adminText(lang,'ما اتقرتش'):adminText(lang,'بتتقرا')
const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'

export default function AdminTransit({go,publishedBuild,lang='ar'}) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [routes, setRoutes] = useState([])
  const [reports, setReports] = useState([])
  const [stops, setStops] = useState([])
  const [fareEvidence, setFareEvidence] = useState({})
  const [loadState, setLoadState, lastRead] = useReadState('loading')
  const [reviewing, setReviewing] = useState('')
  const [reviewMsg, setReviewMsg] = useState('')
  const [proposal,setProposal]=useState(null),[reviewError,setReviewError]=useState('')
  const [promoteDecision,setPromoteDecision]=useState(null)
  const reviewLock=useRef(false),readLocks=useRef({}),readEpoch=useRef({routes:0,reports:0,stops:0}),mounted=useRef(true)
  const [pages,setPages]=useState({routes:{state:'idle'},reports:{state:'idle'},stops:{state:'idle'}}),[routeSearch,setRouteSearch]=useState(''),[reportSearch,setReportSearch]=useState('')
  const [reportEvidence,setReportEvidence]=useState({}),[reportDecision,setReportDecision]=useState(null),[reportError,setReportError]=useState(''),[stopSearch,setStopSearch]=useState(''),[stopDecision,setStopDecision]=useState(null)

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
      setPages(old=>({...old,[key]:{state:'ready',cursor:page.at(-1)||null,more:snapshot.docs.length>size}}));return true
    }catch{if(mounted.current&&readEpoch.current[key]===ticket)setPages(old=>({...old,[key]:{...old[key],state:'error'}}));return false}
    finally{readLocks.current[key]=false}
  }
  const load=async()=>{setLoadState('loading');const done=await Promise.all([loadPage('routes'),loadPage('reports'),loadPage('stops')]);if(mounted.current)setLoadState(done.filter(v=>v!==undefined).every(Boolean)?'ready':'error')}
  useEffect(()=>{mounted.current=true;load();return()=>{mounted.current=false;readEpoch.current.routes++;readEpoch.current.reports++;readEpoch.current.stops++}},[]) // eslint-disable-line react-hooks/exhaustive-deps
  useAdminDraftProtection(!!proposal||!!reportDecision||!!stopDecision,!!reviewing)

  const reviewFare = async (route, clear) => {
    if(reviewLock.current)return;reviewLock.current=true
    setReviewing(route.id);setReviewError('')
    setReviewMsg('')
    try {
      const result = await adminApi('/api/transit', { action: 'fare_review', routeId: route.id, evidence: proposal?.evidence || '', clear: !!clear,expected:proposal?.expected })
      if (!result.ok) throw new Error(result.error)
      setReviewMsg(clear ? at('اتشالت مراجعة الأجرة.') : at('اتسجلت مراجعة الأجرة بتاريخها ومصدرها.'))
      setProposal(null);await load()
    } catch (error) { setReviewError(failureText(error, lang, at('تعذر حفظ مراجعة الأجرة.'))) }
    finally { setReviewing('');reviewLock.current=false }
  }

  const setStatus = async (route, status) => {
    if(reviewLock.current)return;reviewLock.current=true
    setReviewing(route.id);setReviewError('')
    setReviewMsg('')
    try {
      const result=await adminApi('/api/transit',{ action:'moderate', routeId:route.id, status,expected:proposal?.expected })
      if(!result.ok)throw new Error(result.error)
      setReviewMsg(result.rewardedPts?at('تم تحديث حالة الخط وإضافة {n} نقطة.',{n:result.rewardedPts}):at('تم تحديث حالة الخط.'))
      setProposal(null);await load()
    } catch(error) { setReviewError(failureText(error, lang, at('تعذر تحديث حالة الخط.'))) }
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
      setReviewMsg(at('اتنشر الخط في البيانات المعروضة كسجل {id}. سجل الاقتراح والنقاط الممنوحة مش بيتغيّروا.',{id:result.rowId}))
      setPromoteDecision(null);await load()
    } catch(error) { setReviewError(failureText(error, lang, at('تعذر نشر الخط في البيانات المعروضة.'))) }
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
      if (savedStop?.status !== status) throw new Error(at('قرار اقتراح الموقف ما اتأكدش على السيرفر. جرّب تاني.'))
      setReviewMsg(status === 'reviewed' ? at('اتقفل اقتراح الموقف بعد المراجعة. نص الراكب زي ما هو.') : at('اترفض اقتراح الموقف من غير أي تغيير في البيانات المعروضة.')); setStopDecision(null)
      await load()
    } catch (error) { setReviewError(failureText(error, lang, at('تعذر حفظ قرار اقتراح الموقف.'))) }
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
      setReviewMsg(decision.kind==='apply'?at('اتطبق التصحيح بعد المراجعة، والبلاغ اتقفل.'):at('اترفض البلاغ من غير تغيير بيانات الخط.'))
      setReportDecision(null);await load()
    }catch(error){setReportError(failureText(error, lang, at('تعذر حفظ قرار البلاغ.')))}
    finally{setReviewing('');reviewLock.current=false}
  }

  const shownRoutes=routes.filter(row=>[row.id,row.name,row.origin,row.destination,row.status].some(v=>catalogSearchKey(v).includes(catalogSearchKey(routeSearch))))
  const shownStops=stops.filter(row=>[row.id,row.name,row.line,row.place,row.note,row.mode,row.status].some(v=>catalogSearchKey(v).includes(catalogSearchKey(stopSearch))))
  const pendingStops=stops.filter(row=>(row.status||'unconfirmed')==='unconfirmed').length
  const shownReports=reports.filter(row=>[row.id,row.routeId,row.routeName,row.reason,row.proposed,row.note].some(v=>catalogSearchKey(v).includes(catalogSearchKey(reportSearch))))
  const prepare=(route,kind,value)=>{setReviewError('');setProposal({route,kind,value,evidence:fareEvidence[route.id]||'',expected:transitReviewBinding(route)})}
  return (
    <div className="space-y-4" dir={adminDir(lang)}>
      <PageHeader title={at('إدارة المواصلات')} subtitle={at('راجع الخطوط المقترحة والبلاغات واستورد بيانات المواصلات.')}
        actions={<Button disabled={loadState==='loading'||!!reviewing} onClick={load}>{at('تحديث البيانات')}</Button>} />
      <LastRead at={lastRead} state={loadState} lang={lang} />
      {loadState==='loading'&&<p role="status" className="text-sm">{at('لسه ما اتقرأش: بيانات المواصلات.')}</p>}
      {reviewMsg&&<p role="status" className="text-sm font-semibold">{reviewMsg}</p>}
      {reviewError&&!proposal&&!promoteDecision&&!stopDecision&&<p role="alert" className="text-sm font-semibold text-rose-700 dark:text-rose-300">{reviewError}</p>}
      {reportError&&!reportDecision&&<p role="alert" className="text-sm font-semibold text-rose-700 dark:text-rose-300">{reportError}</p>}
      <ConfirmModal open={!!proposal} title={at('مراجعة قرار الخط: {name}',{name:proposal?.route.name||proposal?.route.id||''})} dir={adminDir(lang)} lang={lang} message={proposal?at('الهوية: {id}. {origin} إلى {destination}. الأجرة المعروضة: {fare}. {detail} أي تغيير في بيانات المسار المعروضة هيوقف القرار لحد التحديث.',{id:proposal.route.id,origin:proposal.route.origin,destination:proposal.route.destination,fare:proposal.route.fare||at('غير مكتوبة'),detail:proposal.kind==='status'?at('الحالة المطلوبة: {status}',{status:at(ROUTE_STATUSES[proposal.value]?.label||proposal.value)})+(['verified','community_confirmed'].includes(proposal.value)?at('. الاعتماد قد يضيف مكافأة المساهمة حسب إعدادات النقاط الحالية، ولا يوثق الأجرة.'):at('. القرار ده مش اعتماد أجرة ولا مكافأة جديدة.')):proposal.value?at('إزالة مراجعة الأجرة فقط.'):at('مصدر مراجعة هذه الأجرة فقط: {evidence}',{evidence:proposal.evidence})}):''} confirmDisabled={!!reviewing||!!reviewError} cancelDisabled={!!reviewing} error={reviewError} onCancel={()=>{if(!reviewing)setProposal(null)}} onConfirm={()=>proposal.kind==='status'?setStatus(proposal.route,proposal.value):reviewFare(proposal.route,proposal.value)}/>
      <ConfirmModal open={!!promoteDecision} title={at('نشر الخط في البيانات المعروضة: {name}',{name:promoteDecision?.route.name||''})} dir={adminDir(lang)} lang={lang} message={promoteDecision?at('الهوية: {id}. {origin} إلى {destination}. هيتعمل سجل جديد في البيانات اللي التطبيق بيقراها، وفيه مين نشر الخط وإمتى ومن أنهي اقتراح. {fare} لو فيه خط بنفس الرقم ونفس الطرفين في البيانات المعروضة، النشر هيتوقف ومش هيتعمل نسخة تانية. النقاط الممنوحة مش هتتلغي، وسجل الاقتراح مش هيتغيّر.',{id:promoteDecision.route.id,origin:promoteDecision.route.origin,destination:promoteDecision.route.destination,fare:promoteDecision.route.fare?at('الأجرة هتتنشر بس لو عليها مراجعة أجرة منفصلة.'):at('مفيش أجرة على الخط، فمش هيتنشر رقم أجرة.')}):''} confirmText={at('تأكيد النشر')} confirmDisabled={!!reviewing||!!reviewError} cancelDisabled={!!reviewing} error={reviewError} onCancel={()=>{if(!reviewing){setPromoteDecision(null);setReviewError('')}}} onConfirm={()=>promoteRoute(promoteDecision.route)}/>
      <div className={card + ' space-y-2'}>
        <h2 className="font-bold">{at('استيراد بيانات المواصلات')}</h2>
        <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">{at('الاستيراد من مسار مراجعة الدليل: اختار النوع «المواصلات الداخلية» أو «السفر وسوبر جيت»، راجع الحقول والمصدر والفرق، وبعدها اعتمد الصفوف المختارة. الصفحة دي مبتكتبش في الدليل مباشرة.')}</p>
        <Button onClick={()=>go('data')}>{at('فتح إدارة الدليل')}</Button>
      </div>
      <AdminTransitRecords lang={lang} canEdit bundled collectionName="transitData" label={at('سجلات المواصلات الداخلية')}/>
      <AdminTransitRecords lang={lang} canEdit bundled collectionName="intercityData" label={at('سجلات السفر وسوبر جيت')} publishedBuild={publishedBuild}/>
      <div className={card + ' space-y-2'}>
        <h2 className="font-bold" title={at('ترتيب ثابت بالهوية، مش بالأحدث. 50 سجل في الدفعة، البحث في المحمّل فقط. يشمل السجلات القديمة من غير تاريخ.')}>{at('اقتراحات الخطوط')} ({loadedCount(pages.routes,routes.length,lang)})</h2>
        <label className="grid gap-1 text-xs">{at('بحث الاقتراحات المحمّلة')}<input aria-label={at('بحث الاقتراحات المحمّلة')} className="min-h-11 rounded-xl border p-2 dark:bg-night" value={routeSearch} onChange={e=>setRouteSearch(e.target.value)}/></label>
        {pages.routes.state==='loading'&&<p role="status">{at('لسه ما اتقرأتش: اقتراحات الخطوط.')}</p>}
        {pages.routes.state==='error'&&<p role="alert">{at('قراءة اقتراحات الخطوط فشلت. القرارات مقفولة لحد تحديث ناجح.')}</p>}
        <Button disabled={!!reviewing||pages.routes.state==='loading'} onClick={()=>loadPage('routes')}>{at('تحديث الاقتراحات')}</Button>
        {pages.routes.state==='ready'&&!shownRoutes.length&&<p>{at('مفيش اقتراحات مطابقة في السجلات المحمّلة.')}</p>}
        {shownRoutes.map(r => (
          <div key={r.id} className="space-y-1.5 rounded-xl border border-slate-200 dark:border-night-line p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold">{r.name} ({r.origin} ← {r.destination})</span>
              <span className="font-bold">{at(ROUTE_STATUSES[r.status]?.label || r.status)}{r.fare?at(' · أجرة مقترحة: {fare}',{fare:r.fare}):''}</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400">{at('تأكيدات: {n} · إبلاغات: {m}',{n:Number.isFinite(r.confirmCount)?r.confirmCount:at('غير مذكور'),m:Number.isFinite(r.reportCount)?r.reportCount:at('غير مذكور')})}</p>
            <div className="flex flex-wrap gap-1.5">
              <button disabled={!!reviewing||pages.routes.state!=='ready'} onClick={() => prepare(r,'status','verified')} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-2.5 py-1 font-bold text-white">{at('توثيق المسار')}</button>
              <button disabled={!!reviewing||pages.routes.state!=='ready'} onClick={() => prepare(r,'status','community_confirmed')} className="min-h-11 sm:min-h-9 rounded-lg bg-slate-100 dark:bg-night dark:text-line px-2.5 py-1 font-bold">{at('مؤكد مجتمعياً')}</button>
              <button disabled={!!reviewing||pages.routes.state!=='ready'} onClick={() => prepare(r,'status','stale')} className="min-h-11 sm:min-h-9 rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-900">{at('قديم')}</button>
              <button disabled={!!reviewing||pages.routes.state!=='ready'} onClick={() => prepare(r,'status','rejected')} className="min-h-11 sm:min-h-9 rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">{at('رفض')}</button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button disabled={!!reviewing||pages.routes.state!=='ready'||!!promoteBlockedReason(r.status)} onClick={() => {setReviewError('');setPromoteDecision({route:r,expected:transitReviewBinding(r)})}} className="min-h-11 sm:min-h-9 rounded-lg bg-emerald-700 px-2.5 py-1 font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">{at('نشر في البيانات المعروضة')}</button>
              {promoteBlockedReason(r.status)&&<span className="text-slate-500 dark:text-slate-400">{at('النشر متاح بعد التوثيق فقط. الحالة الحالية: {status}',{status:at(ROUTE_STATUSES[r.status]?.label||r.status||'غير معروفة')})}</span>}
            </div>
            {r.fare && <div className="space-y-1.5 rounded-xl bg-slate-50 p-2 dark:bg-night">
              <p className="font-semibold">{at('الأجرة المقترحة: {fare} · {state}',{fare:r.fare,state:r.fareReview?.verifiedAt && r.fareReview.fare === String(r.fare).trim() ? at('اتراجعت {date} ({evidence})',{date:String(r.fareReview.verifiedAt).slice(0,10),evidence:r.fareReview.evidence}) : at('غير مراجعة (مش بتظهر للمستخدمين)')})}</p>
              <input aria-label={at('مصدر مراجعة الأجرة')} className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-night-line dark:bg-night-2" placeholder={at('مصدر مراجعة الأجرة وتاريخه (10 أحرف على الأقل)')} value={fareEvidence[r.id] || ''} onChange={e => setFareEvidence({ ...fareEvidence, [r.id]: e.target.value })} />
              {!fareEvidenceValid(fareEvidence[r.id])&&<p className="text-slate-500 dark:text-slate-400">{at('مصدر مراجعة الأجرة وتاريخه (10 أحرف على الأقل)')}</p>}
              <div className="flex flex-wrap gap-1.5">
                <button disabled={!!reviewing||pages.routes.state!=='ready'||!fareEvidenceValid(fareEvidence[r.id])} onClick={() => prepare(r,'fare',false)} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-2.5 py-1 font-bold text-white">{at('تسجيل مراجعة الأجرة')}</button>
                {r.fareReview && <button disabled={!!reviewing||pages.routes.state!=='ready'} onClick={() => prepare(r,'fare',true)} className="min-h-11 sm:min-h-9 rounded-lg bg-slate-100 px-2.5 py-1 font-bold dark:bg-night-2">{at('شيل مراجعة الأجرة')}</button>}
              </div>
            </div>}
          </div>
        ))}
        {pages.routes.more&&<Button disabled={!!reviewing||pages.routes.state!=='ready'} onClick={()=>loadPage('routes',true)}>{at('تحميل 50 اقتراح آخر')}</Button>}
      </div>

      <ConfirmModal open={!!reportDecision} title={reportDecision?.kind==='apply'?at('تطبيق تصحيح من بلاغ: {name}',{name:reportDecision?.report.routeName||''}):at('رفض بلاغ: {name}',{name:reportDecision?.report.routeName||''})} dir={adminDir(lang)} lang={lang} message={reportDecision?at('البلاغ: {id}. {reason}. {detail}',{id:reportDecision.report.id,reason:at(REPORT_REASONS.find(x=>x.id===reportDecision.report.reason)?.label||reportDecision.report.reason),detail:reportDecision.kind==='apply'?at('هيظهر للمستخدمين بعد الحفظ: {value}. أي تغيير في بيانات الخط من حد تاني هيوقف القرار.',{value:reportDecision.field==='fare'?at('أجرة «{value}» مع مراجعة مصدرها «{evidence}»',{value:reportDecision.value,evidence:reportEvidence[reportDecision.report.id]||''}):at('محطات «{value}»',{value:(reportDecision.value||[]).join(' · ')})}):at('الخط مش هيتغير، والبلاغ هيتقفل كمرفوض.')}):''} confirmDisabled={!!reviewing||!!reportError} cancelDisabled={!!reviewing} error={reportError} onCancel={()=>{if(!reviewing)setReportDecision(null)}} onConfirm={()=>decideReport(reportDecision)}/>
      <ConfirmModal open={!!stopDecision} title={at('اقتراحات المحطات والمواقف')} dir={adminDir(lang)} lang={lang} danger={stopDecision?.status==='rejected'} confirmText={at(stopDecision?.status==='rejected'?'مرفوض':'اتراجع واتقفل')} confirmDisabled={!!reviewing||!!reviewError} cancelDisabled={!!reviewing} error={reviewError} onCancel={()=>{if(!reviewing){setStopDecision(null);setReviewError('')}}} onConfirm={()=>decideStop(stopDecision.row,stopDecision.status)} message={stopDecision?<span className="block space-y-2 break-words"><span className="block font-bold">{stopDecision.row.name}{stopDecision.row.line?` · ${stopDecision.row.line}`:''}</span><span className="block">{at('المكان: {place}',{place:stopDecision.row.place})}</span>{stopDecision.row.note&&<span className="block">{stopDecision.row.note}</span>}<span className="block">{at('مواقف ومحطات قال الراكب إنها ناقصة، مع مكانها. القرار هنا بيقفل الاقتراح بس، ومش بيغيّر البيانات المعروضة.')}</span></span>:''}/>
      <div className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold" title={at('مواقف ومحطات قال الراكب إنها ناقصة، مع مكانها. القرار هنا بيقفل الاقتراح بس، ومش بيغيّر البيانات المعروضة.')}>{at('اقتراحات المحطات والمواقف')} ({loadedCount(pages.stops,stops.length,lang)}{pages.stops.state==='ready'||stops.length?at(' · مستني مراجعة: {n} من المحمّل',{n:pendingStops}):''})</h3>
        <label className="grid gap-1 text-xs">{at('بحث اقتراحات المحطات المحمّلة')}<input aria-label={at('بحث اقتراحات المحطات المحمّلة')} className="min-h-11 rounded-xl border p-2 dark:bg-night" value={stopSearch} onChange={e=>setStopSearch(e.target.value)}/></label>
        {pages.stops.state==='loading'&&<p role="status">{at('لسه ما اتقرأتش: اقتراحات المحطات.')}</p>}
        {pages.stops.state==='error'&&<p role="alert">{at('قراءة اقتراحات المحطات فشلت. القرارات مقفولة لحد تحديث ناجح.')}</p>}
        <Button disabled={!!reviewing||pages.stops.state==='loading'} onClick={()=>loadPage('stops')}>{at('تحديث اقتراحات المحطات')}</Button>
        {pages.stops.state==='ready'&&!shownStops.length&&<p>{at(stops.length?'مفيش اقتراحات محطات مطابقة في السجلات المحمّلة.':'مفيش اقتراحات محطات في السجلات المحمّلة.')}</p>}
        {shownStops.map(row => (
          <div key={row.id} className="space-y-1.5 rounded-xl border border-slate-200 p-3 text-xs dark:border-night-line">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold">{row.name}{row.line?` · ${row.line}`:''}</span>
              <span className="font-bold">{at(row.status==='reviewed'?'اتراجع':row.status==='rejected'?'مرفوض':'مستني مراجعة')}</span>
            </div>
            <p className="font-semibold">{at('المكان: {place}',{place:row.place})}</p>
            {row.note&&<p className="text-slate-600 dark:text-slate-300">{row.note}</p>}
            <p className="text-slate-500 dark:text-slate-400">{row.mode||''}{row.createdAt?.seconds?` · ${new Date(row.createdAt.seconds*1000).toISOString().slice(0,10)}`:''}</p>
            {(row.status||'unconfirmed')==='unconfirmed'&&<div className="flex flex-wrap gap-1.5">
              <button disabled={!!reviewing||pages.stops.state!=='ready'} onClick={()=>{setReviewError('');setStopDecision({row,status:'reviewed'})}} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-2.5 py-1 font-bold text-white">{at('اتراجع واتقفل')}</button>
              <button disabled={!!reviewing||pages.stops.state!=='ready'} onClick={()=>{setReviewError('');setStopDecision({row,status:'rejected'})}} className="min-h-11 sm:min-h-9 rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">{at('مرفوض')}</button>
            </div>}
          </div>
        ))}
        {pages.stops.more&&<Button disabled={!!reviewing||pages.stops.state!=='ready'} onClick={()=>loadPage('stops',true)}>{at('تحميل اقتراحات أكتر')}</Button>}
      </div>

      <div className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold" title={at('ترتيب ثابت بالهوية. 40 سجل في الدفعة، البحث في المحمّل فقط، مش عدد البلاغات الكلي.')}>{at('بلاغات الخطوط')} ({loadedCount(pages.reports,reports.length,lang)})</h3>
        <label className="grid gap-1 text-xs">{at('بحث البلاغات المحمّلة')}<input aria-label={at('بحث البلاغات المحمّلة')} className="min-h-11 rounded-xl border p-2 dark:bg-night" value={reportSearch} onChange={e=>setReportSearch(e.target.value)}/></label>
        {pages.reports.state==='loading'&&<p role="status">{at('لسه ما اتقرأتش: بلاغات الخطوط.')}</p>}
        {pages.reports.state==='error'&&<p role="alert">{at('قراءة بلاغات الخطوط فشلت. القائمة المحفوظة ممكن تكون قديمة.')}</p>}
        <Button disabled={!!reviewing||pages.reports.state==='loading'} onClick={()=>loadPage('reports')}>{at('تحديث البلاغات')}</Button>
        {pages.reports.state==='ready'&&!shownReports.length&&<p>{at('مفيش بلاغات مطابقة في السجلات المحمّلة.')}</p>}
        {shownReports.map(p => {
          const route=routes.find(row=>row.id===p.routeId)
          const check=canApplyReport(p,route)
          const st=REPORT_STATUSES[p.status||'open']||REPORT_STATUSES.open
          const reasonLabel=at(REPORT_REASONS.find(x=>x.id===p.reason)?.label||p.reason)
          const proposed=proposalValue(p.reason,p.proposed)
          return (
          <div key={p.id} className="space-y-1.5 rounded-xl border border-slate-200 dark:border-night-line p-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold">{p.routeName} · {reasonLabel}</span>
              <span className="font-bold">{at(st.label)}</span>
            </div>
            {p.proposed && <p className="font-semibold">{at('المقترح: {value}',{value:p.proposed})}</p>}
            {p.note && <p className="text-slate-600">{p.note}</p>}
            <p className="text-slate-500 dark:text-slate-400">{at('الخط: {id}{detail}',{id:p.routeId,detail:route?at(' · المعروض الآن: {fare}{status}',{fare:route.fare||at('بدون أجرة'),status:route.status?` · ${at(ROUTE_STATUSES[route.status]?.label||route.status)}`:''}):at(' · مش محمّل في القائمة')})}</p>
            {p.resolution?.by && <p className="text-slate-500 dark:text-slate-400">{at('قرار: {by} · {date}',{by:p.resolution.by,date:String(p.resolution.at||'').slice(0,10)})}</p>}
            {(p.status||'open')==='open' && <>
              {check.ok && check.field==='fare' && <input aria-label={at('مصدر مراجعة الأجرة المقترحة')} className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 dark:border-night-line dark:bg-night-2" placeholder={at('مصدر مراجعة الأجرة وتاريخه (10 أحرف على الأقل)')} value={reportEvidence[p.id] || ''} onChange={e => setReportEvidence({ ...reportEvidence, [p.id]: e.target.value })} />}
              {!check.ok && <p className="text-slate-500 dark:text-slate-400">{at('مينفعش يتطبق: {reason}',{reason:at(check.reason)})}</p>}
              {check.ok && <p className="text-slate-600">{at('هيتغيّر: {detail}',{detail:check.field==='fare'?at('الأجرة من «{from}» إلى «{to}»',{from:route?.fare||at('بدون'),to:check.value}):at('المحطات من «{from}» إلى «{to}»',{from:(route?.stops||[]).join(' · ')||at('بدون'),to:check.value.join(' · ')})})}</p>}
              <div className="flex flex-wrap gap-1.5">
                <button disabled={!!reviewing||!check.ok||pages.reports.state!=='ready'||(check.field==='fare'&&!fareEvidenceValid(reportEvidence[p.id]))} onClick={() => { setReportError(''); setReportDecision({ report: p, kind: 'apply', field: check.field, value: proposed }) }} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-2.5 py-1 font-bold text-white">{at('تطبيق التصحيح بعد المراجعة')}</button>
                <button disabled={!!reviewing||pages.reports.state!=='ready'} onClick={() => { setReportError(''); setReportDecision({ report: p, kind: 'dismiss', note: '' }) }} className="min-h-11 sm:min-h-9 rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700">{at('رفض البلاغ')}</button>
              </div>
            </>}
          </div>
          )
        })}
        {pages.reports.more&&<Button disabled={!!reviewing||pages.reports.state!=='ready'} onClick={()=>loadPage('reports',true)}>{at('تحميل 40 بلاغ آخر')}</Button>}
      </div>
    </div>
  )
}

