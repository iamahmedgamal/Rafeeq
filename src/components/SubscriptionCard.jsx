import { ENTITLEMENT_DEFAULTS } from '../utils/entitlements'
import { arDateTime, arDate } from '../utils/dateFormat'
import { isReceiptImage, isReceiptPdf, MAX_RECEIPT_IMAGE_BYTES, MAX_RECEIPT_PDF_BYTES } from '../utils/receiptImage'
import { isValidHttpsUrl } from '../utils/dataValidation'
import { getProPlans, PLAN_PRICES, PLAY_PLAN_PRICES } from '../utils/planPricing'
import { trEn } from '../utils/i18nContent'
import { apiUrl } from '../utils/apiBase'
import { submitPaymentReply } from '../utils/paymentReply.js'
import { failureText } from '../utils/failureText'
import { useEffect, useRef, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { collection, doc, getDocFromServer, getDocsFromServer, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { Crown, CheckCircle2, Clock, AlertTriangle, Mail, Ticket, ExternalLink, ChevronDown, ChevronUp, Copy, Upload, Send } from 'lucide-react'
import { auth, db, ensureAuth } from '../firebase'
import { instapayUrlFor, paypalUrlFor } from '../utils/paymentLinks.js'
import { redeemPromoCode, useSubscription } from '../utils/pro'
import { displayPackageName } from '../utils/proLogic'
import { proComparisonRows, proBenefits, proDataNote, shouldShowPayment } from '../utils/proCopy'
import { InstaPayLogo, PayPalLogo } from './PayBrandLogos'
import { IS_PLAY_BUILD } from '../utils/updater'
import { OPEN_SUBSCRIPTION_EVENT, consumeOpenSubscription } from './ProUpsell'
import { PLAY_STORE_URL, buyPlayPlan, isAndroidApp, loadPlayPlans, playProductIds, restorePlayPurchase } from '../utils/playBilling'
import { duplicateProofText } from '../utils/paymentDuplicateText'
import { pt } from '../utils/proTravelI18n.js'

// Play build: Pro is bought only through Google Play Billing, nothing manual is visible.
// Direct APK (not Play): manual InstaPay/PayPal purchase with proof review from the dashboard (Ahmed, 02/12/2026).
const LEGACY_MANUAL_PAYMENT = !IS_PLAY_BUILD

// 9 Dec: the renewal date printed «18/12/2026» in the middle of an Arabic screen. The day is still the Cairo day
// (the plan's own clock), but it is said the way every other date in the app is said.
const fmtDate = iso => {
  if (!iso) return '—'
  try {
    const day = new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
    return arDate(day)
  } catch {
    return iso
  }
}

// The date is part of the good news, so it is only said when the server sent one.
const untilOf = iso => (Number.isFinite(Date.parse(String(iso || ''))) ? ` ${pt('حتى {date}', { date: fmtDate(iso) })}` : '')

function compressReceiptImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        if (img.width > 8192 || img.height > 8192 || img.width * img.height > 32000000) { resolve(''); return }
        const maxEdge = 950
        const scale = Math.min(1, maxEdge / Math.max(1, img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) { resolve(''); return }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.68))
      }
      img.onerror = () => resolve('')
      img.src = String(reader.result || '')
    }
    reader.onerror = () => resolve('')
    reader.readAsDataURL(file)
  })
}

async function readReceipt(file, lang = 'ar') {
  const en = lang === 'en'
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    if (file.size > MAX_RECEIPT_PDF_BYTES) throw new Error(en ? 'The PDF is larger than 1 MB. Compress it and try again.' : 'حجم ملف الـPDF أكبر من 1 ميجا. صغّره وجرّب تاني.')
    const bytes = new Uint8Array(await file.arrayBuffer())
    let binary = ''
    for (const chunk of bytes) binary += String.fromCharCode(chunk)
    const data = 'data:application/pdf;base64,'+btoa(binary)
    if (!isReceiptPdf(data)) throw new Error(en ? 'The PDF could not be read. Try another file.' : 'الـPDF ما اتقراش. جرّب ملف تاني.')
    return data
  }
  if (!/^image\/(?:jpeg|png|webp|gif|avif|bmp)$/.test(file.type)) throw new Error(en ? 'The receipt has to be a JPG/PNG image or a PDF.' : 'الإيصال لازم يكون صورة JPG أو PNG أو PDF.')
  if (file.size > MAX_RECEIPT_IMAGE_BYTES) throw new Error(en ? 'The receipt photo is larger than 12 MB. Crop it or take a smaller photo and try again.' : 'صورة الإيصال أكبر من 12 ميجا. اقصّها أو صوّر صورة أصغر وجرّب تاني.')
  // A receipt photographed on a phone is 2-4 MB. It is shrunk first, and the size that decides is the one after
  // that, because that is what is sent and what is stored. Judging the file's own size turned away every real
  // phone photo before it was ever read.
  const data = await compressReceiptImage(file)
  if (!data) throw new Error(en ? 'The receipt could not be read. Try another photo or a PDF.' : 'الإيصال ما اتقراش. جرّب صورة تانية أو PDF.')
  if (!isReceiptImage(data)) {
    const kb = Math.round(data.length / 1024)
    throw new Error(en ? `After shrinking it the receipt is still ${kb} KB, over the limit. Crop the part that shows the transfer and try again.` : `بعد الضغط الإيصال لسه ${kb} كيلو، أكبر من السقف. اقصّ الجزء اللي فيه التحويل وجرّب تاني.`)
  }
  return data
}

