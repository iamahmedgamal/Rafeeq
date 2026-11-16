import { useEffect, useState } from 'react'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { Crown, CheckCircle2, Clock, AlertTriangle, Mail, Ticket, ExternalLink, ChevronDown, ChevronUp, Copy } from 'lucide-react'
import { auth, db } from '../firebase'
import { INSTAPAY, PAYPAL } from '../config'
import { redeemPromoCode, useSubscription } from '../utils/pro'
import { InstaPayLogo, PayPalLogo } from './PayBrandLogos'

const fmtDate = iso => {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return iso
  }
}

export default function SubscriptionCard() {
  const { isPro, viaFamily, tier, daysRemaining, isExpiringSoon, startsAt, expiresAt, packageName, loading } = useSubscription()
  const [expanded, setExpanded] = useState(false)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [pricing, setPricing] = useState({
    showPlans: false,
    monthlyEgp: 49,
    quarterlyEgp: 129,
    yearlyEgp: 399,
    monthlyUsd: 1.5,
    quarterlyUsd: 3.5,
    yearlyUsd: 9.9,
    instapayHandle: '',
    paypalUrl: '',
    paymentEmails: 'rafeeqapp.eg@gmail.com, iamahmedgamal.ag@gmail.com',
    note: ''
  })
  const [selPlan, setSelPlan] = useState('monthly')
  const [selMethod, setSelMethod] = useState('instapay')
  const [proofBusy, setProofBusy] = useState(false)
  const [lastProofText, setLastProofText] = useState('')

  useEffect(() => {
    getDoc(doc(db, 'settings', 'pricing')).then(s => {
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
      setMsg({ type: 'ok', text: `تم تفعيل باقة ${r.packageName || 'Pro'} بنجاح حتى ${fmtDate(r.expiresAt)}` })
    } catch (err) {
      setMsg({ type: 'err', text: err.message || 'تعذر تفعيل الكود' })
    } finally {
      setBusy(false)
    }
  }

  const planDetails = selPlan === 'yearly'
    ? { label: 'سنوي', days: 365, egp: pricing.yearlyEgp, usd: pricing.yearlyUsd }
    : selPlan === 'quarterly'
      ? { label: '3 شهور', days: 90, egp: pricing.quarterlyEgp, usd: pricing.quarterlyUsd }
      : { label: 'شهري', days: 30, egp: pricing.monthlyEgp, usd: pricing.monthlyUsd }

  const resolveInstaUrl = () => {
    const raw = String(pricing.instapayHandle || '').trim()
    if (!raw || raw === 'instapay.me/rafeeq') return INSTAPAY
    return raw.startsWith('http') ? raw : `https://${raw}`
  }

  const resolvePaypalUrl = () => {
    const raw = String(pricing.paypalUrl || '').trim()
    return raw || PAYPAL
  }

  const openPaymentLink = () => {
    const url = selMethod === 'paypal' ? resolvePaypalUrl() : resolveInstaUrl()
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
  }

  const sendEmailProof = async () => {
    const u = auth.currentUser
    if (!u || proofBusy) {
      setMsg({ type: 'err', text: 'سجّل الدخول بحساب Google أولاً لإرسال إثبات الدفع.' })
      return
    }
    setProofBusy(true)
    try {
      let prof = {}
      try {
        const ps = await getDoc(doc(db, 'communityProfiles', u.uid))
        if (ps.exists()) prof = ps.data()
      } catch {}
      const requestId = `PAY-${Math.floor(1000 + Math.random() * 9000)}`
      const amount = selMethod === 'paypal' ? `$${planDetails.usd} USD` : `${planDetails.egp} EGP`
      const methodLabel = selMethod === 'paypal' ? 'PayPal (USD)' : 'InstaPay (EGP)'
      const nowIso = new Date().toISOString()

      await setDoc(doc(db, 'paymentRequests', requestId), {
        requestId,
        uid: u.uid,
        email: u.email || '',
        displayName: prof.displayName || u.displayName || '',
        username: prof.username || '',
        plan: planDetails.label,
        planLabel: planDetails.label,
        days: planDetails.days,
        method: methodLabel,
        amount: selMethod === 'paypal' ? planDetails.usd : planDetails.egp,
        currency: selMethod === 'paypal' ? 'USD' : 'EGP',
        device: navigator.userAgent.slice(0, 140),
        status: 'pending',
        delivered: false,
        createdAt: nowIso
      })

      const recipients = String(pricing.paymentEmails || 'rafeeqapp.eg@gmail.com, iamahmedgamal.ag@gmail.com')
        .split(/[,\s]+/).map(x => x.trim()).filter(Boolean).join(',')
      const subject = encodeURIComponent(`[Rafeeq Pro ${requestId}] إثبات دفع ${planDetails.label}`)
      const bodyText = [
        `طلب تفعيل اشتراك رفيق برو (${requestId})`,
        `--------------------------------`,
        `⚠️ برجاء إرفاق صورة إيصال التحويل (Screenshot) داخل هذا الإيميل ثم الضغط على إرسال.`,
        `--------------------------------`,
        `رقم الطلب: ${requestId}`,
        `UID الحساب: ${u.uid}`,
        `البريد الإلكتروني: ${u.email || ''}`,
        `الاسم: ${prof.displayName || u.displayName || ''}`,
        `اليوزرنيم: ${prof.username ? '@' + prof.username : 'غير محدد'}`,
        `الباقة المختارة: ${planDetails.label} (${planDetails.days} يوم)`,
        `وسيلة الدفع والمبلغ: ${methodLabel} — ${amount}`,
        `التوقيت: ${new Date().toLocaleString('ar-EG')}`
      ].join('\n')

      setLastProofText(`إلى: ${recipients}\nالموضوع: [Rafeeq Pro ${requestId}] إثبات دفع ${planDetails.label}\n\n${bodyText}`)
      try { await navigator.clipboard?.writeText(bodyText) } catch {}

      const mailUrl = `mailto:${recipients}?subject=${subject}&body=${encodeURIComponent(bodyText)}`
      const a = document.createElement('a')
      a.href = mailUrl
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      document.body.appendChild(a)
      a.click()
      a.remove()

      setMsg({ type: 'ok', text: `تم تسجيل الطلب (${requestId}) ونسخ التفاصيل. لو تطبيق الإيميل لم يفتح تلقائياً، ابعت الإيصال إلى ${recipients}.` })
    } catch (err) {
      setMsg({ type: 'err', text: err.message || 'تعذر تسجيل الطلب' })
    } finally {
      setProofBusy(false)
    }
  }

  return (
    <div className="rounded-3xl border border-slate-200/70 bg-white shadow-sm dark:border-[#1E4D54] dark:bg-[#111C21] overflow-hidden">
      {/* Compact Slim Banner */}
      <button
        type="button"
        onClick={() => setExpanded(e => !e)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-right transition hover:bg-[#F7F8F4]/70 dark:hover:bg-[#0B1215]/40"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${isPro ? 'bg-[#F4B942]/20 text-[#D97706] dark:text-[#F4B942]' : 'bg-[#168B78]/10 text-[#168B78]'}`}>
            <Crown size={15} />
          </div>
          <div className="min-w-0">
            {loading ? (
              <p className="text-xs font-bold text-slate-500">جاري التحقق من الباقة...</p>
            ) : isPro ? (
              <p className="truncate text-xs font-extrabold text-[#123F46] dark:text-white">
                {packageName || 'رفيق برو'} ✓ <span className="font-normal text-slate-500 dark:text-slate-400">· حتى {fmtDate(expiresAt)}</span>
              </p>
            ) : (
              <p className="text-xs font-extrabold text-[#123F46] dark:text-white leading-snug">
                {tier === 'expired' ? 'انتهت باقة برو' : 'الباقة الأساسية'}
                <span className="mr-1.5 font-semibold text-[#168B78]">· ترقية لرفيق برو</span>
              </p>
            )}
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F7F8F4] px-3 py-1 text-[11px] font-bold text-[#123F46] dark:bg-[#0B1215] dark:text-[#BDE5D9]">
          {isPro ? 'التفاصيل' : 'ترقية'}
          {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </span>
      </button>

      {/* Expandable Details Drawer */}
      {expanded && (
        <div className="border-t border-slate-200/70 p-4 space-y-3 dark:border-[#1E4D54]">
          <div className="rounded-2xl bg-[#F7F8F4] p-3 text-[11px] leading-6 text-slate-600 dark:bg-[#0B1215] dark:text-slate-300">
            <p className="font-bold text-[#123F46] dark:text-white">مزايا رفيق Pro (تكفي الأسرة كلها):</p>
            <p>• 6 ثيمات ألوان + 8 أفاتارات متحركة + إطار ذهبي واسم متوهج.</p>
            <p>• شارة «رفيق برو» + تعديل منشوراتك + الأسرة المشتركة + خزنة مفتوحة.</p>
            {viaFamily && <p className="mt-1 font-bold text-[#168B78]">• مفعّل لك تلقائياً عبر اشتراك الأسرة المشتركة.</p>}
          </div>

          {!isPro && pricing.showPlans && (
            <div className="space-y-3 rounded-2xl border border-slate-200/70 bg-[#F7F8F4] p-3 dark:border-[#1E4D54] dark:bg-[#0B1215]">
              {/* Payment method selector FIRST so currency below matches immediately */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button type="button" onClick={() => setSelMethod('instapay')} className={'flex items-center gap-2 rounded-xl border p-2.5 text-right ' + (selMethod === 'instapay' ? 'border-[#168B78] bg-white dark:bg-[#111C21]' : 'border-transparent bg-white/60 dark:bg-[#111C21]/60')}>
                  <InstaPayLogo className="h-5 w-5 shrink-0" />
                  <div><p className="font-bold">InstaPay</p><p className="text-[10px] text-slate-400">بالجنيه المصري</p></div>
                </button>
                <button type="button" onClick={() => setSelMethod('paypal')} className={'flex items-center gap-2 rounded-xl border p-2.5 text-right ' + (selMethod === 'paypal' ? 'border-[#168B78] bg-white dark:bg-[#111C21]' : 'border-transparent bg-white/60 dark:bg-[#111C21]/60')}>
                  <PayPalLogo className="h-5 w-5 shrink-0" />
                  <div><p className="font-bold">PayPal</p><p className="text-[10px] text-slate-400">بالدولار (USD)</p></div>
                </button>
              </div>

              {/* Plan cards showing ONLY the selected method's currency */}
              <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                {[
                  ['monthly', 'شهري', pricing.monthlyEgp, pricing.monthlyUsd],
                  ['quarterly', '3 شهور', pricing.quarterlyEgp, pricing.quarterlyUsd],
                  ['yearly', 'سنوي', pricing.yearlyEgp, pricing.yearlyUsd]
                ].map(([k, l, egp, usd]) => (
                  <button type="button" key={k} onClick={() => setSelPlan(k)} className={'rounded-xl p-2.5 transition ' + (selPlan === k ? 'border-2 border-[#168B78] bg-white shadow-sm dark:bg-[#111C21]' : 'bg-white/60 dark:bg-[#111C21]/60')}>
                    <p className="text-slate-500">{l}</p>
                    {selMethod === 'paypal'
                      ? <p className="mt-0.5 text-sm font-extrabold text-[#168B78] tabular-nums" dir="ltr">${usd}</p>
                      : <p className="mt-0.5 text-sm font-extrabold text-[#168B78] tabular-nums">{egp} ج</p>}
                  </button>
                ))}
              </div>

              <button type="button" onClick={openPaymentLink} className="rf-grad-btn flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold">
                <ExternalLink size={14} />
                ادفع الآن ({selMethod === 'paypal' ? `$${planDetails.usd} عبر PayPal` : `${planDetails.egp} ج عبر InstaPay`})
              </button>

              <div className="space-y-1.5 rounded-xl border border-[#168B78]/30 bg-white p-2.5 dark:bg-[#111C21]">
                <p className="text-[11px] font-bold text-[#123F46] dark:text-white">بعد التحويل، ابعتلنا الإثبات لتفعيل حسابك:</p>
                <button type="button" onClick={sendEmailProof} disabled={proofBusy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#123F46] py-2 text-xs font-bold text-[#F4B942]">
                  <Mail size={14} />{proofBusy ? 'جاري تسجيل الطلب...' : 'إرسال إثبات الدفع بالإيميل'}
                </button>
                {lastProofText && (
                  <button type="button" onClick={() => { navigator.clipboard?.writeText(lastProofText); setMsg({ type: 'ok', text: 'تم نسخ بيانات الإثبات للحافظة ✓' }) }} className="flex w-full items-center justify-center gap-1 rounded-xl bg-[#F7F8F4] py-1.5 text-[11px] font-bold text-[#168B78] dark:bg-[#0B1215]">
                    <Copy size={12} /> نسخ بيانات الإثبات لإرسالها يدوياً
                  </button>
                )}
              </div>
              {pricing.note && <p className="text-[10px] leading-5 text-slate-500 dark:text-slate-400">{pricing.note}</p>}
            </div>
          )}

          {isPro && (
            <div className="space-y-1.5 rounded-2xl border border-slate-200/70 bg-[#F7F8F4] p-3 text-xs dark:border-[#1E4D54] dark:bg-[#0B1215]">
              {startsAt && <div className="flex justify-between"><span className="text-slate-500">تاريخ البداية</span><span className="font-bold">{fmtDate(startsAt)}</span></div>}
              <div className="flex justify-between"><span className="text-slate-500">تاريخ الانتهاء</span><span className="font-bold">{fmtDate(expiresAt)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">المدة المتبقية</span><span className="inline-flex items-center gap-1 font-bold text-[#168B78] tabular-nums"><Clock size={13} /> {daysRemaining} يوم</span></div>
              {isExpiringSoon && <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-[#F4B942]/15 p-2 text-[11px] font-bold text-[#B45309] dark:text-[#F4B942]"><AlertTriangle size={14} /> اشتراكك قرب ينتهي خلال {daysRemaining} أيام.</p>}
            </div>
          )}

          <form onSubmit={handleRedeem} className="space-y-2">
            <label className="block text-xs font-bold text-[#123F46] dark:text-slate-200">تفعيل كود برومو</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Ticket size={15} className="absolute right-3 top-3 text-slate-400" />
                <input
                  value={code}
                  onChange={e => setCode(e.target.value.toUpperCase())}
                  placeholder="مثال: RAFEEQ-PRO-30"
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F8F4] py-2.5 pl-3 pr-9 text-xs font-bold uppercase outline-none focus:border-[#168B78] dark:border-[#1E4D54] dark:bg-[#0B1215]"
                />
              </div>
              <button type="submit" disabled={busy || code.trim().length < 4} className="rf-grad-btn shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-50">
                {busy ? 'جاري التفعيل...' : 'تفعيل'}
              </button>
            </div>
            {msg.text && (
              <p className={'flex items-center gap-1.5 text-xs font-semibold ' + (msg.type === 'ok' ? 'text-[#168B78]' : 'text-coral')}>
                {msg.type === 'ok' && <CheckCircle2 size={14} />}
                {msg.text}
              </p>
            )}
          </form>
        </div>
      )}
    </div>
  )
}
