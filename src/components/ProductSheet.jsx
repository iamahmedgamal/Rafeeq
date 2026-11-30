import { useEffect, useState } from 'react'
import { ExternalLink, Share2, X } from 'lucide-react'
import { alternativesFor, currentProductClassification, isValidProductImage, PRODUCT_CATEGORIES } from '../utils/products'
import { isValidHttpsUrl } from '../utils/dataValidation'
import { reportBarcodeMiss } from '../utils/barcodeMiss'
import { CPA_COMPLAINT_URL, rightsChecklist, changeReportCode, takeChangeReportSlot } from '../utils/productRights'
import { dmy } from '../utils/dateFormat.js'

// Bottom sheet shown when a product is tapped or a barcode is scanned.
// Same record the directory card uses; everything the record holds is on one screen.
const BADGE = {
  listed: ['مقاطعة', 'Boycott', 'bg-rose-100 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200'],
  unknown: ['معندناش معلومات كفاية لتحديد موقفه', 'Not enough information to determine its boycott status', 'bg-amber-100 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200']
}
const link = 'inline-flex items-center gap-1 break-words font-bold text-brand underline dark:text-mint'
const productLogo = value => /^\/product-logos\/[A-Za-z0-9._-]+\.(?:webp|png|jpe?g)$/i.test(String(value || '').trim()) ? String(value).trim() : ''