function PaymentReply({ payment, lang }) {
  const en=lang==='en'
  const [text,setText]=useState('')
  const [file,setFile]=useState(null)
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false)
  const lock=useRef(false)
  const submit=async event=>{
    event.preventDefault()
    if(lock.current)return
    lock.current=true;setBusy(true);setStatus('')
    try{
      const user=auth.currentUser
      if(!user?.emailVerified)throw new Error(en?'Sign in with a verified email.':'سجّل الدخول ببريد مؤكد.')
      const attachment=file?await readReceipt(file, lang):''
      await submitPaymentReply({url:apiUrl('/api/promo'),token:await user.getIdToken(),requestId:payment.id,round:payment.infoRequestId||'legacy',text,attachment})
      setStatus(en?'Reply sent.':'تم إرسال الاستكمال.')
    }catch(error){setStatus(failureText(error, lang, en?'The reply was not sent. Try again.':'الرد ما اتبعتش. جرّب تاني.'))}
    finally{lock.current=false;setBusy(false)}
  }
  return <form onSubmit={submit} className="mt-2 space-y-2">
    <label className="block">{en?'Reply to the review':'رد على طلب الاستكمال'}<textarea className="w-full rounded-lg border border-line bg-white p-2 dark:bg-night-2" rows={2} maxLength={600} value={text} onChange={event=>setText(event.target.value)}/></label>
    <label className="block">{en?'Additional receipt (optional)':'إثبات إضافي (اختياري)'}<input type="file" className="block w-full min-w-0" accept="image/*,application/pdf" onChange={event=>setFile(event.target.files?.[0]||null)}/></label>
    <button type="submit" disabled={busy||!text.trim()&&!file} className="rounded-lg bg-brand px-3 py-2 font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{en?'Send reply':'إرسال الاستكمال'}</button>
    {status&&<p role="status">{status}</p>}
  </form>
}

