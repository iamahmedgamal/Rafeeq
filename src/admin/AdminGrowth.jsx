import {REFERRAL_PAGE,referralPage,mergeReferrals} from './referralPages'
import {PAGE_SIZE,pageFootText} from './pagedSources'
import FootLine from './FootLine'
import { apiUrl } from '../utils/apiBase'
import { arDateTime } from '../utils/dateFormat.js'
import {releaseSnapshot,releaseDraft,commitReleaseSettings} from './releaseEditor'
import ConfirmModal from '../components/ui/ConfirmModal'
import {useAdminDraftProtection} from './useAdminDraftProtection'
// Referrals and app releases — two pages that share the "growth" group in the sidebar.
import { useEffect, useMemo, useRef, useState } from 'react'
import { collection, documentId, startAfter, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query, runTransaction, serverTimestamp, where } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { Megaphone, Rocket, Save } from 'lucide-react'
import { audit } from '../audit'
import { APP_BUILD, APP_VERSION } from '../utils/updater'
import { releasePreview } from '../utils/releases'
import { Badge, BarList, Button, Card, ColumnChart, DataTable, Empty, Field, PageHeader, Segmented, Stat, Toggle, fmtNum, inputCls, textareaCls } from './ui'
import { dailySeries, toDate } from './analytics'
import {referralAwardSettings,referralAwardInput,commitReferralAwards} from './referralSettings'
import { referralMetrics } from './referralMetrics'
import { readAdminSource, sourceMessage } from './sourceStatus'
import { useMetricClock } from './useMetricClock'
import { ledgerAccountLabel } from './referralLabels'
import { adminApi } from './api'
import { notificationAcceptance, releaseFormError, releaseSample, validReleaseManifest, validReleaseSettings, validReleaseSha } from './releaseMetrics'
import { RELEASE_MODE_LABELS, publishedOf, releaseSaveState } from './releaseReadiness'

