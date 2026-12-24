import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Flag, Lightbulb, Share2, X } from 'lucide-react'
import { alternativesFor, currentProductClassification, isValidProductImage, nameLineExtras, PRODUCT_CATEGORIES, productBrandFallback } from '../utils/products'
import { brandCardPresentation } from '../utils/brandPresentation.js'
import { isValidHttpsUrl } from '../utils/dataValidation'
import { reportBarcodeMiss } from '../utils/barcodeMiss'
import { CPA_COMPLAINT_URL, rightsChecklist, changeReportTarget, sendProductReport, takeChangeReportSlot } from '../utils/productRights'
import { arDate } from '../utils/dateFormat.js'
import SourcesLink from './SourcesLink'
import SuggestionSheet from './SuggestionSheet'

// Bottom sheet shown when a product is tapped or a barcode is scanned.
// Same record the directory card uses; everything the record holds is on one screen.
const BADGE = {
  listed: ['مقاطعة', 'Boycott', 'bg-rose-100 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200'],
  unknown: ['', '', 'bg-slate-100 text-slate-700 dark:bg-night dark:text-slate-300']
}
const link = 'inline-flex items-center gap-1 break-words font-bold text-brand underline dark:text-mint'
const productLogo = value => /^\/product-logos\/[A-Za-z0-9._-]+\.(?:webp|png|jpe?g)$/i.test(String(value || '').trim()) ? String(value).trim() : ''