export default function ProductSheet({ row, criteria, lang = 'ar', onClose, onShare, sharing }) {
  const en = lang === 'en'
  const tr = (ar, english) => en ? english : ar
  const [reportState, setReportState] = useState('')
  useEffect(() => {
    const onKey = event => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previous }
  }, [onClose])
  if (!row) return null
  const reportCode = changeReportCode(row)
  const sendChangeReport = async () => { if (reportState === 'sending') return; if (!takeChangeReportSlot()) { setReportState('limit'); return } setReportState('sending'); const r = await reportBarcodeMiss(reportCode); setReportState(r === 'failed' ? 'failed' : 'sent') }
  const raw = currentProductClassification(row, criteria)
  const classification = raw === 'reviewed' ? 'unknown' : raw
  const [badgeAr, badgeEn, tone] = BADGE[classification] || BADGE.unknown
  const displayName = ((en ? row.nameEn : row.name) || row.name || row.nameEn || '').trim()
  const secondaryName = ((en ? row.name : row.nameEn) || '').trim()
  const imageSrc = isValidProductImage(row.imageUrl) ? row.imageUrl.trim() : productLogo(row.logo)
  const category = PRODUCT_CATEGORIES[row.category] ? PRODUCT_CATEGORIES[row.category][en ? 1 : 0] : ''
  const brandLevel = Boolean(row.brand) && displayName.toLowerCase() === String(row.brand).trim().toLowerCase()
  const barcodeText = String(row.gtin || '').replace(/^0(?=\d{13}$)/, '')
  const facts = [
    [tr('العلامة التجارية', 'Brand'), row.brand],
    [tr('الشركة الأم', 'Parent company'), row.parent],
    [tr('بلد المنشأ', 'Country of origin'), row.origin],
    [tr('التصنيع', 'Manufacture'), row.manufacture],
    [tr('الملكية', 'Ownership'), row.ownership],
    [tr('الباركود', 'Barcode'), barcodeText]
  ].filter(([, value]) => String(value || '').trim())
  const hasSource = isValidHttpsUrl(row.source)
  const hasCampaignSource = isValidHttpsUrl(row.campaignSource)
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" role="presentation" onClick={onClose}>
    <div role="dialog" aria-modal="true" aria-labelledby="product-sheet-title" onClick={event => event.stopPropagation()}
      className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl border-t border-line bg-white px-4 pb-7 pt-2.5 shadow-[0_-12px_40px_rgba(0,0,0,0.22)] dark:border-night-line dark:bg-night-2">
      <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line dark:bg-night-line" aria-hidden="true"/>
      <div className="flex items-start gap-3">
        {imageSrc
          ? <img src={imageSrc} alt={row.brand || row.name || ''} className="h-16 w-16 shrink-0 rounded-2xl border border-line bg-white object-contain p-1.5 dark:border-night-line dark:bg-[#F1F3F2]/90" onError={event => { event.currentTarget.style.display = 'none' }}/>
          : <span aria-hidden="true" className={'grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-2xl font-extrabold ' + (classification === 'listed' ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200' : 'bg-slate-100 text-slate-600 dark:bg-night dark:text-slate-300')}>{(displayName || '?').slice(0, 1)}</span>}
        <div className="min-w-0 flex-1">
          <h2 id="product-sheet-title" dir="auto" className="text-xl font-extrabold leading-snug text-nile dark:text-white">{displayName}</h2>
          {secondaryName && secondaryName !== displayName && <p dir="auto" className="mt-0.5 text-sm font-medium text-slate-500 dark:text-slate-400">{secondaryName}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className={'rounded-full px-2.5 py-0.5 font-bold ' + tone}>{en ? badgeEn : badgeAr}</span>
            {category && <span className="font-medium text-slate-500 dark:text-slate-400">{category}</span>}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label={tr('إغلاق', 'Close')} className="rf-tap -me-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-paper dark:text-slate-300 dark:hover:bg-night"><X size={18}/></button>
      </div>
      {brandLevel && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">{tr('ده سجل على مستوى العلامة، مش منتج بعينه.','This is a brand-level record, not one specific product.')}</p>}
      {!!facts.length && <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-2xl bg-paper p-3 text-xs dark:bg-night">
        {facts.map(([name, value]) => <div key={name} className="min-w-0">
          <dt className="font-semibold text-slate-500 dark:text-slate-400">{name}</dt>
          <dd className="mt-0.5 break-words font-bold text-nile dark:text-white" dir={name === tr('الباركود', 'Barcode') ? 'ltr' : 'auto'}>{value}</dd>
        </div>)}
      </dl>}
      {classification !== 'unknown' && (row.campaign || row.reason) && <div className="mt-3 rounded-2xl border border-rose-100 bg-rose-50/70 p-3 text-xs dark:border-rose-900/40 dark:bg-rose-950/20">
        <p className="font-bold text-rose-900 dark:text-rose-200">{tr('سبب التصنيف', 'Why it is listed')}</p>
        {row.reason && <p className="mt-1 leading-6 text-slate-700 dark:text-slate-200">{row.reason}</p>}
        {row.campaign && <p className="mt-1 text-slate-600 dark:text-slate-300">{row.campaign}</p>}
        {hasCampaignSource && <a className={link} href={row.campaignSource} target="_blank" rel="noreferrer">{tr('مصدر الحملة', 'Campaign source')}</a>}
      </div>}
      {classification !== 'unknown' && !!alternativesFor(row).items.length && <div className="mt-3 rounded-2xl bg-emerald-50/70 p-3 text-xs dark:bg-emerald-950/20">
        <p className="font-bold text-emerald-900 dark:text-emerald-200">{alternativesFor(row).categoryLevel ? tr('بدائل مصرية في نفس القسم:', 'Egyptian alternatives in the same category:') : tr('بدائل مذكورة في سجل المراجعة (مش تقييم حالي):', 'Alternatives named in the review record (not a current assessment):')}</p>
        <ul className="mt-1.5 space-y-1.5">{alternativesFor(row).items.map(item => <li key={item.name + item.source}>
          <a className={link} href={item.source} target="_blank" rel="noreferrer">{item.name}</a>
          {item.reason && <span className="text-slate-600 dark:text-slate-300"> — {item.reason}</span>}
        </li>)}</ul>
      </div>}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
        {row.verifiedAt && <span>{tr('آخر مراجعة', 'Last reviewed')} <bdi>{dmy(row.verifiedAt)}</bdi></span>}
        {hasSource && <a className={link} href={row.source} target="_blank" rel="noreferrer"><ExternalLink size={13}/>{tr('مصدر بيانات المنتج', 'Product source')}</a>}
      </div>
      {!!reportCode && <div className="mt-3 text-xs">
        <button type="button" data-testid="product-changed-report" disabled={reportState === 'sending' || reportState === 'sent'} onClick={sendChangeReport} className="rf-tap font-bold text-brand underline disabled:opacity-60 dark:text-mint">{tr('المعلومة دي اتغيّرت؟ بلّغنا', 'Has this changed? Tell us')}</button>
        {reportState === 'sent' && <p role="status" className="mt-1 text-emerald-700 dark:text-emerald-300">{tr('وصل للمراجعة. شكرًا.', 'Sent for review. Thank you.')}</p>}
        {reportState === 'limit' && <p role="status" className="mt-1 text-slate-600 dark:text-slate-300">{tr('وصلت للحد النهارده. جرّب بكرة.', 'Daily limit reached. Try tomorrow.')}</p>}
        {reportState === 'failed' && <p role="status" className="mt-1 text-red-700 dark:text-red-300">{tr('ما اتبعتش. جرّب تاني بعد شوية.', 'Not sent. Try again in a moment.')}</p>}
      </div>}
      <details data-testid="consumer-rights" className="mt-3 rounded-2xl bg-paper p-3 text-xs dark:bg-night">
        <summary className="cursor-pointer font-bold text-nile dark:text-white">{tr('حقوقك كمستهلك لو فيه مشكلة', 'Your rights if something is wrong')}</summary>
        <ol className="mt-2 list-decimal space-y-1 ps-5 leading-6 text-slate-700 dark:text-slate-200">{rightsChecklist(en).map(item => <li key={item}>{item}</li>)}</ol>
        <a className={link + ' mt-2'} href={CPA_COMPLAINT_URL} target="_blank" rel="noreferrer"><ExternalLink size={13}/>{tr('إزاي تقدّم شكوى (جهاز حماية المستهلك)', 'How to file a complaint (Consumer Protection Agency)')}</a>
      </details>
      {hasSource && row.verifiedAt && onShare && <button type="button" disabled={Boolean(sharing)} onClick={() => onShare(row, classification)} className="rf-tap mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
        <Share2 size={15}/>{sharing === row.id ? tr('جاري تجهيز البطاقة…', 'Generating card…') : tr('شارك بطاقة المنتج', 'Share product card')}
      </button>}
    </div>
  </div>
}