export function AdminReferrals({ d, openUser360, pageInfo, onLoadMore, paging }) {
  // Community profiles are a paged source: the table below shows one page, and the line under it says how many.
  const profilesPage = (pageInfo && pageInfo('profiles')) || {}
  const metricNow = useMetricClock()
  const [ledger, setLedger] = useState(null)
  const [ledgerState, setLedgerState] = useState('loading')
  const [ledgerScope,setLedgerScope]=useState('dated')
  const [ledgerMore,setLedgerMore]=useState(false)
  const ledgerCursor=useRef(null),ledgerLock=useRef(false),ledgerEpoch=useRef(0)
  const loadLedger=async(append=false,scope=ledgerScope)=>{
    if(ledgerLock.current)return
    ledgerLock.current=true;const epoch=ledgerEpoch.current;if(!append){setLedger(null);ledgerCursor.current=null;setLedgerMore(false)}setLedgerState('loading')
    const result=await readAdminSource(async()=>{const snapshot=await getDocsFromServer(query(collection(db,'referrals'),...(scope==='all'?[orderBy(documentId())]:[orderBy('ts','desc'),orderBy(documentId(),'desc')]),...(append&&ledgerCursor.current?[startAfter(ledgerCursor.current)]:[]),limit(REFERRAL_PAGE+1)));return referralPage(snapshot.docs)})
    if(epoch===ledgerEpoch.current){if(result.state==='ready'){setLedger(previous=>append?mergeReferrals(previous||[],result.value.rows):result.value.rows);ledgerCursor.current=result.value.cursor;setLedgerMore(result.value.more)}setLedgerState(result.state)}
    if(epoch===ledgerEpoch.current)ledgerLock.current=false
  }
  useEffect(()=>{loadLedger();return()=>{ledgerEpoch.current++;ledgerLock.current=false}},[])
  const [awardForm,setAwardForm]=useState({referralInviter:'',referralInvitee:''})
  const [awardBaseline,setAwardBaseline]=useState(null)
  const [awardState,setAwardState]=useState('loading')
  const [awardReload,setAwardReload]=useState(0)
  const [awardSaving,setAwardSaving]=useState(false)
  const [refSaveMsg,setRefSaveMsg]=useState('')
  const [awardReview,setAwardReview]=useState(null),[awardError,setAwardError]=useState('')
  const awardLock=useRef(false)
  const [codeSearch,setCodeSearch]=useState('')
  useEffect(()=>{let active=true;setAwardState('loading');setAwardBaseline(null);setAwardForm({referralInviter:'',referralInvitee:''});setRefSaveMsg('')
    readAdminSource(async()=>{const snap=await getDocFromServer(doc(db,'settings','app'));const value=referralAwardSettings(snap.exists()?snap.data():{});if(!value)throw{code:'invalid-response'};return value}).then(result=>{if(!active)return;setAwardState(result.state);if(result.state==='ready'){setAwardForm(result.value);setAwardBaseline(result.value)}})
    return()=>{active=false}
  },[awardReload])
  const awardsDirty=!!awardBaseline&&Object.keys(awardForm).some(k=>awardForm[k]!==awardBaseline[k])
  const validAwards=referralAwardInput(awardForm.referralInviter)!==null&&referralAwardInput(awardForm.referralInvitee)!==null
  useAdminDraftProtection(awardsDirty,awardSaving)
  const proposeAwards=()=>{if(awardState==='ready'&&!awardSaving&&validAwards){setAwardError('');setAwardReview({form:{...awardForm},baseline:{...awardBaseline}})}}
  const saveRefSettings=async()=>{
    if(awardState!=='ready'||awardLock.current||awardSaving||!awardReview||awardError)return
    awardLock.current=true
    setAwardSaving(true);setRefSaveMsg('')
    try{
      const approved=awardReview
      await runTransaction(db,transaction=>commitReferralAwards({transaction,ref:doc(db,'settings','app'),auditRef:doc(collection(db,'auditLog')),form:approved.form,baseline:approved.baseline,actor:auth.currentUser?.email||'',timestamp:serverTimestamp()}))
      setAwardBaseline(Object.fromEntries(Object.entries(approved.form).map(([k,v])=>[k,String(Number(v))])));setAwardReview(null);setRefSaveMsg('اتحفظت نقاط الدعوة وسجل المراجعة مع بعض. السجلات والمكافآت القديمة ما اتغيرتش.')
    }catch(e){setAwardError('تعذر الحفظ: '+e.message)}finally{awardLock.current=false;setAwardSaving(false)}
  }
  const profiles = useMemo(() => new Map((d.profilesLoaded?d.cProfs||[]:[]).map(p => [p.uid, p])), [d.cProfs,d.profilesLoaded])
  const metrics = useMemo(() => referralMetrics(d.profilesLoaded?d.cProfs:[], ledger), [d.cProfs,d.profilesLoaded, ledger])
  const allCodeHolders = metrics.holders
  const inviters = useMemo(() => allCodeHolders.filter(x => x.count > 0), [allCodeHolders])
  const filteredCodeHolders = useMemo(() => {
    const q = codeSearch.trim().toLowerCase()
    if (!q) return allCodeHolders
    return allCodeHolders.filter(x => `${x.name} ${x.username} ${x.code} ${x.uid}`.toLowerCase().includes(q))
  }, [allCodeHolders, codeSearch])
  const total = metrics.total
  const withCode = (d.cProfs || []).filter(p => p.referralCode).length
  const series = dailySeries(metrics.rows, r => r.ts, 30, metricNow)
  // A uid whose profile is not in the loaded sample is a state, not a name: the cell says so and keeps a short tail,
  // and the whole uid stays one click away in user 360.
  const accountCell = uid => { const label = ledgerAccountLabel(profiles.get(uid), uid); return label.unknown ? <span className="text-xs text-slate-500">{label.name}{label.sub && <span dir="ltr"> · {label.sub}</span>}</span> : label.name }
  // The invitation row and the bonus are two rows: the claim writes referrals/{invitee} and, in the same commit, a
  // ledger row whose id is fixed by the pair. So a row's bonus state is one lookup of that exact id — never a guess
  // from the profile counter — and a failed lookup says it failed instead of showing the row as unpaid.
  const [bonusPaid,setBonusPaid]=useState(null)
  const [bonusScan,setBonusScan]=useState('idle')
  useEffect(()=>{
    if(ledger===null){setBonusPaid(null);setBonusScan('idle');return}
    const ids=[...new Set(ledger.filter(r=>r.inviterUid&&r.inviteeUid).map(r=>`${r.inviterUid}_referral_${r.inviteeUid}`))]
    if(!ids.length){setBonusPaid(new Set());setBonusScan('ready');return}
    let active=true
    setBonusScan('loading')
    ;(async()=>{
      const have=new Set()
      try{
        for(let i=0;i<ids.length;i+=30){
          const snap=await getDocsFromServer(query(collection(db,'pointsLedger'),where(documentId(),'in',ids.slice(i,i+30))))
          snap.docs.forEach(d=>have.add(d.id))
        }
      }catch{ if(active)setBonusScan('error'); return }
      if(active){setBonusPaid(have);setBonusScan('ready')}
    })()
    return ()=>{active=false}
  },[ledger])
  const [fixPreview,setFixPreview]=useState(null)
  const [fixError,setFixError]=useState('')
  const [fixBusy,setFixBusy]=useState(false)
  const [fixMsg,setFixMsg]=useState('')
  const openBonusFix=async uid=>{
    if(fixBusy)return
    setFixBusy(true);setFixError('');setFixMsg('')
    const res=await adminApi('/api/community',{action:'admin_referral_backfill',mode:'preview',uid})
    setFixBusy(false)
    if(!res.ok){setFixError(res.error||'تعذر قراءة المكافأة');return}
    setFixPreview(res)
  }
  const commitBonusFix=async()=>{
    if(fixBusy||!fixPreview||fixError)return
    setFixBusy(true)
    const res=await adminApi('/api/community',{action:'admin_referral_backfill',mode:'commit',uid:fixPreview.uid,expectedPoints:fixPreview.balanceAfter})
    setFixBusy(false)
    if(!res.ok){setFixError(res.error||'تعذر تثبيت المكافأة');return}
    setFixPreview(null)
    setFixMsg(res.fixed?`اتثبتت ${fmtNum(res.points)} نقطة للداعي، والرصيد بقى ${fmtNum(res.balanceAfter)}.`:'مفيش مكافأة محتاجة تثبيت للحساب ده.')
    loadLedger(false)
  }
  const unpaidRows = useMemo(() => {
    if(!ledger||bonusScan!=='ready'||!bonusPaid)return []
    const seen=new Set()
    return ledger.filter(r=>{
      if(!r.inviterUid||!r.inviteeUid)return false
      if(bonusPaid.has(`${r.inviterUid}_referral_${r.inviteeUid}`))return false
      if(seen.has(r.inviterUid))return false
      seen.add(r.inviterUid)
      return true
    })
  },[ledger,bonusPaid,bonusScan])
  const bonusCell = r => {
    if(bonusScan==='error') return <span className="text-xs text-amber-700 dark:text-amber-300">تعذر فحص المكافأة</span>
    if(bonusScan!=='ready'||!bonusPaid) return <span className="text-xs text-slate-500">{bonusScan==='loading'?'بيتفحص…':'مش متاح'}</span>
    if(bonusPaid.has(`${r.inviterUid}_referral_${r.inviteeUid}`)) return <Badge tone="good">مثبَّتة</Badge>
    return <div className="flex flex-col items-start gap-1">
      <span className="text-xs font-bold text-amber-700 dark:text-amber-300">مش مثبَّتة</span>
      <Button className="min-h-9 px-2 py-1 text-xs" disabled={fixBusy} onClick={e=>{e.stopPropagation();openBonusFix(r.inviterUid)}}>اعتماد المكافأة</Button>
    </div>
  }
  return (
    <div>
      <ConfirmModal open={!!awardReview} title="مراجعة نقاط الدعوة الجديدة" confirmText="تأكيد حفظ نقاط الدعوة" confirmDisabled={awardSaving||!!awardError} cancelDisabled={awardSaving} error={awardError} onCancel={()=>{if(!awardSaving){setAwardReview(null);setAwardError('')}}} onConfirm={saveRefSettings} message={<span className="block space-y-2"><span className="block">الداعي الحالي: {awardReview?.baseline.referralInviter||'غير مسجل'}، المقترح: {awardReview?.form.referralInviter}</span><span className="block">المدعو الحالي: {awardReview?.baseline.referralInvitee||'غير مسجل'}، المقترح: {awardReview?.form.referralInvitee}</span><span className="block">القيم للتسجيلات الجديدة فقط. مفيش إعادة حساب أو سحب لمكافآت قديمة. الإعدادات وسجل المراجعة يتحفظوا مع بعض أو مفيش تغيير. الإلغاء يحتفظ بالمسودة.</span></span>}/>
      <ConfirmModal open={!!fixPreview} title="تثبيت مكافأة دعوة" confirmText={fixPreview&&!fixError?`اعتماد ${fmtNum(fixPreview.points)} نقطة`:'تم'} confirmDisabled={fixBusy||!!fixError} cancelDisabled={fixBusy} error={fixError} onCancel={()=>{if(!fixBusy){setFixPreview(null);setFixError('')}}} onConfirm={commitBonusFix} message={fixPreview?<span className="block space-y-2"><span className="block">الداعي: {accountCell(fixPreview.uid)} — دعواته المسجلة {fmtNum(fixPreview.invitations)}، منها {fmtNum(fixPreview.credited)} مثبَّتة و{fmtNum(fixPreview.missing)} من غير صف مكافأة.</span><span className="block">هيتثبت {fmtNum(fixPreview.points)} نقطة ({fmtNum(fixPreview.rate)} لكل دعوة)، والرصيد {fmtNum(fixPreview.balance)} ← {fmtNum(fixPreview.balanceAfter)}.</span><span className="block text-xs">المبلغ من إعدادات الخادم، مش من الشاشة. الحفظ بيكتب صفوف الـledger بنفس الـid اللي الـclaim بيكتبه، فالتنفيذ التاني مش بيدفع تاني. وسجل التدقيق بياخد صف بالعملية.</span></span>:null}/>
      <PageHeader title="الدعوات" subtitle="الدعوات المحمّلة وملفات المجتمع المحمّلة. الأرقام تخص المحمّل فقط." actions={<Button disabled={ledgerState==='loading'} onClick={()=>loadLedger(false)}>تحديث سجل الدعوات</Button>} />
      {/* The preview call can fail before it returns a preview: no permission, the server refusing, the network. Until
          now that error was only rendered inside the confirm dialog, which never opened without a preview, so the
          button looked like it did nothing at all. The failure is stated where the button is. */}
      {fixError&&!fixPreview&&<p role="alert" className="mb-3 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">{`قراءة مكافأة الدعوة ما نجحتش: ${fixError}. مفيش حاجة اتغيرت ومفيش نقاط اتثبتت.`}</p>}
      <label className="mb-3 block text-xs">نطاق سجل الدعوات<select aria-label="نطاق سجل الدعوات" className={inputCls} value={ledgerScope} disabled={ledgerState==='loading'} onChange={e=>{if(ledgerLock.current)return;const scope=e.target.value;setLedgerScope(scope);loadLedger(false,scope)}}><option value="dated">سجلات مؤرخة، الأحدث أولاً</option><option value="all">كل السجلات، بترتيب الهوية</option></select></label>
      {fixMsg&&<p role="status" className="mb-3 rounded-xl border border-line p-3 text-sm font-bold text-brand">{fixMsg}</p>}
      {ledger!==null&&ledgerState==='loading'&&<p role="status">جاري قراءة دفعة الدعوات…</p>}
      {ledger!==null&&!['ready','empty','loading'].includes(ledgerState)&&<p role="alert">{sourceMessage(ledgerState)}. النتائج السابقة والمؤشر محفوظين. جرّب تاني أو حدّث السجل من البداية.</p>}

      {ledger === null && <p role={ledgerState==='loading'?'status':'alert'} className="mb-3 rounded-xl border border-line p-3 text-sm">{sourceMessage(ledgerState)}. الأرقام الناقصة مش صفر.</p>}
      {!d.profilesLoaded&&<p role="alert" className="mb-3 text-sm text-amber-700">عينة ملفات المجتمع مش مؤكدة. أسماء وأكواد وعدادات الملفات القديمة مش معروضة؛ أرقام سجل الدعوات مستقلة لو اتحمّل بنجاح.</p>}
      {metrics.excludedRows > 0 && <p className="mb-3 text-xs text-amber-700">مستبعد من عدد الدعوات الناجحة: {fmtNum(metrics.excludedRows)} سجل حالته أو بياناته غير مكتملة.</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="دعوات ناجحة في السجل المحمّل" value={ledger===null?(ledgerState==='loading'?'جاري':'مش متاح'):fmtNum(total)} foot={ledger===null?`${sourceMessage(ledgerState)}، فمفيش عدد`:'المسجّل في السجل، مش عداد الملف القديم'} />
        <Stat label="داعين في السجل المحمّل" value={ledger===null?(ledgerState==='loading'?'جاري':'مش متاح'):fmtNum(inviters.length)} foot={ledger===null?`${sourceMessage(ledgerState)}، فمفيش عدد`:'عدد هويات الداعين في سجل الدعوات؛ الأسماء من ملفات المجتمع لو متاحة'} />
        <Stat label="أعضاء ليهم كود في عينة الملفات" value={d.profilesLoaded?fmtNum(withCode):(d.sources?.profiles==='loading'?'جاري':'مش متاح')} foot={d.profilesLoaded?'من عينة ملفات المجتمع المحمّلة، مش عدد كل الأعضاء':'عينة ملفات المجتمع ما اتقرتش، فمفيش عدد'} />
        <Stat label="نقاط دعوات مثبتة بالسجل" value={ledger===null?(ledgerState==='loading'?'جاري':'مش متاح'):metrics.missingBonuses?'مثبت جزئيًا':fmtNum(metrics.points)} foot={ledger===null?`${sourceMessage(ledgerState)}، فمفيش مجموع`:metrics.missingBonuses?`المعروف ${fmtNum(metrics.knownPoints)} نقطة؛ ${fmtNum(metrics.missingBonuses)} قيمة مكافأة ناقصة`:'مجموع المكافآت المسجلة، مش سعر النقاط الحالي'} />
      </div>
      <Card className="mt-4" title="التحكم في مكافأة نقاط الدعوة" subtitle="قيم إعدادات المصدر للتسجيلات الجديدة فقط، مش إعادة حساب المكافآت القديمة أو إثبات صرفها.">
        {awardState!=='ready'&&<p role={awardState==='loading'?'status':'alert'} className="mb-3 text-sm">{sourceMessage(awardState)}. الحفظ مقفول لحد قراءة الإعدادات من الخادم.</p>}
        {awardState==='ready'&&!validAwards&&<p role="status" className="mb-3 text-xs">قيمة غير مسجلة أو غير صالحة. اكتب عددًا صحيحًا غير سالب لكل طرف قبل الحفظ، مش قيمة افتراضية محسوبة.</p>}
        <Button disabled={awardSaving||!!awardReview||awardState==='loading'} onClick={()=>{if(!awardsDirty||window.confirm('إعادة التحميل هتستبدل مسودة نقاط الدعوة غير المحفوظة. تكمل؟'))setAwardReload(x=>x+1)}}>إعادة تحميل إعدادات الدعوة</Button>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 items-end">
          <Field label="نقاط صاحب الكود (الداعي)"><input type="number" className={inputCls} min="0" step="1" disabled={awardSaving||!!awardReview||awardState!=='ready'} value={awardForm.referralInviter} onChange={e=>setAwardForm(f=>({...f,referralInviter:e.target.value}))} /></Field>
          <Field label="نقاط الصديق الجديد (المدعو)"><input type="number" className={inputCls} min="0" step="1" disabled={awardSaving||!!awardReview||awardState!=='ready'} value={awardForm.referralInvitee} onChange={e=>setAwardForm(f=>({...f,referralInvitee:e.target.value}))} /></Field>
          <div className="flex flex-wrap items-center gap-2">
            <Button className="shrink-0 whitespace-nowrap" variant="primary" disabled={awardSaving||!!awardReview||awardState!=='ready'||!validAwards} onClick={proposeAwards}><Save size={14} />حفظ نقاط الدعوة</Button>
            {refSaveMsg && <span role="status" className="min-w-0 text-xs font-bold text-brand">{refSaveMsg}</span>}
          </div>
        </div>
      </Card>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="دعوات يومياً" subtitle="آخر 30 يوم بتوقيت القاهرة، للدعوات المسجّلة في السجل المحمّل بس">{ledger === null ? <Empty title={sourceMessage(ledgerState)} /> : <ColumnChart data={series} valueLabel="دعوة" emptyText="مفيش دعوات مثبتة في الفترة من العينة المحمّلة" />}</Card>
        <Card title="أكتر ناس بتدعو في العينة">{ledger === null ? <Empty title={sourceMessage(ledgerState)} /> : <BarList total={metrics.total} scaleToTotal items={inviters.slice().sort((a, b) => b.count - a.count).slice(0, 8).map(x => ({ label: x.name, value: x.count }))} emptyText="مفيش دعوات مثبتة في العينة" />}</Card>
      </div>
      <Card className="mt-4" title="جدول أكواد الدعوة وإحصائيات كل عضو" subtitle="عدد الدعوات والنقاط من السجل المحمّل فقط. عداد الملف القديم ظاهر منفصل، ومش بنحسب مكافآت قديمة بسعر النهارده.">
        <div className="mb-3">
          <input className={inputCls} placeholder="ابحث بكود الدعوة (مثال: RFQ-...) أو الاسم أو اسم المستخدم..." value={codeSearch} onChange={e => setCodeSearch(e.target.value)} />
        </div>
        <DataTable
          rows={filteredCodeHolders}
          empty={<Empty title={!d.profilesLoaded?"ملفات أصحاب الأكواد غير متاحة، مش نتيجة فاضية":ledger===null?"سجل الدعوات غير متاح، عدادات الملفات منفصلة":"مفيش أكواد مطابقة في العينة المحمّلة"} body="النتيجة تخص المصادر والعينة الموضحة، مش كل الأعضاء أو تاريخ الدعوات." />}
          initialSort={{ key: 'count', dir: 'desc' }} pageSize={PAGE_SIZE}
          columns={[
            { key: 'name', label: 'العضو (صاحب الكود)', render: r => <button className="inline-flex min-h-11 items-center font-semibold text-brand hover:underline sm:min-h-0" onClick={e => { e.stopPropagation(); openUser360(r.uid) }}>{r.name} <span className="text-xs text-slate-400" dir="ltr">{r.username !== '—' ? `(${r.username})` : ''}</span></button> },
            { key: 'code', label: 'كود الدعوة', render: r => r.code === '—' ? <span className="text-xs text-slate-500">مفيش كود</span> : <span className="rounded-lg bg-paper px-2.5 py-1 font-mono text-xs font-bold text-nile dark:bg-night dark:text-mint" dir="ltr">{r.code}</span> },
            { key: 'count', label: 'دعوات في السجل المحمّل', render: r => r.count === null ? <span className="text-xs text-slate-500">مش متاح</span> : <Badge tone={r.count > 0 ? 'good' : 'neutral'}>{fmtNum(r.count)}</Badge> },
            { key: 'profileCount', label: 'عداد الملف المسجل', render: r => r.profileCount === null ? <span className="text-xs text-slate-500">{d.profilesLoaded ? 'مفيش عداد مسجل' : 'مش متاح'}</span> : fmtNum(r.profileCount) },
            { key: 'referralPoints', label: 'نقاط مثبتة في السجل', render: r => <span className="font-bold text-brand rf-num">{r.referralPoints === null ? (r.missingBonuses ? 'مثبت جزئيًا' : 'مش متاح') : fmtNum(r.referralPoints)}{r.missingBonuses ? <small className="block text-slate-500">المعروف {fmtNum(r.knownPoints)}؛ ناقص {fmtNum(r.missingBonuses)}</small> : null}</span> },
            ...(d.profilesLoaded ? [{ key: 'totalPoints', label: 'إجمالي نقاط العضو', render: r => r.totalPoints === null ? <span className="text-xs text-slate-500">مش في العينة المحمّلة</span> : <span className="rf-num">{fmtNum(r.totalPoints)}</span> }] : [])
          ]}
        />
      </Card>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <FootLine at={profilesPage.at} label="ملفات المجتمع" foot={{ loaded: (d.cProfs || []).length, total: null, hasMore: !profilesPage.done, done: profilesPage.done }} />
        {!profilesPage.done && <Button onClick={() => onLoadMore && onLoadMore('profiles')} disabled={!onLoadMore || !!paging || !profilesPage.cursor}>{paging === 'profiles' ? 'بيتحمّل…' : 'حمّل 50 كمان'}</Button>}
      </div>
      <Card className="mt-4" title="سجل الدعوات التفصيلي" subtitle="السجل المحمّل. كل حالة معروضة زي ما اتسجلت، ومش كل الحالات دعوات ناجحة" pad={false}>
        {(ledger!==null||ledgerMore)&&<div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2 text-xs dark:border-night-line">
          <p title={`${fmtNum(REFERRAL_PAGE)} في الدفعة. ${ledgerScope==='dated'?'ترتيب بتاريخ التسجيل والهوية، والسجلات بدون تاريخ مش ضمن القراءة.':'ترتيب الهوية مش زمني، ويشمل السجلات بدون تاريخ.'} الدفعات مش لقطة ثابتة.`}>سجل الدعوات المحمّل: {ledger===null?'—':`${fmtNum(ledger.length)} سجل`}{ledger===null&&ledgerState==='loading'&&<span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">بيتحمّل</span>}</p>
          {ledgerMore&&<Button disabled={ledgerState==='loading'} onClick={()=>loadLedger(true)}>{ledgerScope==='dated'?'تحميل 100 دعوة أقدم':'تحميل 100 دعوة تالية'}</Button>}
        </div>}
        {ledger === null ? <div className="p-5 text-sm text-slate-500">{sourceMessage(ledgerState)}</div> :
          <>
          {/* Under 640px the bonus column sits past the table's horizontal strip, so the same action is listed here
              instead: one row per inviter who still has an invitation with no ledger row behind it. */}
          {unpaidRows.length > 0 && <div className="border-b border-line px-4 py-3 sm:hidden dark:border-night-line">
            <p className="mb-2 text-xs font-bold">دعوات من غير صف مكافأة: {fmtNum(unpaidRows.length)} داعٍ</p>
            <ul className="space-y-2">
              {unpaidRows.map(r => <li key={r.inviterUid} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-2 text-xs dark:border-night-line">
                <span className="min-w-0">الداعي: {accountCell(r.inviterUid)}</span>
                <Button className="min-h-9 px-2 py-1 text-xs" disabled={fixBusy} onClick={()=>openBonusFix(r.inviterUid)}>اعتماد المكافأة</Button>
              </li>)}
            </ul>
          </div>}
          <DataTable rows={ledger} empty={<Empty title="مفيش دعوات مسجلة لسه" body="كل كود دعوة يتستخدم من دلوقتي هيظهر هنا." />} initialSort={{ key: 'ts', dir: 'desc' }}
            columns={[
              { key: 'inviterUid', label: 'الداعي', render: r => <button className="inline-flex min-h-11 items-center font-semibold text-brand hover:underline sm:min-h-0" onClick={e => { e.stopPropagation(); openUser360(r.inviterUid) }}>{accountCell(r.inviterUid)}</button> },
              { key: 'inviteeUid', label: 'الحساب الجديد', render: r => <button className="inline-flex min-h-11 items-center hover:underline sm:min-h-0" onClick={e => { e.stopPropagation(); openUser360(r.inviteeUid) }}>{accountCell(r.inviteeUid)}</button> },
              { key: 'code', label: 'الكود', render: r => <span className="rf-num" dir="ltr">{r.code}</span> },
              { key: 'status', label: 'الحالة', render: r => r.status === 'registered' ? <Badge tone="good">اتسجّل</Badge> : r.status ? <span className="font-mono text-xs" dir="ltr">{r.status}</span> : <span className="text-xs text-slate-500">مفيش حالة مسجلة</span> },
              { key: 'bonus', label: 'مكافأة الداعي', sortable: false, render: r => bonusCell(r) },
              { key: 'ts', label: 'التاريخ', render: r => <span className="text-xs">{arDateTime(toDate(r.ts),{time:false}) || 'مفيش تاريخ مسجل'}</span> }
            ]} />
          </>}
      </Card>
    </div>
  )
}

const EMPTY_RELEASE = { latestVersion: '', latestBuild: '', apkUrl: '', apkSha256: '', updateMode: 'optional', minSupportedBuild: '', showWhatsNew: true, releaseNotesAr: '', releaseNotesEn: '' }

export function AdminReleases({ d, setMsg }) {
  const [r, setR] = useState(EMPTY_RELEASE)
  const [releaseInitial,setReleaseInitial]=useState(null)
  const [releaseBaseline,setReleaseBaseline]=useState(null),[releaseReview,setReleaseReview]=useState(null),[releaseError,setReleaseError]=useState('')
  const releaseLock=useRef(false)
  const [manifest, setManifest] = useState(null)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)
  const [settingsState, setSettingsState] = useState('loading')
  const [manifestState, setManifestState] = useState('loading')
  const [reloadRelease, setReloadRelease] = useState(0)
  const [previewBuild, setPreviewBuild] = useState('')
  useEffect(() => {
    let active = true
    const controller = new AbortController()
    setSettingsState('loading'); setManifestState('loading'); setManifest(null)
    readAdminSource(async () => {
      const response = await fetch(apiUrl('/api/account?action=android_release'), { signal: controller.signal, cache: 'no-store' })
      if (!response.ok) throw { status: response.status }
      const value = await response.json()
      if (!validReleaseManifest(value)) throw { code: 'invalid-response' }
      return value
    }).then(result => { if (active) { setManifestState(result.state); setManifest(result.value) } })
    readAdminSource(async () => {
      const snapshot = await getDocFromServer(doc(db, 'settings', 'app'))
      const value = snapshot.exists() ? snapshot.data() : {}
      if (!validReleaseSettings(value)) throw { code: 'invalid-response' }
      return value
    }).then(result => {
      if (!active) return
      setSettingsState(result.state)
      if (result.state !== 'ready') return
      const x = result.value
      setReleaseBaseline(releaseSnapshot(x))
      const loadedForm={
        ...EMPTY_RELEASE,
        ...Object.fromEntries(Object.keys(EMPTY_RELEASE).filter(k => x[k] !== undefined).map(k => [k, x[k]])),
        latestVersion: x.latestVersion ?? APP_VERSION,
        latestBuild: String(Number(x.latestBuild) > 0 ? x.latestBuild : APP_BUILD),
        apkUrl: x.apkUrl ?? '',
        minSupportedBuild: Number(x.minSupportedBuild) > 0 ? String(x.minSupportedBuild) : '',
        releaseNotesAr: x.releaseNotesAr ?? ''
      }
      setR(loadedForm);setReleaseInitial(loadedForm)
    })
    return () => { active = false; controller.abort() }
  }, [reloadRelease])
  const syncFromManifest = () => {
    if (!manifest || settingsState !== 'ready') return
    const mfNotes = Array.isArray(manifest.notes) ? manifest.notes.join('\n') : (manifest.notes || '')
    // The fingerprint is part of the published release, not an optional extra: a release record saved without it is
    // one the device cannot verify. The sync copies what the server actually serves, and leaves the field alone when
    // the published release carries no usable fingerprint rather than blanking a value someone typed.
    const mfSha = validReleaseSha(manifest.apkSha256) ? manifest.apkSha256.trim().toLowerCase() : ''
    setR(p => ({
      ...p,
      latestVersion: manifest.version || APP_VERSION,
      latestBuild: String(manifest.build || APP_BUILD),
      apkUrl: manifest.apkUrl || p.apkUrl || 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/latest/download/rafeeq.apk',
      apkSha256: mfSha || p.apkSha256,
      releaseNotesAr: mfNotes || p.releaseNotesAr
    }))
    setMsg?.(mfSha ? 'تمت قراءة الإصدار والجديد والبصمة من آخر إصدار منشور ✓' : 'تمت قراءة الإصدار والجديد من آخر إصدار منشور ✓ (الإصدار المنشور مش مسجّل ببصمة، فخانة البصمة اتسابت زي ما هي)')
  }
  const set = (k, v) => setR(p => ({ ...p, [k]: v }))
  const sample = useMemo(() => releaseSample(d, r.minSupportedBuild), [d, r.minSupportedBuild])
  // A dead release read has to say what to do next. The generic «المصدر رجّع بيانات غير متوقعة» left the editor
  // with no next step, so this screen answers the invalid case with the action and the place to look.
  const manifestMessage = manifestState === 'invalid' ? 'الخادم مش بيرجّع بيانات إصدار. اضغط تحديث، ولو فضلت راجع لين البناء.' : sourceMessage(manifestState)
  const publishedRelease = publishedOf(manifest)
  // The fingerprint the published release serves, if it has a usable one. The form is judged against it, so a save
  // cannot quietly store a release without the print the server already publishes.
  const publishedSha = validReleaseSha(manifest?.apkSha256) ? manifest.apkSha256.trim().toLowerCase() : ''
  // What the server holds right now, kept apart from what the form says. The line under the cards names both,
  // because a draft that was filled from the published release is not yet the stored value.
  const serverNumber = Number(releaseBaseline?.latestBuild) > 0 ? Number(releaseBaseline.latestBuild) : null
  const serverNumberText = serverNumber === null
    ? 'واللي على الخادم دلوقتي مش مقروء'
    : serverNumber === Number(r.latestBuild)
      ? `واللي على الخادم دلوقتي نفس الرقم (بناء ${serverNumber})`
      : `واللي على الخادم دلوقتي بناء ${serverNumber}، والحفظ هو اللي هيوصّل الفورم ليه`
  const saveState = releaseSaveState({ settingsState, manifestState, manifest, latestBuild: r.latestBuild })
  // A stored build behind the published one is not a decision anyone has to make: the app compares against the
  // published release, and the stored number is only the fallback for when that read fails. The screen used to stop
  // the save and ask for a button press, which blocked every other edit on the page behind it. The behind direction
  // now marries itself once on read. The other direction stays manual on purpose: a stored build ABOVE the published
  // one is the phantom-update case this gate exists to stop, and it must keep refusing to save.
  const autoMarried = useRef(false)
  const [autoMarriedNote, setAutoMarriedNote] = useState('')
  useEffect(() => {
    if (autoMarried.current || saveState !== 'build-mismatch') return
    const publishedNum = Number(publishedRelease?.build)
    const stored = Number(r.latestBuild)
    if (!Number.isSafeInteger(publishedNum) || !Number.isSafeInteger(stored)) return
    if (stored >= publishedNum) return
    autoMarried.current = true
    syncFromManifest()
    setAutoMarriedNote(`رقم البناء المخزّن (${stored}) كان أقدم من المنشور (${publishedNum})، فاتزوّج معاه أوتوماتيك. راجعه واحفظ.`)
  }, [saveState, publishedRelease, r.latestBuild])
  const formError = releaseFormError(r, settingsState === 'ready' ? { state: manifestState, build: publishedRelease, apkSha256: publishedSha } : null)
  const sourceLabel = sourceMessage(sample.state)
  const sampleFoot = sample.state === 'ready' ? `من ${sample.count} سجل محمّل، حتى 50. بناء معروف: ${sample.knownBuilds}؛ بناء غير معروف: ${sample.missingBuilds}. مش إجمالي المستخدمين أو الأجهزة.` : sourceLabel
  const previewState = releasePreview({ latestBuild: r.latestBuild, minSupportedBuild: r.minSupportedBuild, updateMode: r.updateMode, previewBuild })
  const previewCurrentBuild = previewState.currentBuild, previewMinBuild = previewState.minSupportedBuild
  const releaseDirty=!!releaseInitial&&JSON.stringify(r)!==JSON.stringify(releaseInitial)
  useAdminDraftProtection(releaseDirty,saving)
  const save = async () => {
    if (settingsState !== 'ready' || saving || formError) return
    setReleaseError('');setReleaseReview({expected:{...releaseBaseline},after:releaseDraft(r)})
  }
  const confirmRelease=async()=>{
    if(releaseLock.current||!releaseReview||releaseError)return
    releaseLock.current=true;setSaving(true)
    try{const approved=releaseReview;await runTransaction(db,transaction=>commitReleaseSettings({transaction,ref:doc(db,'settings','app'),auditRef:doc(collection(db,'auditLog')),expected:approved.expected,after:approved.after,actor:auth.currentUser?.email||'',timestamp:serverTimestamp()}));setReleaseBaseline(approved.after);setReleaseInitial({...r});setReleaseReview(null);setMsg?.('اتحفظت إعدادات الإصدار وسجل المراجعة مع بعض. ده مش نشر APK أو إرسال إشعار.')}
    catch(e){setReleaseError(e.message||'تعذر الحفظ. المسودة موجودة.')}
    finally{releaseLock.current=false;setSaving(false)}
  }
  const announce = async () => {
    if (settingsState !== 'ready' || sending || formError) return
    if(releaseReview||saving)return
    if (!confirm('هيتبعت إشعار لكل الرموز المفعّلة. قبول خدمة الإرسال مش تأكيد الوصول. متأكد؟')) return
    setSending(true)
    const body = (r.releaseNotesAr || '').split('\n').filter(Boolean).slice(0, 2).join(' · ') || 'نسخة جديدة فيها تحسينات وإصلاحات.'
    const res = await adminApi('/api/notify', { all: true, title: `تحديث رفيق ${r.latestVersion || ''}`.trim(), body })
    setSending(false)
    setMsg?.(res.ok ? notificationAcceptance(res) : 'تعذر الإرسال: ' + res.error)
    if (res.ok) audit('announce_release', `${r.latestVersion} → ${res.sent || 0}`)
  }
  return (
    <div>
      <ConfirmModal open={!!releaseReview} title="مراجعة إعدادات الإصدار" confirmText="تأكيد حفظ إعدادات الإصدار" confirmDisabled={saving||!!releaseError} cancelDisabled={saving} error={releaseError} onCancel={()=>{if(!saving){setReleaseReview(null);setReleaseError('')}}} onConfirm={confirmRelease} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-words"><bdi className="block">v{releaseReview?.after.latestVersion} · بناء {releaseReview?.after.latestBuild}</bdi><bdi className="block">{releaseReview?.after.apkUrl}</bdi><span className="block">طريقة التحديث: {RELEASE_MODE_LABELS[releaseReview?.after.updateMode] || 'غير محددة'} · أقل بناء: {releaseReview?.after.minSupportedBuild}</span><span className="block">عرض الجديد: {releaseReview?.after.showWhatsNew?'نعم':'لا'}</span><bdi className="block">بصمة الملف: {releaseReview?.after.apkSha256||'غير مسجلة'}</bdi><span className="block whitespace-pre-wrap">{releaseReview?.after.releaseNotesAr}</span><span className="block whitespace-pre-wrap">{releaseReview?.after.releaseNotesEn}</span><span className="block">الحفظ يغير إعدادات التحديث فقط، مش نشر ملف APK أو إرسال إشعار. أي تغيير متزامن في حقول الإصدار يوقف الحفظ. الإلغاء يحتفظ بالمسودة.</span></span>}/>
      <PageHeader title="الإصدارات والتحديثات" subtitle="تحكم في طريقة ظهور التحديث للمستخدمين: اختياري، إجباري، أو بدون إشعار، وفي شاشة «الجديد في رفيق»."
        equalActions actions={<><Button disabled={saving||sending||!!releaseReview||settingsState==='loading'} onClick={()=>{if(!releaseDirty||window.confirm('إعادة القراءة تستبدل مسودة الإصدار. تكمل؟'))setReloadRelease(x=>x+1)}}>إعادة قراءة إعدادات الإصدار</Button><Button onClick={syncFromManifest} disabled={settingsState !== 'ready' || !manifest || saving||!!releaseReview}>🔄 قراءة من الإصدار المنشور</Button><Button onClick={announce} disabled={settingsState !== 'ready' || sending || saving || !!releaseReview||!!formError}><Megaphone size={14} />{sending ? 'جاري الإرسال…' : 'إشعار الكل بالتحديث'}</Button><Button variant="primary" onClick={save} disabled={settingsState !== 'ready' || saving || !!releaseReview||!!formError}><Save size={14} />{saving ? 'جاري الحفظ…' : 'حفظ'}</Button></>} />
      {settingsState === 'loading' && <p role="status" className="mb-3 text-sm">جاري تحميل إعدادات الإصدار من الخادم. الحفظ متوقف لحد تأكيد القراءة.</p>}
      {settingsState !== 'loading' && settingsState !== 'ready' && <div role="alert" className="mb-3 text-sm text-rose-700 dark:text-rose-300">إعدادات الإصدار ما اتحمّلتش: {sourceMessage(settingsState)}. الحفظ متوقف، مش هنكتب قيماً افتراضية.<Button onClick={() => setReloadRelease(value => value + 1)}>إعادة قراءة إعدادات الإصدار</Button></div>}
      {settingsState === 'ready' && formError && saveState && <div role="alert" className="mb-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm leading-6 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
        <span className="block">{formError}</span>
        <Button className="mt-2" onClick={saveState === 'build-mismatch' ? syncFromManifest : () => setReloadRelease(value => value + 1)}>{saveState === 'build-mismatch' ? 'استخدم أرقام الإصدار المنشور' : 'إعادة قراءة إعدادات الإصدار'}</Button>
      </div>}
      {settingsState === 'ready' && autoMarriedNote && <p role="status" className="mb-3 text-xs leading-6 text-slate-600 dark:text-slate-300">{autoMarriedNote}</p>}
      {settingsState === 'ready' && formError && !saveState && <p role="alert" className="mb-3 text-sm text-amber-700 dark:text-amber-300">{formError}</p>}
      <div className="mb-3 rounded-2xl border border-line bg-paper p-4 dark:border-night-line dark:bg-night">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">اللي شغال للناس دلوقتي</p>
        <p className="mt-1 text-xl font-bold text-nile dark:text-white">{manifest ? <><bdi dir="ltr">v{manifest.version}</bdi> · بناء {manifest.build}</> : manifestState === 'loading' ? 'بنقرا آخر نسخة نزلت للناس من GitHub دلوقتي.' : 'مش قادرين نقرا آخر نسخة نزلت للناس.'}</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">اللوحة اللي بتقرا منها دلوقتي: <bdi dir="ltr">v{APP_VERSION}</bdi> · بناء {APP_BUILD}</p>
        {!manifest && manifestState !== 'loading' && <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">{manifestMessage}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Stat label="نسخة لوحة التحكم" value={`v${APP_VERSION}`} foot={`بناء ${APP_BUILD}`} icon={Rocket} />
        <Stat label="آخر إصدار منشور" value={manifest ? `v${manifest.version}` : manifestState === 'loading' ? 'جاري' : manifestState === 'not_requested' ? 'لسه' : 'مش متاح'} foot={manifest ? `بناء ${manifest.build} · من إصدار GitHub الحالي` : manifestState === 'loading' ? 'بنقرا الإصدار من GitHub دلوقتي.' : manifestState === 'not_requested' ? 'اضغط «إعادة قراءة إعدادات الإصدار» عشان يتقرا الإصدار المنشور.' : manifestMessage} />
      </div>
      {(() => {
        // One line for the build-sample card the parent asked to fold away: the count when it is known, and
        // otherwise exactly what is unknown and why. No dash, and no bare number before the read.
        let sentence
        if (settingsState !== 'ready') sentence = `مش مقروءة (${sourceMessage(settingsState)})، فمفيش عدد.`
        else if (sample.state !== 'ready') sentence = `مش مقروءة (${sourceMessage(sample.state)})، فمفيش عدد.`
        else if (!(r.minSupportedBuild && Number(r.minSupportedBuild) > 0)) sentence = 'مفيش حد أدنى للبناء محدد في الإعدادات، فمفيش حاجة تتقارن.'
        else sentence = `${fmtNum(sample.outdated ?? 0)} من ${fmtNum(sample.count)} سجل محمّل بناءهم أقدم من ${fmtNum(r.minSupportedBuild)}، يعني محتاجين تحديث إجباري.`
        return <p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">سجلات البناء: {sentence}</p>
      })()}

      <details className="mt-2"><summary className="cursor-pointer text-xs font-bold text-brand dark:text-mint">إيه معنى الأرقام اللي فوق؟</summary>
      <p className="mt-1 text-xs leading-6 text-slate-500 dark:text-slate-400">كل رقم بناء على الشاشة دي معناه مختلف: <b>بناء {APP_BUILD}</b> هو نسخة اللوحة اللي بتقرا منها دلوقتي، {publishedRelease ? <><b>بناء {publishedRelease}</b> هو آخر إصدار منشور، اللي بيتقرا من صفحة الإصدارات</> : <><b>آخر إصدار منشور</b> ما اتقراش لسه، فمفيش رقم بناء ليه في الجملة دي</>}، و<b>بناء {r.latestBuild || 'مفيش'}</b> هو اللي في الفورم دلوقتي (v{r.latestVersion || 'مفيش'}) واللي هيتكتب على الخادم لما تحفظ، {serverNumberText}، و<b>بناء {previewCurrentBuild}</b> مجرد افتراض للمعاينة تحت، مش محفوظ ومش منشور.</p></details>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="بيانات الإصدار" subtitle="المحفوظ على الخادم، مش نسخة اللوحة اللي شغالة.">
          <fieldset disabled={settingsState !== 'ready' || saving||!!releaseReview} className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="رقم الإصدار" hint="مثال: 2.1.0"><input className={inputCls} dir="ltr" value={r.latestVersion} onChange={e => set('latestVersion', e.target.value)} /></Field>
            <Field label="رقم البناء" hint="لازم يكون أكبر من الإصدار الحالي عشان التحديث يظهر"><input className={inputCls} dir="ltr" type="number" value={r.latestBuild} onChange={e => set('latestBuild', e.target.value)} /></Field>
            <Field label="رابط ملف APK"><input className={inputCls} dir="ltr" value={r.apkUrl} onChange={e => set('apkUrl', e.target.value)} placeholder="https://github.com/…/releases/latest/download/rafeeq.apk" /></Field>
            <Field label="بصمة SHA-256 للملف" hint="اختياري — للتأكد إن الملف المتحمّل هو الأصلي"><input className={inputCls} dir="ltr" value={r.apkSha256} onChange={e => set('apkSha256', e.target.value)} /></Field>
            <div className="md:col-span-2"><Field label="طريقة ظهور التحديث"><Segmented value={r.updateMode} onChange={v => set('updateMode', v)} options={[['optional', 'اختياري (المستخدم يقدر يأجله)'], ['mandatory', 'إجباري'], ['silent', 'بدون إشعار']]} /></Field></div>
            <Field label="بناء المستخدم الحالي (للمعاينة)" hint="البناء اللي المعاينة بتفترض إن المستخدم عليه. سيبه فاضي يعني بناء واحد قبل المنشور."><input className={inputCls} dir="ltr" type="number" min="0" value={previewBuild} onChange={e => setPreviewBuild(e.target.value)} placeholder={String(Math.max(0, Number(r.latestBuild || 0) - 1))} /></Field>
            <Field label="أقل بناء مدعوم" hint="أي نسخة أقدم بيظهر لها تحديث إجباري حتى لو الوضع اختياري"><input className={inputCls} dir="ltr" type="number" value={r.minSupportedBuild} onChange={e => set('minSupportedBuild', e.target.value)} /></Field>
            <div className="pt-6"><Toggle checked={r.showWhatsNew} onChange={v => set('showWhatsNew', v)} label="عرض «الجديد في رفيق» بعد التحديث" hint="بيظهر مرة واحدة بس لكل نسخة" /></div>
            <Field label="الجديد في النسخة (عربي)" hint="كل سطر نقطة"><textarea rows={5} className={textareaCls} value={r.releaseNotesAr} onChange={e => set('releaseNotesAr', e.target.value)} /></Field>
            <Field label="النص الإنجليزي اللي هيظهر في «الجديد في رفيق»"><textarea rows={5} className={textareaCls} dir="ltr" value={r.releaseNotesEn} onChange={e => set('releaseNotesEn', e.target.value)} /></Field>
          </fieldset>
        </Card>
        <div className="space-y-4">
          <Card title="توزيع الإصدارات في العينة المحمّلة"><p className="mb-3 text-xs text-slate-500 dark:text-slate-400">{sampleFoot}{sample.state === 'ready' ? ` بدون إصدار أو بناء صالح: ${sample.unversioned}. النسب من كل السجلات المحمّلة.` : ''}</p>{sample.state === 'ready' ? <BarList items={sample.versions} total={sample.count} scaleToTotal emptyText="مفيش إصدار أو بناء صالح في السجلات المحمّلة" /> : <Empty title={sourceLabel} />}</Card>
          <Card title="معاينة «الجديد في رفيق»">
            <div className="rounded-2xl border border-line bg-paper p-4 dark:border-night-line dark:bg-night">
              <p className="text-xs font-semibold text-brand" style={{ textAlign: 'start' }}>{r.latestVersion ? <span dir="ltr">v{r.latestVersion}</span> : 'من غير رقم إصدار في المسودة'}</p>
              <p className="mt-1 font-bold text-nile dark:text-white">الجديد في رفيق</p>
              <ul className="mt-2 space-y-1.5 text-[13px] text-ink dark:text-slate-200">{(r.releaseNotesAr || '').split('\n').filter(Boolean).slice(0, 8).map((n, i) => <li key={i} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />{n.replace(/^[-•*]\s*/, '')}</li>)}</ul>
              {!r.releaseNotesAr && <p className="mt-2 text-xs text-slate-400">اكتب الجديد على اليمين وهيظهر هنا.</p>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

export function NotifyTools({ setMsg }) {
  const [busy, setBusy] = useState(false)
  const sendToMe = async () => {
    setBusy(true)
    const { auth } = await import('../firebase')
    const res = await adminApi('/api/notify', { uids: [auth.currentUser?.uid], title: 'إشعار تجريبي من لوحة التحكم', body: 'لو وصلك ده، الإشعارات من السيرفر شغالة على جهازك.' })
    setBusy(false)
    setMsg?.(res.ok ? notificationAcceptance(res) : 'تعذر الإرسال: ' + res.error)
  }
  return (
    <Card title="اختبار الإشعارات" subtitle="ابعت إشعار لجهازك انت بس، عشان تتأكد إن الإرسال من السيرفر شغال قبل أي حملة.">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={sendToMe} disabled={busy}>{busy ? 'جاري الإرسال…' : 'ابعت إشعار تجريبي لجهازي'}</Button>
        <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">لازم تكون فاتح التطبيق بنفس حساب جوجل ومفعّل الإشعارات.</p>
      </div>
    </Card>
  )
}