export default function ProductSheet({ row, criteria, lang = 'ar', onClose, onShare, sharing, scan = false, onReport = reportBarcodeMiss }) {
  const en = lang === 'en'
  const tr = (ar, english) => en ? english : ar
  const [reportState, setReportState] = useState('')
  const [sugOpen, setSugOpen] = useState(false)
  useEffect(() => {
    const onKey = event => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previous }
  }, [onClose])
  if (!row) return null
  // The report about this product travels with the two things that say which product it is: the barcode
  // from the record and the name this card prints. Nothing about the person goes with it.
  const reportTarget = changeReportTarget(row)
  const sendReport = async () => {
    if (!reportTarget || reportState === 'sending') return
    setReportState('sending')
    setReportState(await sendProductReport(row, { report: onReport, slot: takeChangeReportSlot }))
  }
  const raw = currentProductClassification(row, criteria)
  const classification = raw === 'reviewed' ? 'unknown' : raw
  // A product with no current verdict of its own used to print nothing about its maker, even when the
  // maker's row was right there in the brand reference. Withholding that is the worse failure: the block
  // names the brand it is talking about, so its verdict can never be read as a verdict on this product.
  const brandRow = productBrandFallback(row, criteria)
  const brandVerdict = brandRow ? brandCardPresentation(brandRow) : null
  const brandRuled = !!brandVerdict && brandVerdict.tone !== 'unknown' && !brandVerdict.needsReview
  const brandSource = isValidHttpsUrl(brandRow?.source) ? brandRow.source : ''
  const brandHost = (() => { try { return new URL(brandSource).hostname.replace(/^www\./, '') } catch { return '' } })()
  const brandReviewedAt = arDate(brandRow?.checkedAt || '')
  const [badgeAr, badgeEn, tone] = BADGE[classification] || BADGE.unknown
  const displayName = ((en ? row.nameEn : row.name) || row.name || row.nameEn || '').trim()
  const secondaryName = nameLineExtras(displayName, (en ? row.name : row.nameEn) || '')
  const imageSrc = isValidProductImage(row.imageUrl) ? row.imageUrl.trim() : productLogo(row.logo)
  const category = PRODUCT_CATEGORIES[row.category] ? PRODUCT_CATEGORIES[row.category][en ? 1 : 0] : ''
  const brandLevel = Boolean(row.brand) && displayName.toLowerCase() === String(row.brand).trim().toLowerCase()
  const barcodeText = String(row.gtin || '').replace(/^0(?=\d{13}$)/, '')
  const hasSource = isValidHttpsUrl(row.source)
  const hasCampaignSource = isValidHttpsUrl(row.campaignSource)
  // Portaled to the body like the trains sheets: a position:fixed box inside the tab's transformed page container
  // (rf-page-enter carries a transform) is laid out against that box, not the screen, so this sheet was opening
  // 1,767px down the page and the person saw nothing when they tapped a product.
  const sheet = <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" role="presentation" onClick={onClose}>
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
          {scan && barcodeText && <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">{tr('باركود ','Barcode ')}<bdi>{barcodeText}</bdi></p>}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            {(brandRuled || badgeAr || badgeEn) && <span className={'rounded-full px-2.5 py-0.5 font-bold ' + tone}>{brandRuled ? tr('الحكم على العلامة', 'Brand verdict') : (en ? badgeEn : badgeAr)}</span>}
          </div>
          {/* No explanatory line under a product (Ahmed, 20 Dec 2026). A brand outside the reference shows no verdict
              badge and no sentence at all: any sentence about the reference puts a verdict back into a place that has
              none. The path that speaks is the one for a barcode that is not in the directory yet. What is still said
              is the one case that has no brand to look up, and it says only that. */}
          {classification === 'unknown' && !brandRuled && !row.brand && <p className="mt-2 text-xs font-semibold text-slate-600 dark:text-slate-300">{
            tr('معندناش براند متحقق للمنتج ده، فمقدرناش نقيّمه.', 'We have no verified brand for this product, so we could not assess it.')
          }</p>}
        </div>
        <button type="button" onClick={onClose} aria-label={tr('إغلاق', 'Close')} className="rf-tap grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-paper dark:text-slate-300 dark:hover:bg-night"><X size={18}/></button>
      </div>
      {brandRuled && <div className="mt-3 rounded-2xl border border-line bg-paper p-3 text-xs dark:border-night-line dark:bg-night">
        <p className="font-bold text-nile dark:text-white">{tr('العلامة ', 'Brand ')}<bdi>{brandRow.brand}</bdi>: <span>{en ? brandVerdict.en : brandVerdict.ar}</span></p>
        <p className="mt-1 font-semibold text-slate-600 dark:text-slate-300">{tr('الحكم ده على العلامة، مش على المنتج ده.', "This verdict is the brand's, not this product's.")}</p>
        {brandSource && <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          {/* 10 Dec 2026 (Ahmed, item 13): the brand verdict prints where it came from, not a link to it; the page
              and its reading day are listed on the sources page. */}
          <bdi dir="ltr">{brandHost || tr('المصدر', 'Source')}</bdi>
          {brandReviewedAt && <span className="text-slate-500 dark:text-slate-400">{tr('آخر مراجعة ', 'Last reviewed ')}<bdi dir="auto">{brandReviewedAt}</bdi></span>}
        </div>}
      </div>}
      {brandLevel && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">{tr('ده سجل على مستوى العلامة، مش منتج بعينه.','This is a brand-level record, not one specific product.')}</p>}
      {!scan && classification !== 'unknown' && (row.campaign || row.reason) && <div className="mt-3 rounded-2xl border border-rose-100 bg-rose-50/70 p-3 text-xs dark:border-rose-900/40 dark:bg-rose-950/20">
        <p className="font-bold text-rose-900 dark:text-rose-200">{tr('سبب التصنيف', 'Why it is listed')}</p>
        {row.reason && <p className="mt-1 leading-6 text-slate-700 dark:text-slate-200">{row.reason}</p>}
        {row.campaign && <p className="mt-1 text-slate-600 dark:text-slate-300">{row.campaign}</p>}
        {hasCampaignSource && <a className={link} href={row.campaignSource} target="_blank" rel="noreferrer">{tr('مصدر الحملة', 'Campaign source')}</a>}
      </div>}
      {!scan && classification !== 'unknown' && !!alternativesFor(row).items.length && <div className="mt-3 rounded-2xl bg-emerald-50/70 p-3 text-xs dark:bg-emerald-950/20">
        <p className="font-bold text-emerald-900 dark:text-emerald-200">{alternativesFor(row).categoryLevel ? tr('بدائل مصرية في نفس القسم:', 'Egyptian alternatives in the same category:') : tr('بدائل مذكورة في سجل المراجعة (مش تقييم حالي):', 'Alternatives named in the review record (not a current assessment):')}</p>
        <ul className="mt-1.5 space-y-1.5">{alternativesFor(row).items.map(item => <li key={item.name + item.source}>
          {/* The alternative's own name, then why it was named: a reason with no product next to it is a line the
              person cannot act on. */}
          <span className="font-semibold text-emerald-900 dark:text-emerald-200">{item.name}</span>
          {item.reason && <span className="text-slate-600 dark:text-slate-300"> — {item.reason}</span>}
        </li>)}</ul>
      </div>}
      {/* When the maker's record is the one on the card, the product's own source and its older review
          date come off: two sources and two dates for one card is a page arguing with itself. */}
      {!brandRuled && <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
        <SourcesLink lang={lang} className="text-xs" />
        {/* A source with no date says nothing about how current the record is. The record carries the day
            it was verified, so the sheet prints it next to the source as its own field, never inside a
            sentence, in words, like every other date on the screen. */}
        {hasSource && row.verifiedAt && <span className="text-slate-500 dark:text-slate-400">{tr('آخر مراجعة ', 'Last reviewed ')}<bdi dir="auto">{arDate(row.verifiedAt)}</bdi></span>}
      </div>}
      {hasSource && row.verifiedAt && onShare && <button type="button" disabled={Boolean(sharing)} onClick={() => onShare(row, classification)} className="rf-tap mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">
        <Share2 size={15}/>{sharing === row.id ? tr('جاري تجهيز البطاقة…', 'Generating card…') : tr('شارك بطاقة المنتج', 'Share product card')}
      </button>}
      {reportTarget && <div className="mt-3 text-xs">
        {reportState === '' && <button type="button" onClick={sendReport} className="rf-tap inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line px-3 py-2 font-bold text-slate-600 dark:border-night-line dark:text-slate-300">
          <Flag size={14} aria-hidden="true"/>{tr('بلّغ إن فيه حاجة غلط في بيانات المنتج', 'Report something wrong with this product')}
        </button>}
        {reportState === 'sending' && <p role="status" className="text-center font-semibold text-slate-600 dark:text-slate-300">{tr('جاري التبليغ…', 'Sending…')}</p>}
        {reportState === 'sent' && <p role="status" className="rounded-xl bg-mint-wash/60 p-2.5 font-bold text-nile dark:bg-brand/15 dark:text-mint">{tr('وصل البلاغ ومعاه اسم المنتج والباركود من حسابك، وإحنا عارفين مين بلّغ.', 'Sent from your account with the product name and barcode, so we know who reported it.')}</p>}
        {reportState === 'limit' && <p role="status" className="rounded-xl bg-amber-50 p-2.5 font-semibold text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">{tr('وصلنا الحد اليومي للبلاغات من الجهاز ده. جرّب تاني بكرة.', 'The daily report limit for this device is reached. Try again tomorrow.')}</p>}
        {reportState === 'failed' && <p role="alert" className="rounded-xl bg-rose-50 p-2.5 font-semibold text-rose-800 dark:bg-rose-950/30 dark:text-rose-200">{tr('البلاغ ما اتبعتش. اتأكد من النت وجرّب تاني.', 'It did not send. Check your connection and try again.')}</p>}
      </div>}
      <button type="button" onClick={() => setSugOpen(true)} className="rf-tap mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line px-3 py-2 text-xs font-bold text-slate-600 dark:border-night-line dark:text-slate-300">
        <Lightbulb size={14} aria-hidden="true"/>{tr('اقترح تعديل على بيانات المنتج (مع التفاصيل)', 'Suggest a correction with details')}
      </button>
      {sugOpen && <SuggestionSheet open onClose={() => setSugOpen(false)} initialType="edit" target={{ kind: 'product', id: row.id || row.gtin || '', label: displayName }} lang={lang} />}
    </div>
  </div>
  // The sheet goes through a portal in the browser so the transformed tab container cannot trap it; a render with
  // no DOM (the server-side markup tests) keeps the plain tree.
  return typeof document === 'undefined' ? sheet : createPortal(sheet, document.body)
}
