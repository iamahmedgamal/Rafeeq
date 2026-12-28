import {paymentStatusSnapshot,paymentStatusReview} from './admin/paymentStatusReview'
import { priceSanityWarnings } from './admin/priceSanity'
import {promoAvailability} from './admin/promoAvailability'
import { cleanPaymentReference, isReceiptImage, isReceiptPdf } from './utils/receiptImage'
import { Button, PageHeader } from './admin/ui'
import { serverErrorText } from './admin/serverErrorText'
import ConfirmModal from './components/ui/ConfirmModal'
import { isValidHttpsUrl } from './utils/dataValidation'
import { csvCell } from './utils/csvCell'
import { PLAN_PRICES, PLAY_PLAN_PRICES } from './utils/planPricing'
import { paymentAmount, usageText } from './admin/paymentRowText'
import { useModal } from './utils/useModal'
import { apiUrl } from './utils/apiBase'
import { useEffect, useRef, useState } from 'react'
import { collection, documentId, doc, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter, where } from 'firebase/firestore'
import { failureText } from './utils/failureText'
import { auth, db } from './firebase'
import { audit } from './audit'
import { adminApi } from './admin/api'
import {promoCreateReview,promoExtendReview} from './admin/promoReview'
import {useAdminDraftProtection} from './admin/useAdminDraftProtection'
import { REVIEW_STATES } from './admin/paymentMetrics'
import {promoInventoryPage,appendPromoInventory} from './admin/promoInventoryPage'
import {readPromoSource} from './admin/promoSourceRead'
import DateInput from './components/ui/DateInput.jsx'
import PlayPurchasesSection from './admin/PlayPurchasesSection'
import { arDateTime, dmy } from './utils/dateFormat.js'
import { orderByPriority, orderLine } from './admin/listOrder'
import { paymentDestination } from './utils/paymentLinks.js'
import { INSTAPAY, PAYPAL } from './config'
import { familySyncNotice, serverFailureLine } from './utils/adminNotice'
import { displayPackageName } from './utils/proLogic'
import { adminDir, adminText } from './admin/adminI18n'

// The day a request arrived, in Ahmed's order (dd/mm/yyyy). The record stores a Firestore timestamp, and the
// row used to show the user, the plan and the amount without ever showing when it came in.
const paymentDay = (value, lang = 'ar') => {
  const date = typeof value?.toDate === 'function' ? value.toDate() : value ? new Date(value) : null
  return date && Number.isFinite(date.getTime()) ? arDateTime(date, { time: false, timeZone: 'Africa/Cairo', lang }) : ''
}
// One formatter for every date on this screen: an ISO timestamp with milliseconds next to a human date reads as the
// database leaking into the page.
const dayText = value => {
  if (!value) return null
  const d = new Date(value)
  return Number.isFinite(d.getTime()) ? dmy(d.toISOString().slice(0, 10)) : null
}

const card = 'rounded-2xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2'
const inp = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-navy dark:border-night-line dark:bg-night dark:text-line'
const requestHasReceipt = rq => Boolean(rq?.hasReceipt || isReceiptImage(rq?.receiptData) || isReceiptPdf(rq?.receiptData))

const PAGE_SIZE = 25
const PAYMENT_TABS = [
  ['pending', 'مستنية المراجعة'], ['activated', 'اتفعّلت'], ['code_sent', 'الكود اتبعت'],
  ['rejected', 'مرفوضة'], ['refunded', 'مستردة'], ['all', 'الكل']
]
const lbl = 'mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300'

function randCode(prefix = 'RFQ') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = prefix + '-'
  // Cryptographically secure, 10 characters from a 32-symbol alphabet (~50 bits); 256 % 32 === 0 so no bias.
  const bytes = crypto.getRandomValues(new Uint8Array(10))
  for (const b of bytes) out += chars[b % chars.length]
  return out
}