export default function SubscriptionCard({ lang = 'ar', policy = ENTITLEMENT_DEFAULTS }) {
  const { isPro, inRenewalGrace, viaFamily, tier, daysRemaining, isExpiringSoon, startsAt, expiresAt, packageName, loading } = useSubscription()
  const autoOpenRef = useRef(false)
  const [expanded, setExpanded] = useState(() => {
    const auto = consumeOpenSubscription()
    autoOpenRef.current = auto
    return auto
  })
  const rootRef = useRef(null)
  // When the card mounts already expanded because something asked for the plans
  // (the Pro refusal button, the Pro banner), the event listener below never sees
  // the event - the card was not mounted yet - so it never scrolls. Land the user
  // on the plans instead of at the top of the account page.
  useEffect(() => {
    if (!autoOpenRef.current) return undefined
    const jump = () => rootRef.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
    const first = setTimeout(jump, 150)
    const second = setTimeout(jump, 500)
    return () => { clearTimeout(first); clearTimeout(second) }
  }, [])
  useEffect(() => {
    const open = () => { if (consumeOpenSubscription()) { setExpanded(true); setTimeout(() => rootRef.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' }), 80) } }
    window.addEventListener(OPEN_SUBSCRIPTION_EVENT, open)
    return () => window.removeEventListener(OPEN_SUBSCRIPTION_EVENT, open)
  }, [])
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [pricing, setPricing] = useState({
    showPlans: false,
    ...PLAN_PRICES,
    instapayHandle: '',
    paypalUrl: '',
    paymentEmails: 'rafeeqapp.eg@gmail.com, iamahmedgamal.ag@gmail.com',
    note: ''
  })
  const [selPlan, setSelPlan] = useState('monthly')
  const [selMethod, setSelMethod] = useState('instapay')
  const [payerAccount, setPayerAccount] = useState('')
  const [receiptData, setReceiptData] = useState('')
  const [proofBusy, setProofBusy] = useState(false)
  const pendingProof = useRef(null)
  const proofLock = useRef(false)
  const [lastProofText, setLastProofText] = useState('')
  const onAndroid = isAndroidApp()
  const [playPlans, setPlayPlans] = useState([])
  const [playBusy, setPlayBusy] = useState(false)
  const [playMsg, setPlayMsg] = useState('')
  const showPayment = !loading && shouldShowPayment({ isPro, inRenewalGrace })
  const [payments, setPayments] = useState([])
  const [paymentsStatus, setPaymentsStatus] = useState('')

  useEffect(() => {
    if (!expanded || !showPayment || !onAndroid || !IS_PLAY_BUILD) return
    let live = true
    loadPlayPlans(playProductIds(pricing.playProducts)).then(p => { if (live) setPlayPlans(p) }).catch(() => {})
    return () => { live = false }
  }, [expanded, showPayment, onAndroid, pricing.playProducts])
  const getIdToken = async () => (await ensureAuth()).getIdToken()
  const playBuy = async plan => {
    if (playBusy) return
    setPlayBusy(true); setPlayMsg('')
    try {
      const r = await buyPlayPlan(plan.productId, { getIdToken })
      setPlayMsg(`${pt('تم تفعيل رفيق Pro بنجاح')}${untilOf(r?.expiresAt)}`)
    } catch (e) { setPlayMsg(failureText(e, lang, lang==='en'?'The purchase did not complete.':'العملية اتلغت أو ما اكتملتش')) } finally { setPlayBusy(false) }
  }
  const playRestore = async () => {
    if (playBusy) return
    setPlayBusy(true); setPlayMsg('')
    try {
      const r = await restorePlayPurchase({ getIdToken })
      setPlayMsg(r ? `${pt('تم استرجاع اشتراكك')}${untilOf(r?.expiresAt)}` : pt('مش لاقيين اشتراك نربطه من الموبايل ده. لو اشتركت بحساب رفيق تاني، سجّل الدخول بيه وهيظهر اشتراكك تلقائي.'))
    } catch (e) { setPlayMsg(failureText(e, lang, lang==='en'?'The subscription could not be restored.':'تعذر استرجاع الاشتراك')) } finally { setPlayBusy(false) }
  }
  useEffect(() => {
    if (!expanded || !showPayment || !LEGACY_MANUAL_PAYMENT) return
    let stopRequests = () => {}
    const stopAuth = onAuthStateChanged(auth, user => {
      stopRequests()
      setPayments([])
      if (!user || user.isAnonymous) {
        setPaymentsStatus('')
        return
      }
      setPaymentsStatus(lang === 'en' ? 'Loading payment requests…' : 'جاري تحميل طلبات الدفع…')
      const requests = query(collection(db, 'paymentRequests'), where('uid', '==', user.uid), orderBy('createdAt', 'desc'), limit(10))
      let active = true
      let watcherConfirmed = false
      const show = snapshot => {
        if (!active) return
        setPayments(snapshot.docs.map(item => ({ ...item.data(), id: item.id })))
        setPaymentsStatus(snapshot.empty ? (lang === 'en' ? 'No payment requests yet.' : 'مفيش طلبات دفع لسه.') : '')
      }
      const showError = error => {
        if (!active || watcherConfirmed) return
        setPaymentsStatus(error?.code === 'permission-denied'
          ? (lang === 'en' ? 'Your account cannot open these requests.' : 'حسابك معندوش صلاحية يفتح الطلبات دي.')
          : (lang === 'en' ? 'Could not reach payment requests. Reopen to retry.' : 'ما قدرناش نوصل لطلبات الدفع. افتحها تاني للمحاولة.'))
      }
      const timeout = setTimeout(showError, 8000)
      const retry = setTimeout(() => {
        if (!watcherConfirmed) getDocsFromServer(requests).then(snapshot => {
          if (!watcherConfirmed) { clearTimeout(timeout);show(snapshot) }
        }, error => { clearTimeout(timeout);showError(error) })
      }, 1000)
      const unsubscribe = onSnapshot(requests, {includeMetadataChanges:true}, snapshot => {
        if (snapshot.metadata.fromCache) return
        watcherConfirmed = true
        clearTimeout(timeout)
        clearTimeout(retry)
        show(snapshot)
      }, showError)
      stopRequests = () => { active = false;clearTimeout(timeout);clearTimeout(retry);unsubscribe() }
    })
    return () => { stopAuth(); stopRequests() }
  }, [showPayment, expanded, lang])

  useEffect(() => {
    // A stale payment address costs someone money, so this one read always goes to the server.
    getDocFromServer(doc(db, 'settings', 'pricing')).then(s => {
      if (s.exists()) setPricing(p => ({ ...p, ...s.data() }))
    }).catch(() => {})
  }, [])

  const handleRedeem = async e => {
    e.preventDefault()
    if (!code.trim() || busy) return
    setBusy(true)
    setMsg({ type: '', text: '' })
    try {
      const r = await redeemPromoCode(code)
      setCode('')
      // The code is active on his account; the family copy is a second write that can fail on its own.
      const familyNote = r?.familySynced === false ? ' ' + pt('صلاحية الأسرة ما اتزامنتش مع الحساب ده — هنحاول تاني لما تفتح صفحة «الأسرة»، ولو فضلت المشكلة كلّمنا من «تواصل معانا».') : ''
      setMsg({ type: 'ok', text: `${pt('تم تفعيل باقة {package} بنجاح', { package: r.packageName ? displayPackageName(r.packageName) : 'Pro' })}${untilOf(r?.expiresAt)}${familyNote}` })
    } catch (err) {
      setMsg({ type: 'err', text: failureText(err, lang, lang==='en'?'The code was not activated. Try again.':'الكود ما اتفعّلش. جرّب تاني.') })
    } finally {
      setBusy(false)
    }
  }

  // Muse 16 Dec: the quarterly plan is offered in Egypt only. InstaPay pays in EGP, so it is the Egypt path; a
  // PayPal payment is in USD and keeps the two plans that carry a USD price.
  const plans = getProPlans(pricing).filter(plan => selMethod === 'paypal' ? plan.id !== 'quarterly' : true)
  const planDetails = plans.find(plan => plan.id === selPlan) || plans[0]
  const paymentLabels = {
    activated: ['تم التفعيل', 'Activated'],
    code_sent: ['تم إرسال الكود', 'Code sent'],
    rejected: ['مرفوض', 'Rejected'],
    refunded: ['مسترد', 'Refunded'],
    processing: ['قيد المراجعة', 'Under review'],
    needs_info: ['مطلوب استكمال', 'More details needed'],
    approved: ['تم اعتماد الدفع', 'Payment approved'],
    cancelled: ['ملغى', 'Cancelled'],
    completed: ['مكتمل', 'Completed'],
    failed: ['تعذر الدفع', 'Failed'],
    trial: ['تجريبي', 'Trial'],
    pending: ['جديد', 'New']
  }

  useEffect(() => {
    if (selMethod==='instapay' && pricing.instapayEnabled===false && pricing.paypalEnabled!==false) setSelMethod('paypal')
    if (selMethod==='paypal' && pricing.paypalEnabled===false && pricing.instapayEnabled!==false) setSelMethod('instapay')
  },[selMethod,pricing.instapayEnabled,pricing.paypalEnabled])

  // Switching to PayPal takes the quarterly plan out of the list, so a plan picked under InstaPay must not stay
  // selected with a price that is no longer offered.
  useEffect(() => {
    if (selMethod === 'paypal' && selPlan === 'quarterly') setSelPlan('monthly')
  }, [selMethod, selPlan])

  // Both links come from settings/pricing through the shared resolver, so the app and the approval screen agree.
  const resolveInstaUrl = () => instapayUrlFor(pricing)
  const resolvePaypalUrl = () => paypalUrlFor(pricing)

  const openPaymentLink = () => {
    const url = selMethod === 'paypal' ? resolvePaypalUrl() : resolveInstaUrl()
    if (isValidHttpsUrl(url)) window.open(url, '_blank', 'noopener,noreferrer')
  }

  const onPickReceipt = async e => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setReceiptData('')
    try {
      const data=await readReceipt(f, lang)
      setReceiptData(data);setMsg({type:'',text:''})
    } catch (error) { setMsg({type:'err',text:failureText(error, lang, lang==='en'?'The receipt could not be read.':'الإيصال ما اتقراش. جرّب صورة تانية أو PDF.')}) }
  }

  const submitDirectProof = async () => {
    const u = auth.currentUser
    if (!u || u.isAnonymous || !u.email) {
      setMsg({ type: 'err', text: pt('سجّل الدخول بحساب Google أولاً لإرسال إثبات الدفع.') })
      return
    }
    if (payerAccount.trim().length < 2) {
      setMsg({ type: 'err', text: pt('اكتب حساب إنستا باي أو إيميل باي بال اللي حوّلت منه.') })
      return
    }
    if (!receiptData) { setMsg({type:'err',text:pt('ارفق صورة إيصال أو PDF قبل إرسال الطلب.')});return }
    if (proofLock.current) return
    proofLock.current = true
    setProofBusy(true)
    setMsg({ type: '', text: '' })
    try {
      const tok = await u.getIdToken()
      const methodLabel = selMethod === 'paypal' ? 'PayPal (USD)' : 'InstaPay (EGP)'
      const amountVal = selMethod === 'paypal' ? planDetails.usd : planDetails.egp
      const currencyVal = selMethod === 'paypal' ? 'USD' : 'EGP'
      const fingerprint = JSON.stringify([u.uid, planDetails.days, methodLabel, amountVal, payerAccount.trim()])
      if (pendingProof.current?.fingerprint !== fingerprint) {
        pendingProof.current = { fingerprint, id: crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('') }
      }
      const r = await fetch(apiUrl('/api/promo'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({
          action: 'submit_payment_proof',
          submissionId: pendingProof.current.id,
          days: planDetails.days,
          method: methodLabel,
          amount: amountVal,
          payerAccount: payerAccount.trim(),
          receiptData
        })
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.ok || !j.requestId) throw new Error(j.error || pt('تعذر تأكيد حفظ طلب الدفع'))
      pendingProof.current = null

      const recipients = String(pricing.paymentEmails || 'rafeeqapp.eg@gmail.com').split(/[,\s]+/).map(x => x.trim()).filter(Boolean).join(',')
      const bodyText = `رقم الطلب: ${j.requestId}\nالحساب المحول منه: ${payerAccount.trim()}\nالباقة: ${planDetails.label} (${amountVal} ${currencyVal})`
      setLastProofText(bodyText)
      setPayerAccount('')
      setReceiptData('')
      setMsg({ type: 'ok', text: j.duplicate ? duplicateProofText({ requestId: j.requestId, previousStatus: j.previousStatus, lang }) : `${pt('اتسجل طلب الدفع ({requestId}) للمراجعة. المراجعة يدوية، وهنبعتلك أول ما تخلص.', { requestId: j.requestId })} ${pt('إيميل الدعم: {email}', { email: recipients })}` })
    } catch (err) {
      setMsg({ type: 'err', text: failureText(err, lang, lang==='en'?'The payment request was not saved. Try again.':'طلب الدفع ما اتسجلش. جرّب تاني.') })
    } finally {
      proofLock.current = false
      setProofBusy(false)
    }
  }

  const openEmailFallback = () => {
    const u = auth.currentUser
    const typedAccount = payerAccount.trim()
    const accountLine = typedAccount || (u?.email ? `${u.email} (اكتب هنا رقم/حساب إنستا باي المحول منه)` : '(اكتب هنا حساب إنستا باي أو الرقم المحول منه)')
    const methodLabel = selMethod === 'paypal' ? 'PayPal' : 'InstaPay'
    const amountVal = selMethod === 'paypal' ? `${planDetails.usd} USD` : `${planDetails.egp} ج.م`
    const recipients = String(pricing.paymentEmails || 'rafeeqapp.eg@gmail.com').split(/[,\s]+/).map(x => x.trim()).filter(Boolean).join(',')
    const subject = encodeURIComponent(`[Rafeeq Pro] إثبات دفع باقة ${planDetails.label} (${amountVal})`)
    const bodyText = lastProofText || [
      `الحساب المحول منه (${methodLabel}): ${accountLine}`,
      `الباقة المطلوبة: ${planDetails.label} (${amountVal})`,
      u?.email ? `إيميل حسابي في تطبيق رفيق: ${u.email}` : '',
      u?.uid ? `معرف الحساب (UID): ${u.uid}` : '',
      'مرفق صورة إيصال التحويل للتفعيل.'
    ].filter(Boolean).join('\n')
    try { navigator.clipboard?.writeText(recipients) } catch {}
    window.open(`mailto:${recipients}?subject=${subject}&body=${encodeURIComponent(bodyText)}`, '_system')
    setMsg({
      type: 'ok',
      text: typedAccount
        ? pt('تم تجهيز الإيميل ببيانات التحويل ونسخ عنوان الدعم ({recipients}).', { recipients })
        : pt('تم فتح الإيميل ونسخ عنوان الدعم ({recipients}) — لا تنس كتابة حساب إنستا باي المحول منه وإرفاق الإيصال.', { recipients })
    })
  }

  return (
    <div ref={rootRef} id="pro-subscription" className="rounded-3xl border border-slate-200/70 bg-white shadow-sm dark:border-night-line dark:bg-night-2 overflow-hidden">
      {/* Compact Slim Banner */}
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded(e => !e)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-right transition hover:bg-paper/70 dark:hover:bg-night/40"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${isPro ? 'rf-pro-crown text-[#B45309] dark:text-brass' : 'bg-brand/10 text-brand'}`}>
            <Crown size={15} />
          </div>
          <div className="min-w-0">
            {loading ? (
              <p className="text-xs font-bold text-slate-500">{pt('جاري التحقق من الباقة...')}</p>
            ) : isPro ? (
              <p className="text-xs font-extrabold leading-5 text-nile dark:text-white">
                {pt(packageName || 'رفيق Pro')} ✓ <span className="whitespace-nowrap font-normal text-slate-500 dark:text-slate-400">{pt('· حتى')} <bdi dir="ltr">{fmtDate(expiresAt)}</bdi></span>
              </p>
            ) : (
              <p className="text-xs font-extrabold text-nile dark:text-white leading-snug">
                {tier === 'expired' ? pt('انتهت باقة Pro') : pt('الباقة الأساسية')}
              </p>
            )}
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-nile dark:text-mint">
          {loading ? null : isPro ? pt('التفاصيل والتجديد') : pt('الباقات')}
          {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </span>
      </button>

      {/* Expandable Details Drawer */}
      {expanded && (
        <div className="border-t border-slate-200/70 p-4 space-y-3 dark:border-night-line">
          <div className="rounded-2xl bg-paper p-3 text-xs leading-6 text-slate-600 dark:bg-night dark:text-slate-300">
            <p className="font-bold text-nile dark:text-white">{trEn('مزايا رفيق Pro:', lang)}</p>
            {proBenefits(policy, lang).map(line=><p key={line}>• {line}</p>)}
            {viaFamily && <p className="mt-1 font-bold text-brand">• {pt('مفعّل لك تلقائياً عبر اشتراك الأسرة المشتركة.')}</p>}
          </div>

          <table className="w-full text-xs" aria-label={lang==='en'?'Free versus Pro':'مقارنة المجاني وPro'}>
            <thead><tr className="text-start"><th className="p-2 text-start"></th><th className="p-2 text-start">{lang==='en'?'Free':'المجاني'}</th><th className="p-2 text-start text-brand dark:text-mint">{lang==='en'?'Pro':'Pro'}</th></tr></thead>
            <tbody>{proComparisonRows(policy,lang).map(row=><tr key={row.id} className="border-t border-slate-200/70 dark:border-night-line"><th scope="row" className="p-2 text-start font-bold">{row.label}</th><td className="p-2">{row.free}</td><td className="p-2 font-bold">{row.pro}</td></tr>)}</tbody>
          </table>
          <p className="text-xs">{proDataNote(policy,lang)}</p>
          {inRenewalGrace&&<p className="rounded-lg bg-paper p-2 text-xs dark:bg-night">{lang==='en'?'Your temporary renewal grace ends':'مهلة التجديد المؤقتة بتنتهي'} <bdi>{arDateTime(expiresAt)}</bdi></p>}
          {isPro && (
            <div className="space-y-1.5 rounded-2xl border border-slate-200/70 bg-paper p-3 text-xs dark:border-night-line dark:bg-night">
              {startsAt && <div className="flex justify-between"><span className="text-slate-500">{pt('تاريخ البداية')}</span><span className="font-bold">{fmtDate(startsAt)}</span></div>}
              <div className="flex justify-between"><span className="text-slate-500">{pt('تاريخ الانتهاء')}</span><span className="font-bold">{fmtDate(expiresAt)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">{pt('المدة المتبقية')}</span><span className="inline-flex items-center gap-1 font-bold text-brand tabular-nums"><Clock size={13} /> {pt('{days} يوم', { days: daysRemaining })}</span></div>
              {isExpiringSoon && <button type="button" onClick={() => rootRef.current?.querySelector('[data-pro-plans]')?.scrollIntoView({ block: 'start', behavior: 'smooth' })} className="mt-2 flex w-full items-center gap-1.5 rounded-xl bg-brass/15 p-2 text-start text-xs font-bold text-[#B45309] dark:text-brass"><AlertTriangle size={14} /> {lang==='en' ? `Your subscription ends in ${daysRemaining} days. Renew or extend from the plans below.` : `اشتراكك قرب ينتهي خلال ${daysRemaining} أيام. جدّد أو مدّد من الباقات اللي تحت.`}</button>}
            </div>
          )}

          {showPayment && IS_PLAY_BUILD && <>
            <section data-pro-plans className="space-y-2 rounded-2xl border border-slate-200/70 bg-paper p-3 text-xs dark:border-night-line dark:bg-night" aria-label={pt('الاشتراك عبر جوجل بلاي')}>
              <p className="font-bold text-nile dark:text-white">{isPro ? pt('جدّد أو مدّد رفيق Pro عبر جوجل بلاي') : pt('اشترك في رفيق Pro عبر جوجل بلاي')}</p>
              {onAndroid ? <>
                {playPlans.length === 0 && <p className="text-slate-500 dark:text-slate-400">{pt('جاري تحميل الباقات من جوجل بلاي...')}</p>}
                <div className="grid grid-cols-2 gap-2">{playPlans.map(plan => <button key={plan.id} type="button" disabled={playBusy} onClick={() => playBuy(plan)} className="rf-grad-btn rounded-xl px-3 py-2.5 text-xs font-bold disabled:opacity-50">{plan.id === 'yearly' ? pt('سنوي') : pt('شهري')} · {plan.priceString}</button>)}</div>
                <button type="button" disabled={playBusy} onClick={playRestore} className="w-full rounded-xl bg-white py-2 text-xs font-bold text-slate-600 dark:bg-night-2 dark:text-slate-300">{pt('استرجاع اشتراكي')}</button>
                <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{pt('الدفع والتجديد والإلغاء بيتم من جوجل بلاي. تقدر تلغي في أي وقت من اشتراكاتك في Google Play.')}</p>
              </> : <a href={PLAY_STORE_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 font-bold text-white"><ExternalLink size={13} />{pt('الاشتراك من تطبيق رفيق على جوجل بلاي')}</a>}
              {playMsg && <p role="status" className="font-semibold text-brand">{playMsg}</p>}
            </section>
          </>}
          {showPayment && <>
          {paymentsStatus && <p role="status" className="text-xs text-slate-500 dark:text-slate-400">{paymentsStatus}</p>}
          {payments.length > 0 && <section className="space-y-2" aria-label={lang === 'en' ? 'Recent payment requests' : 'طلبات الدفع الأخيرة'}>
            <h3 className="text-xs font-bold">{lang === 'en' ? 'Recent payment requests' : 'طلبات الدفع الأخيرة'}</h3>
            <ul className="space-y-2">
              {payments.map(payment => <li key={payment.id} className="rounded-xl bg-paper p-3 text-xs dark:bg-night">
                <div className="flex flex-wrap justify-between gap-2">
                  <bdi className="break-all">{payment.requestId || payment.id}</bdi>
                  <strong>{(paymentLabels[payment.status] || paymentLabels.pending)[lang === 'en' ? 1 : 0]}</strong>
                </div>
                {payment.status==='needs_info'&&payment.lastReason&&<p className="mt-1 break-words">{payment.lastReason}</p>}
                {(payment.replies||[]).map(reply=><p key={reply.id} className="mt-1 break-words">{reply.text} {reply.attachmentId&&(lang==='en'?'Receipt attached':'إثبات مرفق')}</p>)}
                {payment.status==='needs_info'&&<PaymentReply key={payment.infoRequestId||'legacy'} payment={payment} lang={lang}/>}
                {payment.status === 'code_sent' && payment.sentCode && <bdi className="mt-1 block font-mono">{payment.sentCode}</bdi>}
              </li>)}
            </ul>
          </section>}

          </>}

          {showPayment && <>
          {LEGACY_MANUAL_PAYMENT && !pricing.showPlans && <p data-pro-plans role="status" className="rounded-2xl bg-paper p-3 text-xs text-slate-500 dark:bg-night dark:text-slate-400">{pt('الاشتراك مش متاح دلوقتي. جرّب تاني بعدين.')}</p>}
          {LEGACY_MANUAL_PAYMENT && pricing.showPlans && (pricing.instapayEnabled!==false||pricing.paypalEnabled!==false) && (
            <div data-pro-plans className="space-y-3 rounded-2xl border border-slate-200/70 bg-paper p-3 dark:border-night-line dark:bg-night">
              <p className="text-xs font-bold text-nile dark:text-white">{isPro ? pt('جدّد أو مدّد اشتراكك') : pt('اختر الباقة')}</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {pricing.instapayEnabled!==false&&<button type="button" onClick={() => setSelMethod('instapay')} aria-pressed={selMethod === 'instapay'} className={'flex items-center gap-2 rounded-xl border p-2.5 text-right ' + (selMethod === 'instapay' ? 'border-brand bg-white dark:bg-night-2' : 'border-transparent bg-white/60 dark:bg-night-2/60')}>
                  <InstaPayLogo className="h-5 w-5 shrink-0" />
                  <div><p className="font-bold">InstaPay</p><p className="text-xs text-slate-400">{pt('بالجنيه المصري')}</p></div>
                </button>}
                {pricing.paypalEnabled!==false&&<button type="button" onClick={() => setSelMethod('paypal')} aria-pressed={selMethod === 'paypal'} className={'flex items-center gap-2 rounded-xl border p-2.5 text-right ' + (selMethod === 'paypal' ? 'border-brand bg-white dark:bg-night-2' : 'border-transparent bg-white/60 dark:bg-night-2/60')}>
                  <PayPalLogo className="h-5 w-5 shrink-0" />
                  <div><p className="font-bold">PayPal</p><p className="text-xs text-slate-400">{pt('بالدولار (USD)')}</p></div>
                </button>}
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-center text-xs">
                {plans.map(({ id, label, egp, usd }) => (
                  <button type="button" key={id} onClick={() => setSelPlan(id)} aria-pressed={selPlan === id} className={'rounded-xl p-2.5 transition ' + (selPlan === id ? 'border-2 border-brand bg-white shadow-sm dark:bg-night-2' : 'bg-white/60 dark:bg-night-2/60')}>
                    <p className="text-slate-500">{pt(label)}</p>
                    {selMethod === 'paypal'
                      ? <p className="mt-0.5 text-sm font-extrabold text-brand tabular-nums" dir="ltr">${usd}</p>
                      : <p className="mt-0.5 text-sm font-extrabold text-brand tabular-nums">{egp} {pt('ج.م')}</p>}
                  </button>
                ))}
              </div>

              <button type="button" onClick={openPaymentLink} className="rf-grad-btn flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold">
                <ExternalLink size={14} />
                {pt('ادفع الآن')} ({selMethod === 'paypal' ? pt('{amount} عبر PayPal', { amount: `$${planDetails.usd}` }) : pt('{amount} عبر InstaPay', { amount: `${planDetails.egp} ${pt('ج.م')}` })})
              </button>

              <div className="space-y-2 rounded-xl border border-brand/30 bg-white p-3 dark:bg-night-2">
                <p className="text-xs font-bold text-nile dark:text-white">{pt('بعد التحويل، أرسل إثبات الدفع مباشرة من هنا:')}</p>
                <input
                  value={payerAccount}
                  onChange={e => setPayerAccount(e.target.value)}
                  placeholder={selMethod === 'paypal' ? pt('إيميل PayPal اللي حوّلت منه') : pt('حساب/رقم InstaPay اللي حوّلت منه (مثال: name@instapay)')}
                  className="w-full rounded-xl border border-slate-200 bg-paper px-3 py-2 text-xs outline-none focus:border-brand dark:border-night-line dark:bg-night"
                />
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand/50 bg-paper px-3 py-2 text-xs font-bold text-brand dark:bg-night">
                  <Upload size={14} />
                  <span>{receiptData ? pt('الإيصال مرفق · اضغط للتغيير') : pt('ارفق صورة أو PDF للإيصال')}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp,application/pdf" onChange={onPickReceipt} className="hidden" />
                </label>
                <button type="button" onClick={submitDirectProof} disabled={proofBusy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-nile py-2.5 text-xs font-bold text-brass disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">
                  <Send size={14} />{proofBusy ? pt('جاري إرسال الإثبات...') : pt('تأكيد إرسال إثبات الدفع')}
                </button>
                <div className="flex gap-2">
                  <button type="button" onClick={openEmailFallback} className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-paper py-1.5 text-xs font-bold text-slate-600 dark:bg-night dark:text-slate-300">
                    <Mail size={12} /> {pt('فتح الإيميل')}
                  </button>
                  <button type="button" onClick={() => { const em = String(pricing.paymentEmails || 'rafeeqapp.eg@gmail.com').split(/[,\s]+/)[0]; navigator.clipboard?.writeText(em); setMsg({ type: 'ok', text: pt('تم نسخ الإيميل: {email}', { email: em }) }) }} className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-paper py-1.5 text-xs font-bold text-brand dark:bg-night">
                    <Copy size={12} /> {pt('نسخ الإيميل')}
                  </button>
                </div>
              </div>
              {pricing.note && <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{pt(pricing.note)}</p>}
            </div>
          )}

          </>}

          {showPayment && <form data-pro-plans onSubmit={handleRedeem} className="space-y-2">
            <label className="block text-xs font-bold text-nile dark:text-slate-200">{trEn('تفعيل كود برومو', lang)}</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Ticket size={15} className="absolute right-3 top-3 text-slate-400" />
                <input
                  value={code}
                  onChange={e => setCode(e.target.value.toUpperCase())}
                  placeholder={pt('مثال: RAFEEQ-PRO-30')}
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-200 bg-paper py-2.5 pl-3 pr-9 text-xs font-bold uppercase outline-none focus:border-brand dark:border-night-line dark:bg-night"
                />
              </div>
              <button type="submit" disabled={busy || code.trim().length < 4} className="rf-grad-btn shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-50">
                {busy ? pt('جاري التفعيل...') : pt('تفعيل')}
              </button>
            </div>
            {msg.text && (
              <p className={'flex items-center gap-1.5 text-xs font-semibold ' + (msg.type === 'ok' ? 'text-brand' : 'text-coral')}>
                {msg.type === 'ok' && <CheckCircle2 size={14} />}
                {msg.text}
              </p>
            )}
          </form>}
        </div>
      )}
    </div>
  )
}