export function exportPromoCodesCsv(codes = []) {
  const headers = ['Code', 'Package', 'DurationDays', 'MaxUses', 'UsedCount', 'StartsAt', 'ExpiresAt', 'Status', 'Active', 'Paused', 'Revoked']
  const rows = codes.map(c => [
    c.code,
    c.packageName || '',
    c.durationDays ?? '',
    c.maxUses ?? '',
    c.usedCount ?? '',
    c.startsAt || '',
    c.expiresAt || '',
    promoAvailability(c).key,
    c.active===true,
    c.paused===true,
    c.revoked===true
  ])
  const csv = '\uFEFF' + [headers.map(csvCell).join(','), ...rows.map(r => r.map(csvCell).join(','))].join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = `rafeeq-promos-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
}

export default function AdminPromos({ managePricing, canApprove = false, canManagePricing = false, canReadCodes = false, lang = 'ar' }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
  // Server sentences arrive in Arabic; in English the translated fallback carries the meaning instead.
  const failText = (err, fallback) => { const text = failureText(err, lang, fallback); return lang === 'en' && /[\u0600-\u06FF]/.test(text) ? fallback : text }
  const [codes, setCodes] = useState([])
  const [codesLoad,setCodesLoad]=useState('loading')
  const [redemptionsLoad,setRedemptionsLoad]=useState('loading')
  const loadRevision=useRef(0)
  const inventoryLock=useRef(false),inventoryScopeRef=useRef('dated')
  const [inventoryScope,setInventoryScope]=useState('dated'),[inventoryScopeBusy,setInventoryScopeBusy]=useState(false),[inventoryScopeError,setInventoryScopeError]=useState('')
  const [codesCursor,setCodesCursor]=useState(null),[redemptionsCursor,setRedemptionsCursor]=useState(null)
  const [codesMore,setCodesMore]=useState('ready'),[redemptionsMore,setRedemptionsMore]=useState('ready')
  const [redemptions, setRedemptions] = useState([])
  const [payReqs, setPayReqs] = useState([])
  const [reqFilter, setReqFilter] = useState('pending')
  const [cursors, setCursors] = useState([])
  const [nextCursor, setNextCursor] = useState(null)
  const [paymentLoad, setPaymentLoad] = useState('loading')
  const [paymentRefresh, setPaymentRefresh] = useState(0)
  const [pkg, setPkg] = useState('Rafeeq Pro')
  const [days, setDays] = useState(30)
  const [maxUses, setMaxUses] = useState(1)
  const [count, setCount] = useState(1)
  const [customCode, setCustomCode] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [extendUid, setExtendUid] = useState('')
  const [extendDays, setExtendDays] = useState(30)
  const [searchQ, setSearchQ] = useState('')
  const [pricing, setPricing] = useState({
    showPlans: false,
    ...PLAN_PRICES,
    instapayHandle: INSTAPAY,
    paypalUrl: PAYPAL,
    note: 'حوّل قيمة الباقة على InstaPay أو PayPal، وبعدها ارفع صورة الإيصال من هنا في التطبيق — مفيش داعي تبعت حاجة على الإيميل.'
  })
  const [msg, setMsg] = useState('')
  // Why the prices changed. Required as soon as an amount moves, because the audit row is the only place the reason
  // can live: the pricing document holds prices, not prose.
  const [pricingReason, setPricingReason] = useState('')
  const [reviewing, setReviewing] = useState('')
  const [reviewReference, setReviewReference] = useState('')
  const [decision, setDecision] = useState(null)
  const reviewLock = useRef(false)
  const pricingLock = useRef(false)
  const [pricingLoad, setPricingLoad] = useState('loading')
  const [pricingSaving, setPricingSaving] = useState(false)
  const [pricingBaseline,setPricingBaseline]=useState(null),[pricingLoaded,setPricingLoaded]=useState(null),[pricingReview,setPricingReview]=useState(null),[pricingError,setPricingError]=useState('')
  const pricingDirty=pricingLoad==='ready'&&JSON.stringify(pricing)!==JSON.stringify(pricingLoaded)
  useAdminDraftProtection(pricingDirty,pricingSaving)
  const reloadPricing=()=>{if(pricingSaving||pricingReview)return;if(!pricingDirty||window.confirm(at('فيه إعدادات أسعار غير محفوظة. تستبدل المسودة بالنسخة من الخادم؟')))load()}
  const [promoReview,setPromoReview]=useState(null),[promoBusy,setPromoBusy]=useState(false),[promoError,setPromoError]=useState('')
  const promoLock=useRef(false)
  useAdminDraftProtection(false,promoBusy)
  const [flagReview,setFlagReview]=useState(null),[flagError,setFlagError]=useState('')
  const flagLock=useRef(false)
  const [updatingCode, setUpdatingCode] = useState(false)
  useAdminDraftProtection(false,updatingCode)
  const [receiptModal, setReceiptModal] = useState(null)
  const [rcZoom, setRcZoom] = useState(1)
  const receiptDialogRef = useModal(!!receiptModal,()=>setReceiptModal(null))

  const load = async (skipPricing=false) => {
    // The codes and the redemptions are money documents: the server refuses the toggle without the payments permission
    // and firestore.rules refuses the read, so the screen asks the same question instead of offering a button that
    // refuses (independent review of 0d366de9, items 1 and 3, 24 Dec 2026).
    if((!managePricing&&!canReadCodes)||inventoryLock.current)return
    const revision=++loadRevision.current
    if(canReadCodes){setCodesLoad('loading');setRedemptionsLoad('loading')}else{setCodesLoad('ready');setRedemptionsLoad('ready')}
    if(!skipPricing&&managePricing)setPricingLoad('loading')
    setCodesMore('ready');setRedemptionsMore('ready')
    await Promise.all([
      (async()=>{if(!canReadCodes)return;try{
        const cSnap=await readPromoSource(()=>getDocsFromServer(query(collection(db,'promoCodes'),...(inventoryScopeRef.current==='all'?[orderBy(documentId())]:[orderBy('createdAt','desc')]),limit(81))))
        if(revision!==loadRevision.current)return
        const page=promoInventoryPage(cSnap,80);setCodes(page.rows);setCodesCursor(page.next);setCodesLoad('ready')
      }catch{if(revision===loadRevision.current)setCodesLoad('error')}})(),
      (async()=>{if(!canReadCodes)return;try{
        const rSnap=await readPromoSource(()=>getDocsFromServer(query(collection(db,'promoRedemptions'),...(inventoryScopeRef.current==='all'?[orderBy(documentId())]:[orderBy('redeemedAt','desc')]),limit(41))))
        if(revision!==loadRevision.current)return
        const page=promoInventoryPage(rSnap,40);setRedemptions(page.rows);setRedemptionsCursor(page.next);setRedemptionsLoad('ready')
      }catch{if(revision===loadRevision.current)setRedemptionsLoad('error')}})(),
      (async()=>{try{
        if(skipPricing||!managePricing)return
        const pSnap=await readPromoSource(()=>getDocFromServer(doc(db,'settings','pricing')))
        if(revision!==loadRevision.current)return
        const next={showPlans:false,...PLAN_PRICES,instapayHandle:INSTAPAY,paypalUrl:PAYPAL,note: 'حوّل قيمة الباقة على InstaPay أو PayPal، وبعدها ارفع صورة الإيصال من هنا في التطبيق — مفيش داعي تبعت حاجة على الإيميل.',...(pSnap.data()||{})}
        setPricingBaseline(pSnap.exists()?pSnap.data():null);setPricing(next);setPricingLoaded(next)
        setPricingLoad('ready')
      }catch{if(revision===loadRevision.current)setPricingLoad('error')}})()
    ])
  }

  const resetInventoryScope=async scope=>{
    if(!canReadCodes||inventoryLock.current||inventoryScopeBusy||promoBusy||updatingCode||flagReview||promoReview||codesLoad==='loading'||redemptionsLoad==='loading')return
    inventoryLock.current=true;setInventoryScopeBusy(true);setInventoryScopeError('');const revision=loadRevision.current
    try{const [c,r]=await Promise.all([getDocsFromServer(query(collection(db,'promoCodes'),...(scope==='all'?[orderBy(documentId())]:[orderBy('createdAt','desc')]),limit(81))),getDocsFromServer(query(collection(db,'promoRedemptions'),...(scope==='all'?[orderBy(documentId())]:[orderBy('redeemedAt','desc')]),limit(41)))]);if(revision!==loadRevision.current)return;const cp=promoInventoryPage(c,80),rp=promoInventoryPage(r,40);inventoryScopeRef.current=scope;setInventoryScope(scope);setCodes(cp.rows);setCodesCursor(cp.next);setRedemptions(rp.rows);setRedemptionsCursor(rp.next);setCodesLoad('ready');setRedemptionsLoad('ready');setCodesMore('ready');setRedemptionsMore('ready')}
    catch{if(revision===loadRevision.current)setInventoryScopeError(at('تغيير نطاق المخزون ما اتأكدش. النطاق والنتائج والمؤشرات السابقة محفوظين.'))}
    finally{inventoryLock.current=false;setInventoryScopeBusy(false)}
  }
  const moreInventory=async kind=>{
    const isCodes=kind==='codes',cursor=isCodes?codesCursor:redemptionsCursor
    if(!canReadCodes||promoBusy||updatingCode||flagReview||promoReview||inventoryLock.current||!cursor||codesLoad==='loading'||redemptionsLoad==='loading')return
    inventoryLock.current=true
    const revision=loadRevision.current,setMore=isCodes?setCodesMore:setRedemptionsMore
    setMore('loading')
    try{
      const snapshot=await readPromoSource(()=>getDocsFromServer(query(collection(db,isCodes?'promoCodes':'promoRedemptions'),...(inventoryScopeRef.current==='all'?[orderBy(documentId())]:[orderBy(isCodes?'createdAt':'redeemedAt','desc')]),startAfter(cursor),limit(isCodes?81:41))))
      if(revision!==loadRevision.current)return
      const page=promoInventoryPage(snapshot,isCodes?80:40)
      ;(isCodes?setCodes:setRedemptions)(rows=>appendPromoInventory(rows,page.rows))
      ;(isCodes?setCodesCursor:setRedemptionsCursor)(page.next);setMore('ready')
    }catch{if(revision===loadRevision.current)setMore('error')}
    finally{inventoryLock.current=false}
  }

  useEffect(() => { load();return()=>{loadRevision.current++} }, [managePricing])

  useEffect(() => {
    let active = true
    setPaymentLoad('loading')
    const cursor = cursors.at(-1)
    const filters = reqFilter === 'all' ? [] : [
      reqFilter === 'pending' ? where('status', 'in', REVIEW_STATES) : where('status', '==', reqFilter)
    ]
    const requests = query(collection(db, 'paymentRequests'), ...filters, orderBy('createdAt', 'desc'),
      ...(cursor ? [startAfter(cursor)] : []), limit(PAGE_SIZE + 1))
    readPromoSource(()=>getDocsFromServer(requests)).then(snapshot => {
      if (!active) return
      const page = snapshot.docs.slice(0, PAGE_SIZE)
      setPayReqs(page.map(item => ({ ...item.data(), id: item.id })))
      setNextCursor(snapshot.size > PAGE_SIZE ? page.at(-1) : null)
      setPaymentLoad('ready')
    }).catch(() => {
      if (active) setPaymentLoad('error')
    })
    return () => { active = false }
  }, [reqFilter, cursors, paymentRefresh])

  const refreshPayments = () => setPaymentRefresh(n => n + 1)

  // طلبات الدفع: اللي مستني إجراء مننا الأول، وبعده اللي مستني رد العميل، وبعده الشغل الجاري، وآخر حاجة المغلقة.
  const PAY_RANKS = { pending: 0, processing: 1, needs_info: 2, code_sent: 3, rejected: 4, refunded: 5 }
  const orderedPayReqs = orderByPriority(payReqs, { statusOf: rq => rq.status, ranks: PAY_RANKS })

  const savePricing = async e => {
    e.preventDefault()
    if (pricingLock.current || pricingLoad !== 'ready') return
    const amounts = Object.fromEntries(Object.keys(PLAN_PRICES).map(key => [key, Number(pricing[key])]))
    if (Object.values(amounts).some(value => !Number.isFinite(value) || value <= 0)) { setMsg(at('اكتب أسعار موجبة لكل الباقات.')); return }
    if (pricing.paypalUrl?.trim() && !isValidHttpsUrl(pricing.paypalUrl.trim())) { setMsg(at('رابط PayPal لازم يبدأ بـ HTTPS ويكون رابط صالح.')); return }
    const patch={showPlans:!!pricing.showPlans,instapayEnabled:pricing.instapayEnabled!==false,paypalEnabled:pricing.paypalEnabled!==false,...amounts,instapayHandle:String(pricing.instapayHandle||'').trim(),paypalUrl:String(pricing.paypalUrl||'').trim(),note:String(pricing.note||'').trim()}
    const moved=Object.keys(amounts).some(key=>String(pricingBaseline?.[key]??'')!==String(amounts[key]))
    const reason=String(pricingReason||'').trim()
    if(moved&&reason.length<5){setPricingError(at('تغيير أي سعر محتاج سبب مكتوب (5 حروف على الأقل) — السبب بيتسجل في سجل التدقيق.'));return}
    setPricingError('');setPricingReview({patch,expected:pricingBaseline,reason})
  }
  const confirmPricing=async()=>{
    if(pricingLock.current||!pricingReview||pricingError)return
    pricingLock.current=true;setPricingSaving(true);setMsg('')
    const approved=pricingReview
    try{
      // The price of record is written by the server for the owner only: this document is what a receipt is
      // checked against, and firestore.rules refuses every client write to settings/pricing.
      const tok=await auth.currentUser.getIdToken()
      const res=await fetch(apiUrl('/api/promo'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${tok}`},body:JSON.stringify({action:'admin_update_pricing',patch:approved.patch,expected:approved.expected,reason:approved.reason||''})})
      const data=await res.json().catch(()=>({}))
      if(!res.ok)throw Error(data.error||at('تعذر حفظ إعدادات الأسعار.'))
      setPricingReview(null);setMsg(at('تم حفظ إعدادات الأسعار وطرق الاستلام وسجل التدقيق معًا.'));await load()
    }catch(err){setPricingError(failText(err,at('تعذر حفظ إعدادات الأسعار. جرّب تاني.')))}
    finally{pricingLock.current=false;setPricingSaving(false)}
  }

  const handlePayRequest = async (reqItem, decision, verifiedReference) => {
    if (reviewLock.current) return
    reviewLock.current = true
    setReviewing(reqItem.id)
    setMsg('')
    try {
      const tok = await auth.currentUser.getIdToken()
      const res = await fetch(apiUrl('/api/promo'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ action: decision==='grace'?'admin_grant_renewal_grace':'admin_review_payment', requestId: reqItem.id, decision, verifiedReference, confirmedTransfer:decision!=='reject' })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || at('تعذر حفظ قرار المراجعة'))
      if(data.graceUntil)setMsg(at('مهلة التجديد اتسجلت لحد {date}.',{date:data.graceUntil.slice(0,10)}))
      else setMsg(({ activated: at('تم تفعيل رفيق Pro.'), code_sent: at('تم إرسال كود التفعيل عبر الدعم.'), rejected: at('تم رفض الطلب.') }[data.status] || at('تم حفظ قرار المراجعة.')) + familySyncNotice(data.familySynced, lang))
    } catch (err) {
      setMsg(failText(err,at('قرار المراجعة ما اتسجلش. جرّب تاني.')))
    } finally {
      refreshPayments()
      reviewLock.current = false
      setReviewing('')
    }
  }

  const openReceipt = async item => {
    try {
      let data = item.receiptData
      if (item.hasReceipt) {
        const result = await getDocFromServer(doc(db,'paymentReceipts',item.id))
        data = result.data()?.data || data
      }
      if (isReceiptImage(data)) { setRcZoom(1);setReceiptModal(data);return }
      if (!isReceiptPdf(data)) throw new Error(at('الإيصال غير متاح.'))
      const bytes = Uint8Array.from(atob(data.split(',')[1]), char=>char.charCodeAt(0))
      const url = URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
      const anchor = document.createElement('a')
      anchor.href=url;anchor.download='rafeeq-receipt.pdf';anchor.click()
      setTimeout(()=>URL.revokeObjectURL(url),1000)
    } catch { setMsg(at('الإيصال ما اتحمّلش. راجع الصلاحيات والاتصال وحاول تاني.')) }
  }

  const updatePaymentStatus = async (reqItem, patch) => {
    if (reviewLock.current) return
    const reason = window.prompt(at('سبب تعديل حالة الطلب:'), patch.isTest !== undefined ? at('تصنيف طلب تجريبي/حقيقي') : at('تحديث حالة الدفع'))
    // This runs for every status change, not only a rejection: a refund, an activation and a test flag all asked for
    // «اكتب سبب الرفض», which reads as the wrong instruction on three of the four.
    if (!reason || reason.trim().length < 3) { setMsg(at('اكتب سبب التعديل (3 حروف على الأقل).')); return }
    const expectedPayment=paymentStatusSnapshot(reqItem)
    if(!window.confirm(paymentStatusReview(reqItem,patch,reason.trim(),lang)))return
    reviewLock.current = true
    setReviewing(reqItem.id)
    setMsg('')
    try {
      const tok = await auth.currentUser.getIdToken()
      const res = await fetch(apiUrl('/api/promo'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ action: 'admin_update_payment', requestId: reqItem.id, ...patch, reason: reason.trim(), expectedPayment })
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(serverErrorText(lang, j.code, j.error || at('فشل التحديث')))
      setMsg(at('تم تحديث حالة الطلب بنجاح ✓') + familySyncNotice(j.familySynced, lang))
    } catch (e) {
      setMsg(serverFailureLine(e, at('تحديث حالة الطلب ما تمش. جرّب تاني.'), lang))
    } finally {
      refreshPayments()
      reviewLock.current = false
      setReviewing('')
    }
  }

  const generate = e => {
    e.preventDefault()
    if(promoLock.current||promoReview)return
    try{
      const list=Number(count)===1&&customCode.trim()?[customCode.trim()]:Array.from({length:Math.min(50,Math.max(1,Number(count)||1))},()=>randCode('RFQ'))
      setPromoError('');setPromoReview(promoCreateReview({codes:list,packageName:pkg,durationDays:days,maxUses,expiresAt},Date.now(),lang));setMsg('')
    }catch(err){setMsg(failText(err,at('العملية ما تمتش. جرّب تاني.')))}
  }
  const confirmPromo=async()=>{
    if(promoLock.current||!promoReview||promoError)return
    const approved=promoReview
    promoLock.current=true;setPromoBusy(true)
    try{
      const result=await adminApi('/api/promo',{...approved,ownerConfirmedLong:approved.long===true})
      if(!result.ok)throw Error(serverErrorText(lang, result.code, result.error||at('تعذر تنفيذ العملية.')))
      setPromoReview(null)
      if(approved.action==='admin_create'){setCustomCode('');setMsg(Number.isFinite(result.created)?at('تم إنشاء {n} كود بنجاح.',{n:result.created}):at('تم حفظ قرار المراجعة.'));await load(true)}
      else{setExtendUid('');setMsg(result.expiresAt?at('تم تمديد الاشتراك حتى {date}',{date:dmy(String(result.expiresAt).slice(0,10))}):at('تم حفظ قرار المراجعة.'))}
    }catch(err){setPromoError(failText(err,at('تعذر تأكيد النتيجة.'))+at(' لو الاتصال انقطع، راجع الأكواد أو اشتراك المستخدم قبل إعادة العملية لتجنب التكرار.'))}
    finally{promoLock.current=false;setPromoBusy(false)}
  }

  const toggleFlag = (c,field)=>{
    if(flagLock.current||flagReview)return
    setFlagError('');setFlagReview({code:c.id,field,value:!c[field],expectedFlags:{paused:!!c.paused,revoked:!!c.revoked},packageName:c.packageName||'Rafeeq Pro',durationDays:c.durationDays,maxUses:c.maxUses,usedCount:c.usedCount})
  }
  const confirmFlag=async()=>{
    if(flagLock.current||!flagReview||flagError)return
    const approved=flagReview
    flagLock.current=true;setUpdatingCode(true);setMsg('')
    try{
      const result=await adminApi('/api/promo',{action:'admin_update_code_status',code:approved.code,field:approved.field,value:approved.value,expectedFlags:approved.expectedFlags})
      if(!result.ok)throw Error(result.error||at('تعذر تعديل الكود.'))
      setCodes(rows=>rows.map(row=>row.id===approved.code?{...row,[approved.field]:approved.value}:row));setFlagReview(null);setMsg(at('تم تحديث حالة كود الخصم.'))
    }catch(err){setFlagError(failText(err,at('تعذر تأكيد النتيجة.'))+at(' راجع الحالة الحالية قبل إعادة العملية.'))}
    finally{flagLock.current=false;setUpdatingCode(false)}
  }

  const extendSub=e=>{
    e.preventDefault()
    if(promoLock.current||promoReview)return
    try{setPromoError('');setPromoReview(promoExtendReview(extendUid,extendDays,lang));setMsg('')}catch(err){setMsg(failText(err,at('العملية ما تمتش. جرّب تاني.')))}
  }

  const nq = searchQ.trim().toLowerCase()
  const filteredCodes = codes.filter(c => !nq || `${c.code || ''} ${c.packageName || ''}`.toLowerCase().includes(nq))
  return (
    <div className="space-y-4" dir={adminDir(lang)}>
      <PageHeader title={at('الاشتراكات والمدفوعات')} subtitle={at('راجع طلبات الدفع وأكواد Pro وإعدادات الأسعار.')} />
      <ConfirmModal lang={lang} cancelText={at('إلغاء')} open={!!decision} danger={decision?.value==='reject'} title={at('تأكيد قرار الدفع')}
        confirmText={decision?.value==='reject'?at('تأكيد الرفض'):decision?.value==='grace'?at('منح مهلة مؤقتة'):at('أكدت وصول التحويل')}
        confirmDisabled={!!decision&&decision.value!=='reject'&&!cleanPaymentReference(reviewReference)}
        message={decision?.value==='reject'?<span className="block space-y-2"><span className="block">{at('الطلب هيتسجل كمرفوض.')}</span><span className="block">{decision?.item?.displayName||at('مستخدم')} · <bdi dir="ltr">{decision?.item?.email||at('مش مسجّل')}</bdi></span><span className="block">{decision?.item?.plan||at('مش مسجّلة')} ({decision?.item?.days??at('مش مسجّل')} {at('يوم')}) · {at(paymentAmount(decision?.item))}</span></span>:<span className="block space-y-2">
          <span className="block">{at('تاريخ الطلب:')}<bdi>{paymentDay(decision?.item?.createdAt, lang) || at('مش مسجّل')}</bdi> · {decision?.item?.plan} ({decision?.item?.days} {at('يوم')}) · {at(paymentAmount(decision?.item))}</span>
          <span className="block">{at('الوجهة اللي المستخدم اتبعتلها:')}<bdi dir="ltr">{paymentDestination(decision?.item?.method, pricing)}</bdi></span>
          {decision?.value!=='reject'&&!decision?.item?.hasReceipt&&!isReceiptImage(decision?.item?.receiptData)&&<span className="block font-bold text-amber-800 dark:text-amber-200">{at('الطلب ده من غير إيصال مرفق. هتفعّله على المرجع اللي هتكتبه، والتفعيل هيتسجل كده.')}</span>}
          <span className="block">{at('راجع التحويل الفعلي في حساب الاستلام وطابق المبلغ والعملة. اكتب رقم العملية من حساب الاستلام.')}</span>
          <label className="block">{at('مرجع العملية اللي اتأكدت منها')}<input value={reviewReference} onChange={event=>setReviewReference(event.target.value)} className={inp} dir="ltr" maxLength={80}/></label>
          {!cleanPaymentReference(reviewReference)&&<span className="block text-xs font-bold text-amber-800 dark:text-amber-200">{at('راجع التحويل الفعلي في حساب الاستلام وطابق المبلغ والعملة. اكتب رقم العملية من حساب الاستلام.')}</span>}
        </span>}
        onCancel={()=>setDecision(null)} onConfirm={()=>{const {item,value}=decision;setDecision(null);handlePayRequest(item,value,reviewReference)}}/>
      {msg && <p role="status" className="rounded-xl bg-mint/40 px-3 py-2 text-xs font-bold text-navy dark:bg-emerald/20 dark:text-mint">{msg}</p>}

      <div className={card + ' space-y-3'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">{at('طلبات الدفع والتفعيل')}</h2>
          <div className="flex flex-wrap gap-1">
            {PAYMENT_TABS.map(([k, l]) => (
              <button key={k} type="button" onClick={() => { if(k!==reqFilter){setPaymentLoad('loading');setCursors([]);setReqFilter(k)} }} aria-pressed={reqFilter === k} className={'min-h-11 sm:min-h-9 rounded-lg px-2.5 py-1 text-xs font-bold ' + (reqFilter === k ? 'bg-nile text-white dark:bg-brand' : 'bg-slate-100 dark:bg-night')}>{at(l)}</button>
            ))}
          </div>
        </div>
        {paymentLoad === 'ready' && orderedPayReqs.map(rq => (
          <div key={rq.id} className="rounded-xl border border-slate-200 p-3 text-xs space-y-2 dark:border-night-line dark:bg-night">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-extrabold text-brand">{at('طلب')} {rq.requestId || rq.id}</span>
                {' · '}
                <span className="font-bold">{rq.displayName || at('مستخدم')}</span>
                {rq.username && <span className="ms-1 text-slate-400" dir="ltr">@{rq.username}</span>}
              </div>
              <span className={'rounded-full px-2.5 py-0.5 text-xs font-bold ' + (rq.delivered ? 'bg-emerald/15 text-brand' : rq.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-900')}>
                {rq.status === 'refunded' ? at('مسترد') : rq.delivered ? (rq.status === 'code_sent' ? at('تم إرسال الكود ({code}) ✓',{code:rq.sentCode||at('مش مسجّل')}) : at('تم التفعيل ✓')) : rq.status === 'rejected' ? at('مرفوض') : rq.status==='needs_info'?at('مطلوب استكمال'):rq.status==='processing'?at('قيد المراجعة'):['pending','activated','code_sent'].includes(rq.status||'pending')?at('جديد'):at('حالة غير معروفة')}{rq.isTest?at(' (تجريبي)'):''}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <bdi dir="ltr">{rq.email||at('مش مسجّل')}</bdi>{at('· معرّف الحساب:')}<bdi dir="ltr">{rq.uid || at('مش مسجّل')}</bdi> · {rq.plan||at('مش مسجّلة')} ({rq.days??at('مش مسجّل')} {at('يوم')}) · {rq.method||at('مش مسجّلة')} ({at(paymentAmount(rq))})
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{at('تاريخ إرسال الإثبات:')}<bdi>{paymentDay(rq.createdAt, lang) || at('مش مسجّل')}</bdi></p>
            {(rq.handledBy || rq.reviewedBy) && <p className="text-xs text-slate-500 dark:text-slate-400">{at('آخر قرار من:')}<bdi dir="ltr">{rq.handledBy || rq.reviewedBy}</bdi>{paymentDay(rq.handledAt || rq.reviewedAt, lang) ? <> · <bdi>{paymentDay(rq.handledAt || rq.reviewedAt, lang)}</bdi></> : null}</p>}
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 p-2 sm:col-span-2 dark:border-night-line">
                <p className="text-xs font-bold">{at('إيصال التحويل')}</p>
                {isReceiptImage(rq.receiptData)
                  ? <button type="button" onClick={()=>openReceipt(rq)} className="mt-1 block w-full min-h-11 sm:min-h-0 min-w-11 sm:min-w-0" aria-label={at('عرض إيصال التحويل بالحجم الكامل')}>
                      <img src={rq.receiptData} alt={at('إيصال التحويل')} className="max-h-72 w-full rounded-lg border object-contain"/>
                    </button>
                  : requestHasReceipt(rq)
                    ? <div className="mt-1"><Button onClick={()=>openReceipt(rq)}>{at('اعرض الإيصال بالحجم الكامل')}{isReceiptPdf(rq.receiptData) ? at(' أو نزّل PDF') : ''}</Button></div>
                    : <p role="note" className="mt-1 text-xs font-bold text-amber-800 dark:text-amber-200">{at('مفيش إيصال مرفق على الطلب ده — مينفعش يتفعّل من غيره.')}</p>}
              </div>
              <div className="space-y-1 rounded-xl border border-slate-200 p-2 dark:border-night-line">
                <p className="text-xs"><span className="text-slate-500 dark:text-slate-400">{at('المبلغ:')}</span><bdi className="font-extrabold">{at(paymentAmount(rq))}</bdi></p>
                <p className="text-xs"><span className="text-slate-500 dark:text-slate-400">{at('طريقة الدفع:')}</span><bdi className="font-extrabold">{rq.method || at('مش مسجّلة')}</bdi></p>
                <p className="text-xs"><span className="text-slate-500 dark:text-slate-400">{at('الباقة:')}</span>{rq.plan||at('مش مسجّلة')} ({rq.days??at('مش مسجّل')} {at('يوم')})</p>
                {rq.payerAccount && <p className="text-xs"><span className="text-slate-500 dark:text-slate-400">{at('الحساب المحوّل منه:')}</span><bdi className="font-bold">{rq.payerAccount}</bdi></p>}
              </div>
            </div>
            {rq.renewalGraceUntil&&<p>{at('مهلة التجديد لحد')} <bdi>{dayText(rq.renewalGraceUntil)||at('مش مسجّل')}</bdi></p>}
            {(rq.replies||[]).map(reply=><div key={reply.id} className="rounded-lg border border-line p-2 dark:border-night-line">
              <p className="whitespace-pre-wrap break-words">{reply.text}</p>
              {reply.attachmentId&&<Button onClick={()=>openReceipt({id:reply.attachmentId,hasReceipt:true})}>{at('فتح إثبات الاستكمال')}</Button>}
            </div>)}
            {(!canApprove||rq.isTest||rq.status==='needs_info')&&!rq.delivered&&REVIEW_STATES.includes(rq.status||'pending')&&<p role="note" className="text-xs font-bold text-amber-800 dark:text-amber-200">{rq.isTest?at('تمييز كتجريبي'):rq.status==='needs_info'?at('مطلوب استكمال'):at('الحساب معندوش صلاحية للمصدر ده')}</p>}
            <div className="flex flex-wrap gap-1.5">
              {!rq.delivered && REVIEW_STATES.includes(rq.status || 'pending') && <>
              <button type="button" disabled={!!reviewing || rq.isTest || !canApprove || rq.status==='needs_info' || !requestHasReceipt(rq)} title={requestHasReceipt(rq)?undefined:at('الطلب من غير إيصال — التفعيل مقفول لحد ما يوصل')} onClick={() => {setReviewReference('');setDecision({ item: rq, value: 'activate' })}} className="min-h-11 sm:min-h-9 rounded-lg bg-brand px-3 py-1.5 font-bold text-white">{at('تفعيل Pro مباشرة')}</button>
              <button type="button" disabled={!!reviewing || rq.isTest || !canApprove || rq.status==='needs_info' || !requestHasReceipt(rq)} title={requestHasReceipt(rq)?undefined:at('الطلب من غير إيصال — التفعيل مقفول لحد ما يوصل')} onClick={() => {setReviewReference('');setDecision({ item: rq, value: 'send_code' })}} className="min-h-11 sm:min-h-9 rounded-lg border border-line bg-white px-3 py-1.5 font-bold text-nile dark:border-night-line dark:bg-night-2 dark:text-slate-200">{at('توليد وإرسال كود')}</button>
              <button type="button" disabled={!!reviewing} onClick={() => setDecision({ item: rq, value: 'reject' })} className="min-h-11 sm:min-h-9 rounded-lg border border-red-200 bg-white px-3 py-1.5 font-bold text-red-700 dark:border-red-900 dark:bg-night-2 dark:text-red-300">{at('رفض')}</button>
              {canApprove&&!rq.isTest&&!rq.renewalGraceUntil&&<Button disabled={!!reviewing} onClick={()=>{setReviewReference('');setDecision({item:rq,value:'grace'})}}>{at('منح مهلة تجديد بعد مراجعة التحويل')}</Button>}
              {rq.status==='pending'&&<Button disabled={!!reviewing} onClick={()=>updatePaymentStatus(rq,{status:'processing'})}>{at('بدء المراجعة')}</Button>}
              {rq.status!=='needs_info'&&<Button disabled={!!reviewing} onClick={()=>updatePaymentStatus(rq,{status:'needs_info'})}>{at('اطلب استكمال')}</Button>}
              {rq.status==='needs_info'&&<Button disabled={!!reviewing} onClick={()=>updatePaymentStatus(rq,{status:'processing'})}>{at('رجّع للمراجعة')}</Button>}
              </>}
                    {rq.status !== 'refunded' && (rq.delivered||['activated','code_sent'].includes(rq.status)) && <button type="button" disabled={!!reviewing || !canApprove} title={canApprove ? undefined : at('سحب الاشتراك أو تفعيله محتاج المالك')} onClick={() => updatePaymentStatus(rq, { status: 'refunded' })} className="min-h-11 sm:min-h-9 rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">{at('سجّل إن المبلغ اترجع')}</button>}
                    {rq.status === 'refunded' && rq.refundRevokedDays !== undefined && <button type="button" disabled={!!reviewing || !canApprove} title={canApprove ? undefined : at('سحب الاشتراك أو تفعيله محتاج المالك')} onClick={() => updatePaymentStatus(rq, { status: 'activated', undoRefund: true })} className="min-h-11 sm:min-h-9 rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">{at('تراجع عن الاسترداد')}</button>}
                    <button type="button" disabled={!!reviewing || !canApprove} title={canApprove ? undefined : at('تحويل الطلب بين تجريبي وحقيقي محتاج المالك')} onClick={() => updatePaymentStatus(rq, { isTest: !rq.isTest })} className="min-h-11 sm:min-h-9 rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">{rq.isTest ? at('تحويل لحقيقي') : at('تمييز كتجريبي')}</button>
            </div>
          </div>
        ))}
        {paymentLoad === 'loading' && <p role="status" className="text-sm">{at('جاري تحميل طلبات الدفع…')}</p>}
        {paymentLoad === 'error' && <p role="alert" className="text-sm">{at('طلبات الدفع ما اتحمّلتش.')}<button type="button" onClick={refreshPayments} className="inline-flex min-h-11 items-center px-2 font-bold underline sm:min-h-9">{at('جرّب تاني')}</button></p>}
        {paymentLoad === 'ready' && payReqs.length === 0 && <p className="text-sm">{at('مفيش طلبات دفع في تبويب {tab}.',{tab:at((PAYMENT_TABS.find(([key]) => key === reqFilter) || [null, 'الكل'])[1])})}</p>}
        {paymentLoad === 'ready' && orderedPayReqs.length > 0 && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{orderLine({ page: cursors.length + 1, count: orderedPayReqs.length, more: !!nextCursor, lang })}</p>}
        {paymentLoad === 'ready' && (cursors.length > 0 || nextCursor) && <div className="flex items-center justify-between gap-3 text-sm">
          <button type="button" disabled={!cursors.length} className="inline-flex min-h-11 items-center px-3 font-bold text-brand disabled:text-slate-400 dark:disabled:text-slate-500 disabled:opacity-100 disabled:cursor-not-allowed sm:min-h-9" onClick={() => {setPaymentLoad('loading');setCursors(value => value.slice(0, -1))}}>{at('السابق')}</button>
          <span>{at('صفحة')} {cursors.length + 1}</span>
          <button type="button" disabled={!nextCursor} className="inline-flex min-h-11 items-center px-3 font-bold text-brand disabled:text-slate-400 dark:disabled:text-slate-500 disabled:opacity-100 disabled:cursor-not-allowed sm:min-h-9" onClick={() => {setPaymentLoad('loading');setCursors(value => [...value, nextCursor])}}>{at('التالي')}</button>
        </div>}
      </div>

      {managePricing && <>
      {!canManagePricing&&<p className={card + ' text-xs font-bold'}>{at('الأسعار وطرق الاستلام بيعدّلها المالك بس، لأن نفس الرقم بيتحاسب عليه إيصال الدفع. المعروض هنا للقراءة.')}</p>}
      {canManagePricing && <form onSubmit={savePricing} className={card + ' space-y-3'}><fieldset disabled={pricingSaving||!!pricingReview||pricingLoad!=='ready'} className="min-w-0 space-y-3">
        <h2 className="font-bold">{at('خطط الأسعار وإيميلات الاستلام (InstaPay & PayPal)')}</h2>
        <div className="rf-toggle-row flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <label className="flex min-h-11 items-center gap-2 rounded-xl bg-paper px-3 py-1.5 font-bold dark:bg-night sm:min-h-9">
            <input type="checkbox" className="accent-brand" checked={!!pricing.showPlans} onChange={e => setPricing(p => ({ ...p, showPlans: e.target.checked }))} />
            {at('إظهار الأسعار وطرق الدفع للمستخدمين')}
          </label>
          {[['instapayEnabled','InstaPay'],['paypalEnabled','PayPal']].map(([key,label])=><label key={key} className="flex min-h-11 items-center gap-2 accent-brand sm:min-h-9"><input type="checkbox" checked={pricing[key]!==false} onChange={event=>setPricing(value=>({...value,[key]:event.target.checked}))}/> {at('إظهار')} {label}</label>)}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Button size="sm" type="button" onClick={() => setPricing(p => ({ ...p, ...PLAN_PRICES }))}>{at('حط الأسعار المتفق عليها')}</Button>
          <span className="text-slate-500 dark:text-slate-400">{at('InstaPay: {m} / {q} / {y} ج.م · PayPal: ${mu} / ${qu} / ${yu} — وبعدها راجع واحفظ، الحفظ هو اللي بيكتب الأسعار.',{m:PLAN_PRICES.monthlyEgp,q:PLAN_PRICES.quarterlyEgp,y:PLAN_PRICES.yearlyEgp,mu:PLAN_PRICES.monthlyUsd,qu:PLAN_PRICES.quarterlyUsd,yu:PLAN_PRICES.yearlyUsd})}</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{at('أسعار Google Play في مصر (تتظبط من Play Console): شهري {m} ج.م · 3 شهور {q} ج.م · سنوي {y} ج.م',{m:PLAY_PLAN_PRICES.monthlyEgp,q:PLAY_PLAN_PRICES.quarterlyEgp,y:PLAY_PLAN_PRICES.yearlyEgp})}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          <div><label className={lbl}>{at('شهري InstaPay (ج.م)')}</label><input className={inp} type="number" step="0.01" aria-label={at('شهري InstaPay')} required min="0.01" placeholder="0.00" value={pricing.monthlyEgp} onChange={e => setPricing(p => ({ ...p, monthlyEgp: e.target.value }))} /></div>
          <div><label className={lbl}>{at('3 شهور InstaPay (ج.م)')}</label><input className={inp} type="number" step="0.01" aria-label={at('ثلاث شهور InstaPay')} required min="0.01" placeholder="0.00" value={pricing.quarterlyEgp} onChange={e => setPricing(p => ({ ...p, quarterlyEgp: e.target.value }))} /></div>
          <div><label className={lbl}>{at('سنوي InstaPay (ج.م)')}</label><input className={inp} type="number" step="0.01" aria-label={at('سنوي InstaPay')} required min="0.01" placeholder="0.00" value={pricing.yearlyEgp} onChange={e => setPricing(p => ({ ...p, yearlyEgp: e.target.value }))} /></div>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <div><label className={lbl}>{at('شهري PayPal ($)')}</label><input className={inp} type="number" step="0.01" aria-label={at('شهري PayPal')} required min="0.01" placeholder="0.00" value={pricing.monthlyUsd} onChange={e => setPricing(p => ({ ...p, monthlyUsd: e.target.value }))} /></div>
          <div><label className={lbl}>{at('3 شهور PayPal ($)')}</label><input className={inp} type="number" step="0.01" aria-label={at('ثلاث شهور PayPal')} required min="0.01" placeholder="0.00" value={pricing.quarterlyUsd} onChange={e => setPricing(p => ({ ...p, quarterlyUsd: e.target.value }))} /></div>
          <div><label className={lbl}>{at('سنوي PayPal ($)')}</label><input className={inp} type="number" step="0.01" aria-label={at('سنوي PayPal')} required min="0.01" placeholder="0.00" value={pricing.yearlyUsd} onChange={e => setPricing(p => ({ ...p, yearlyUsd: e.target.value }))} /></div>
        </div>
        {(() => {
          const warnings = priceSanityWarnings(pricing, lang)
          if (!warnings.length) return null
          return <ul role="alert" data-testid="price-sanity" className="space-y-1 rounded-xl border border-amber-300 bg-amber-50 p-2 text-xs font-bold leading-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            {warnings.map(w => <li key={w}>{w}</li>)}
            <li className="font-normal">{at('ده تحذير مش منع: الأسعار بتتحفظ زي ما هي، بس راجعها قبل ما تنشر.')}</li>
          </ul>
        })()}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div><label className={lbl}>{at('رابط / حساب InstaPay')}</label><input aria-label={at('رابط / حساب InstaPay')} className={inp} dir="ltr" value={pricing.instapayHandle} onChange={e => setPricing(p => ({ ...p, instapayHandle: e.target.value }))} /><p className="rf-dest mt-1 text-xs text-slate-500 dark:text-slate-400" title={paymentDestination('InstaPay', pricing)}>{at('الوجهة الفعلية للمستخدم:')}<bdi dir="ltr">{paymentDestination('InstaPay', pricing)}</bdi></p></div>
          <div><label className={lbl}>{at('رابط PayPal للدفع بالدولار')}</label><input aria-label={at('رابط PayPal للدفع بالدولار')} className={inp} dir="ltr" value={pricing.paypalUrl} onChange={e => setPricing(p => ({ ...p, paypalUrl: e.target.value }))} placeholder="https://paypal.me/..." /><p className="rf-dest mt-1 text-xs text-slate-500 dark:text-slate-400" title={paymentDestination('PayPal', pricing)}>{at('الوجهة الفعلية للمستخدم:')}<bdi dir="ltr">{paymentDestination('PayPal', pricing)}</bdi></p></div>
        </div>
        <div><label className={lbl}>{at('تعليمات الدفع للمستخدم')}</label><input aria-label={at('تعليمات الدفع للمستخدم')} className={inp} value={pricing.note} onChange={e => setPricing(p => ({ ...p, note: e.target.value }))} /></div>
        <div><label className={lbl}>{at('سبب التغيير (بيتسجل في سجل التدقيق)')}</label><input aria-label={at('سبب التغيير (بيتسجل في سجل التدقيق)')} className={inp} value={pricingReason} maxLength={300} onChange={e=>setPricingReason(e.target.value)} placeholder={at('مثال: تصحيح قص — المخزّن 89، المعتمد 89.99')} /></div>
        {/* The refusal used to go only into the confirmation modal, which is not open yet when the form itself is
            refused: the save did nothing and said nothing. */}
        {pricingError&&!pricingReview&&<p role="alert" className="text-sm font-bold text-rose-700 dark:text-rose-300">{pricingError}</p>}
        <Button type="submit" variant="primary" disabled={pricingSaving||pricingLoad!=='ready'}>{pricingSaving?at('جاري الحفظ…'):at('مراجعة إعدادات الأسعار')}</Button>
        {pricingLoad==='loading'&&<p role="status" className="text-sm">{at('جاري تحميل إعدادات الأسعار…')}</p>}
        {pricingLoad==='error'&&<p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{at('إعدادات الأسعار ما اتحمّلتش.')}<Button size="sm" onClick={reloadPricing}>{at('حاول تاني')}</Button></p>}
      </fieldset><Button disabled={pricingSaving||!!pricingReview||pricingLoad==='loading'} onClick={reloadPricing}>{at('تحديث إعدادات الأسعار من الخادم')}</Button></form>}
      <ConfirmModal lang={lang} cancelText={at('إلغاء')} open={!!pricingReview} title={at('مراجعة الأسعار وطرق الاستلام')} confirmText={at('تأكيد حفظ إعدادات الأسعار')} confirmDisabled={pricingSaving||!!pricingError} cancelDisabled={pricingSaving} error={pricingError} onCancel={()=>{if(!pricingSaving)setPricingReview(null)}} onConfirm={confirmPricing} message={<span className="block max-h-[50dvh] space-y-2 overflow-y-auto break-words"><span className="block">{at('تغيير الأسعار وحسابات الاستلام يؤثر على المستخدمين. راجع الوجهات والأرقام قبل التأكيد.')}</span>{pricingReview&&Object.entries(pricingReview.patch).map(([key,value])=><span key={key} className="block border-t pt-1"><b>{({showPlans:at('إظهار الخطط'),instapayEnabled:at('InstaPay مفعّل'),paypalEnabled:at('PayPal مفعّل'),monthlyEgp:at('شهري ج.م'),quarterlyEgp:at('3 شهور ج.م'),yearlyEgp:at('سنوي ج.م'),monthlyUsd:at('شهري دولار'),quarterlyUsd:at('3 شهور دولار'),yearlyUsd:at('سنوي دولار'),instapayHandle:at('حساب InstaPay'),paypalUrl:at('رابط PayPal'),note:at('تعليمات الدفع')})[key]||key}</b><span className="block">{at('قبل:')}<bdi>{typeof pricingReview.expected?.[key]==='boolean'?(pricingReview.expected[key]?at('نعم'):at('لا')):String(pricingReview.expected?.[key]??at('غير مسجل'))}</bdi></span><span className="block">{at('بعد:')}<bdi>{typeof value==='boolean'?(value?at('نعم'):at('لا')):String(value)}</bdi></span></span>)}<span className="block">{at('أي تغيير متزامن يوقف الحفظ، والإلغاء يحافظ على المسودة.')}</span></span>}/>

      <ConfirmModal lang={lang} cancelText={at('إلغاء')} open={!!flagReview} danger={flagReview?.value===true} title={at('مراجعة تغيير حالة الكود')} confirmText={at('تأكيد تغيير الحالة')} confirmDisabled={updatingCode||!!flagError} cancelDisabled={updatingCode} error={flagError} onCancel={()=>{if(!updatingCode)setFlagReview(null)}} onConfirm={confirmFlag} message={<span className="block space-y-2 break-words"><bdi className="block font-bold">{flagReview?.code}</bdi><span className="block">{at('الباقة: {name}. المدة: {days} يوم.',{name:at(displayPackageName(flagReview?.packageName)),days:flagReview?.durationDays??at('مش مسجّل')})}</span><span className="block">{at('الاستخدامات: {used} من {max}',{used:flagReview?.usedCount??at('مش مسجّل'),max:flagReview?.maxUses??at('مش مسجّل')})}</span><span className="block">{at('الحالة المعروضة: {state}',{state:flagReview?.expectedFlags.revoked?at('ملغي'):flagReview?.expectedFlags.paused?at('موقوف مؤقتًا'):at('متاح')})}</span><span className="block font-bold">{at('الإجراء: {action}',{action:flagReview?.field==='revoked'?(flagReview?.value?at('إلغاء الكود'):at('التراجع عن إلغاء الكود')):(flagReview?.value?at('إيقاف مؤقت'):at('إعادة التشغيل'))})}</span><span className="block">{at('لو الحالة اتغيّرت بعد عرضها، العملية هتتوقف. الإلغاء لا يغيّر الكود.')}</span></span>}/>
      {!canApprove&&<p className="rounded-xl bg-paper p-3 text-xs font-bold dark:bg-night">{at('إنشاء أكواد البرومو وتمديد Pro للمالك بس. الأكواد وسجل التفعيلات تحت للقراءة.')}</p>}
      {canApprove&&<>
      <form onSubmit={generate} className={card + ' space-y-3'}><fieldset disabled={promoBusy||!!promoReview} className="min-w-0 space-y-3">
        <h2 className="font-bold">{at('توليد أكواد البرومو والاشتراكات')}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div><label className={lbl}>{at('اسم الباقة')}</label><input aria-label={at('اسم الباقة')} className={inp} value={pkg} onChange={e => setPkg(e.target.value)} placeholder="Rafeeq Pro" /></div>
          <div><label className={lbl}>{at('مدة الاشتراك (أيام)')}</label><input aria-label={at('مدة الاشتراك (أيام)')} className={inp} type="number" min="1" value={days} onChange={e => setDays(e.target.value)} /></div>
          <div><label className={lbl}>{at('أقصى عدد استخدامات')}</label><input aria-label={at('أقصى عدد استخدامات')} className={inp} type="number" min="1" value={maxUses} onChange={e => setMaxUses(e.target.value)} /></div>
          <div><label className={lbl}>{at('عدد الأكواد (1-50)')}</label><input aria-label={at('عدد الأكواد (1-50)')} className={inp} type="number" min="1" max="50" value={count} onChange={e => setCount(Number(e.target.value))} /></div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {count === 1 && <div><label className={lbl}>{at('كود مخصص (اختياري — مثل WELCOME7)')}</label><input aria-label={at('كود مخصص (اختياري — مثل WELCOME7)')} className={inp} dir="ltr" value={customCode} onChange={e => setCustomCode(e.target.value)} placeholder={at('اتركه فارغاً للتوليد التلقائي')} /></div>}
          <div><label className={lbl}>{at('تاريخ انتهاء صلاحية الكود (اختياري)')}</label><DateInput lang={lang} ariaLabel={at('التاريخ')} className={inp}  value={expiresAt} onChange={e => setExpiresAt(e.target.value)} /></div>
        </div>
        <button type="submit" className="min-h-11 rounded-xl bg-brand px-5 py-2 text-sm font-bold text-white sm:min-h-9">{at('مراجعة إنشاء الأكواد')}</button>
      </fieldset></form>

      <form onSubmit={extendSub} className={card + ' space-y-2'}><fieldset disabled={promoBusy||!!promoReview} className="min-w-0 space-y-2">
        <h3 className="text-sm font-bold">{at('تفعيل / تمديد اشتراك مستخدم')}</h3>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[200px]"><label className={lbl}>{at('معرّف المستخدم')}</label><input aria-label={at('معرّف المستخدم')} className={inp} dir="ltr" value={extendUid} onChange={e => setExtendUid(e.target.value)} placeholder={at('معرّف المستخدم من شاشة المستخدمين')} /></div>
          <div className="w-28"><label className={lbl}>{at('أيام إضافية')}</label><input aria-label={at('أيام إضافية')} className={inp} type="number" min="1" value={extendDays} onChange={e => setExtendDays(e.target.value)} /></div>
          <button type="submit" className="min-h-11 rounded-xl bg-nile px-4 py-2.5 text-xs font-bold text-white sm:min-h-9 dark:bg-brand">{at('مراجعة التمديد')}</button>
        </div>
      </fieldset></form>
      </>}
      <ConfirmModal lang={lang} cancelText={at('إلغاء')} open={!!promoReview} title={promoReview?.action==='admin_create'?at('مراجعة إنشاء أكواد Pro'):at('مراجعة تمديد اشتراك')} confirmText={at('تأكيد العملية')} confirmDisabled={promoBusy||!!promoError} cancelDisabled={promoBusy} error={promoError} onCancel={()=>{if(!promoBusy)setPromoReview(null)}} onConfirm={confirmPromo} message={<span className="block max-h-[45dvh] overflow-auto break-words space-y-2">{promoReview?.action==='admin_create'?<><span className="block">{at('الباقة:')} {at(displayPackageName(promoReview.packageName))}</span><span className="block">{at('المدة: {days} يوم. الاستخدامات لكل كود: {uses}. العدد: {count}',{days:promoReview.durationDays,uses:promoReview.maxUses,count:promoReview.codes.length})}</span><span className="block">{at('تنتهي الصلاحية: {date}',{date:promoReview.expiresAt||at('بدون تاريخ انتهاء')})}</span><bdi className="block whitespace-pre-wrap">{promoReview.codes.join('\n')}</bdi></>:<><span className="block">{at('رقم الحساب المستهدف:')}<bdi>{promoReview?.uid}</bdi></span><span className="block">{at('إضافة {days} يوم Pro. راجع UID من ملف المستخدم قبل التأكيد. التاريخ النهائي يحسبه الخادم من الاشتراك الحالي.',{days:promoReview?.addDays})}</span></>}{promoReview?.long&&<span className="block font-bold">{at('المدة أطول من 90 يوم. التأكيد ده موافقة المالك الصريحة على المدة دي.')}</span>}<span className="block">{at('لا يتم خصم أو تحويل مال. التأكيد يغيّر صلاحيات Pro أو ينشئ أكواد تمنحها. الإلغاء لا ينفّذ العملية.')}</span></span>}/>

      {canReadCodes&&<>
      <div className={card + ' space-y-2.5'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold">{at('الأكواد المطابقة في السجلات المحمّلة')} ({codesLoad==='ready'?filteredCodes.length:codesLoad==='error'?at('ما اتقرأتش'):at('بتتحمّل…')})</h3><Button disabled={inventoryScopeBusy||updatingCode||promoBusy||!!flagReview||!!promoReview||codesLoad==='loading'} onClick={()=>load(true)}>{at('تحديث الأكواد والتفعيلات')}</Button>
          <div className="flex flex-wrap gap-2">
            <input aria-label={at('بحث بالكود أو الباقة...')} dir="auto" className={inp + ' max-w-xs'} placeholder={at('بحث بالكود أو الباقة...')} value={searchQ} onChange={e => setSearchQ(e.target.value)} />
            <button type="button" disabled={codesLoad!=='ready'||!filteredCodes.length||updatingCode||promoBusy||!!flagReview||!!promoReview} onClick={() => exportPromoCodesCsv(filteredCodes)} title={!filteredCodes.length?at('لا توجد أكواد مطابقة.'):undefined} className="min-h-11 shrink-0 rounded-xl border border-line bg-white px-3 py-2 text-xs font-bold text-nile disabled:bg-slate-100 disabled:text-slate-500 disabled:opacity-100 disabled:cursor-not-allowed dark:border-night-line dark:bg-night-2 dark:text-slate-200 dark:disabled:bg-night dark:disabled:text-slate-400 sm:min-h-9">{at('تصدير Excel / CSV')}</button>
          </div>
        </div>
        <label className="block text-xs font-bold">{at('نطاق مخزون الأكواد والتفعيلات')}<select aria-label={at('نطاق مخزون الأكواد والتفعيلات')} className={inp} value={inventoryScope} disabled={inventoryScopeBusy||promoBusy||updatingCode||!!flagReview||!!promoReview||codesLoad==='loading'||redemptionsLoad==='loading'||codesMore==='loading'||redemptionsMore==='loading'} onChange={e=>resetInventoryScope(e.target.value)}><option value="dated">{at('المؤرخ بالأحدث')}</option><option value="all">{at('كل السجلات بالهوية، يشمل بدون تاريخ')}</option></select></label>
        {inventoryScopeBusy&&<p role="status" className="text-xs">{at('جاري التحميل…')}</p>}
        {inventoryScopeError&&<p role="alert" className="text-xs text-rose-600">{inventoryScopeError}</p>}
        <p className="text-xs text-slate-500" title={inventoryScope==='all'?at('ترتيب الهوية، مش ترتيب زمني. يشمل الأكواد والتفعيلات بدون تاريخ. 80 كود و 40 تفعيل في الدفعة.'):at('نطاق السجلات المؤرخة فقط. 80 كود و 40 تفعيل في الدفعة.')}>{inventoryScope==='all'?at('كل السجلات بترتيب الهوية.'):at('السجلات المؤرخة بس.')}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400" title={at('البحث والتصدير في المحمّل فقط. {dated}لإدارة اشتراك مستخدم، افتح ملفه من قسم المستخدمين.',{dated:inventoryScope==='dated'?at('الأكواد بلا تاريخ إنشاء لا تظهر في الترتيب ده. '):''})}>{at('المعروض أكواد محمّلة، مش إحصاء لكل الأكواد. إلغاء الكود بيوقف استخدامه من دلوقتي.')}</p>
        {filteredCodes.map(c => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5 text-xs dark:border-night-line dark:bg-night">
            <div>
              <span className="font-bold" dir="ltr">{c.code}</span>
              <span className="ms-2 text-slate-500 dark:text-slate-400">{at(displayPackageName(c.packageName))} · {c.durationDays??at('مش مسجّل')} {at('يوم')} · {at('استخدام')} {usageText(c, lang)}</span>
              <p className="mt-1 font-bold">{at('الحالة:')} {at(promoAvailability(c).label)}</p>
              <p className="mt-1 break-all text-slate-500 dark:text-slate-400">{at('بداية الاستخدام:')}<bdi>{dayText(c.startsAt) || at('من غير موعد بداية')}</bdi>{at('· آخر صلاحية:')}<bdi>{dayText(c.expiresAt) || at('من غير تاريخ انتهاء')}</bdi></p>
            </div>
            <div className="flex gap-1.5">
              {/* One state, one action: a cancelled code can only be reversed, so it does not also offer pause. */}
              {/* Pausing or cancelling a code is the owner's decision on the server, so the screen shows the two buttons
                  to the owner only: a button that answers 403 is a button that lied (promo review, item 3, 24 Dec 2026). */}
              {canApprove&&!c.revoked&&<button type="button" disabled={inventoryScopeBusy || updatingCode || codesMore==='loading' || codesLoad!=='ready'} onClick={() => toggleFlag(c, 'paused')} className="min-h-11 sm:min-h-9 rounded-lg bg-slate-100 px-2.5 py-1 font-bold disabled:text-slate-500 disabled:opacity-100 disabled:cursor-not-allowed dark:bg-night-2 dark:text-line dark:disabled:text-slate-400">{c.paused ? at('تشغيل') : at('إيقاف مؤقت')}</button>}
              {canApprove&&<button type="button" disabled={inventoryScopeBusy || updatingCode || codesMore==='loading' || codesLoad!=='ready'} onClick={() => toggleFlag(c, 'revoked')} className="min-h-11 sm:min-h-9 rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700 disabled:bg-slate-100 disabled:text-slate-500 disabled:opacity-100 disabled:cursor-not-allowed dark:bg-red-950/40 dark:text-red-300 dark:disabled:bg-night dark:disabled:text-slate-400">{c.revoked ? at('التراجع عن إلغاء الكود') : at('إلغاء الكود')}</button>}
            </div>
          </div>
        ))}
        {codesLoad==='loading'&&<p role="status">{at('جاري تحميل أحدث 80 كود…')}</p>}
        {codesLoad==='error'&&<p role="alert">{at('قائمة الأكواد ما اتحمّلتش، ده مش معناه مفيش أكواد.')}<button type="button" className="inline-flex min-h-11 items-center px-2 underline sm:min-h-9" onClick={()=>load(true)}>{at('إعادة المحاولة')}</button></p>}
        {codesCursor&&<Button disabled={promoBusy||updatingCode||!!flagReview||!!promoReview||codesMore==='loading'||redemptionsMore==='loading'||codesLoad!=='ready'} onClick={()=>moreInventory('codes')}>{codesMore==='loading'?at('جاري تحميل أكواد أقدم…'):codesMore==='error'?at('إعادة تحميل أكواد أقدم'):at('تحميل أكواد أقدم')}</Button>}
        {codesMore==='error'&&<p role="alert">{at('الصفحة التالية من الأكواد ما اتحمّلتش. السجلات المحمّلة محفوظة.')}</p>}
        {codesLoad==='ready'&&!filteredCodes.length && <p className="text-xs text-slate-500 dark:text-slate-400">{at('لا توجد أكواد مطابقة.')}{searchQ.trim()?'':' '+at('المعروض أكواد محمّلة، مش إحصاء لكل الأكواد. إلغاء الكود بيوقف استخدامه من دلوقتي.')}</p>}
      </div>

      <div className={card + ' space-y-2'}>
        <h3 className="text-sm font-bold">{at('التفعيلات المحمّلة')} ({redemptionsLoad==='ready'?at('{n} سجل',{n:redemptions.length}):redemptionsLoad==='error'?at('ما اتقرأتش'):at('بتتحمّل…')})</h3>
        {redemptions.map(r => (
          <div key={r.id} className="flex flex-wrap justify-between gap-x-3 gap-y-1 rounded-xl border border-slate-200 p-2 text-xs dark:border-night-line dark:bg-night">
            <span className="min-w-0 break-all"><bdi dir="ltr">{r.code}</bdi> · {r.email ? <bdi dir="ltr">{r.email}</bdi> : <>{at('معرّف الحساب:')}<bdi dir="ltr">{r.uid || at('مش مسجّل')}</bdi></>}</span>
            <span className="text-slate-500 dark:text-slate-400"><bdi>{dayText(r.redeemedAt?.toDate?.()?.toISOString()||r.redeemedAt)||at('من غير تاريخ تفعيل')}</bdi></span>
          </div>
        ))}
        {redemptionsLoad==='loading'&&<p role="status">{at('جاري تحميل أحدث التفعيلات…')}</p>}
        {redemptionsLoad==='error'&&<p role="alert">{at('سجل التفعيلات ما اتحمّلش، مش صفر.')}<button type="button" className="inline-flex min-h-11 items-center px-2 underline sm:min-h-9" onClick={()=>load(true)}>{at('إعادة المحاولة')}</button></p>}
        {redemptionsCursor&&<Button disabled={promoBusy||updatingCode||!!flagReview||!!promoReview||redemptionsMore==='loading'||codesMore==='loading'||redemptionsLoad!=='ready'} onClick={()=>moreInventory('redemptions')}>{redemptionsMore==='loading'?at('جاري تحميل تفعيلات أقدم…'):redemptionsMore==='error'?at('إعادة تحميل تفعيلات أقدم'):at('تحميل تفعيلات أقدم')}</Button>}
        {redemptionsMore==='error'&&<p role="alert">{at('الصفحة التالية من التفعيلات ما اتحمّلتش. السجلات المحمّلة محفوظة.')}</p>}
        <p className="text-xs text-slate-500">{at('السجل المحمّل مش عدد كل التفعيلات.')} {inventoryScope==='dated'?at('السجلات بلا تاريخ تفعيل لا تظهر في الترتيب ده.'):at('الترتيب بالهوية يشمل اللي بدون تاريخ تفعيل.')}</p>
        {redemptionsLoad==='ready'&&!redemptions.length && <p className="text-xs text-slate-500 dark:text-slate-400">{at('لا توجد تفعيلات مسجلة بعد.')}</p>}
      </div>
      </>}

      <PlayPurchasesSection lang={lang} />

      </>}

      {receiptModal && (
        <div ref={receiptDialogRef} role="dialog" aria-modal="true" aria-label={at('معاينة إيصال الدفع')} onClick={() => setReceiptModal(null)} className="fixed inset-0 z-50 flex flex-col bg-black/85 p-4">
          <div onClick={e => e.stopPropagation()} className="flex items-center justify-between pb-3 text-white">
            <span className="text-xs font-bold">{at('معاينة إيصال التحويل')}</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={rcZoom<=0.5} aria-label={at('صغّر صورة الإيصال')} onClick={() => setRcZoom(z => Math.max(0.5, Number((z - 0.25).toFixed(2))))} className="min-h-11 sm:min-h-9 rounded-lg bg-white/15 px-3 py-1 text-xs font-bold disabled:cursor-not-allowed disabled:bg-white/5 disabled:text-slate-400 disabled:opacity-100 disabled:cursor-not-allowed min-w-11 sm:min-w-0">-</button>
              <button type="button" onClick={() => setRcZoom(1)} className="min-h-11 sm:min-h-9 rounded-lg bg-white/15 px-3 py-1 text-xs font-bold">100%</button>
              <button type="button" disabled={rcZoom>=3.5} aria-label={at('كبّر صورة الإيصال')} onClick={() => setRcZoom(z => Math.min(3.5, Number((z + 0.25).toFixed(2))))} className="min-h-11 sm:min-h-9 rounded-lg bg-white/15 px-3 py-1 text-xs font-bold disabled:cursor-not-allowed disabled:bg-white/5 disabled:text-slate-400 disabled:opacity-100 disabled:cursor-not-allowed min-w-11 sm:min-w-0">+</button>
              <button type="button" onClick={() => setReceiptModal(null)} className="min-h-11 sm:min-h-9 rounded-lg bg-rose-600 px-3 py-1 text-xs font-bold">{at('إغلاق')}</button>
            </div>
          </div>
          <div onClick={e => e.stopPropagation()} className="flex-1 overflow-auto flex items-center justify-center rounded-2xl bg-black/40 p-3">
            <img src={receiptModal} alt={at('إيصال الدفع')} style={{ transform: `scale(${rcZoom})`, transformOrigin: 'center center' }} className="max-h-full max-w-full rounded-xl transition-transform" />
          </div>
        </div>
      )}
    </div>
  )
}
