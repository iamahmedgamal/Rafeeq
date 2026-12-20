import { useState } from 'react'
import { useBrandReference } from '../utils/useBrandReference'
import { brandLogoFor } from '../data/brandLogos'
import { brandAliasesFor, canonicalBrandKey } from '../data/brandAliases'
import { brandPresentation, brandCardPresentation, brandProminenceRank, brandReferenceMatches } from '../utils/brandPresentation'
import BrandMark from './BrandMark'
import { arDate } from '../utils/dateFormat.js'

const link = 'break-words font-bold text-brand underline dark:text-mint'
// A source is a link only when it is a real https address. Anything else (empty, null, a bare domain,
// a dead path) renders as plain text, so no row can print an anchor that goes nowhere.
export const officialHref = value => { const v = typeof value === 'string' ? value.trim() : ''; return /^https:\/\/\S+$/i.test(v) ? v : '' }
const noSource = (tr) => tr('مفيش صفحة رسمية منشورة','No official page published')
export const BRAND_STATUS_TONES = {
  boycott: 'border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/40 dark:bg-rose-950/40 dark:text-rose-200',
  pressure: 'bg-orange-100 text-orange-950',
  unknown: 'bg-slate-200 text-slate-800',
  clear: 'border border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-950/40 dark:text-emerald-200',
}
export function BrandSourceDetails({ row, tr }) {
  const status = brandPresentation(row)
  const logo = row ? brandLogoFor(canonicalBrandKey(row.brand)) : null
  return <div className="space-y-2 text-xs leading-6">
    <p className="font-bold">{tr('ليه الحالة دي؟', 'Why this status?')}</p>{(status.ar || status.en) && <p className="font-semibold">{tr(status.ar,status.en)}</p>}
    <p>{tr(...status.reason)}</p>
    {status.tone==='pressure'&&<p className="rounded-lg border border-line p-2">{tr('رفيق بيعرضها «مقاطعة» حسب سياسة الدليل، من غير تصنيف جزئي. المصدر نفسه بيفرّق بين أهداف الضغط ودعوة المقاطعة الكاملة، وبيذكر المقاطعة عند وجود بدائل معقولة. ده شرح نطاق المصدر، مش تصنيف نص نص.','Rafeeq labels this Boycott under its directory policy, without a partial label. The source distinguishes pressure targets from complete boycott calls and mentions boycotts where reasonable alternatives exist. This preserves the source scope.')}</p>}
    {row?.relationship&&<p className="rounded-lg border border-line p-2">{row.relationship.relationship ? row.relationship.relationship + ' ' : ''}{officialHref(row.relationship.source)?<a className={link} href={officialHref(row.relationship.source)} target="_blank" rel="noreferrer">{tr('مصدر التبعية والملكية','Ownership source')}</a>:<span>{noSource(tr)}</span>} · <bdi>{arDate(row.relationship.checkedAt)}</bdi></p>}
    {row?.identityNoteAr && <p>{tr(row.identityNoteAr, row.identityNoteEn)}</p>}
    {row && <><p>{tr('الشركة أو العلامة في المصدر:', 'Company or brand in the source:')} <bdi>{row.company}</bdi></p><p>{tr('آخر مراجعة للمصدر:', 'Source checked:')} <bdi className="whitespace-nowrap">{arDate(status.checkedAt)}</bdi></p>{officialHref(row.source)?<a className={link} href={officialHref(row.source)} target="_blank" rel="noreferrer">{tr('افتح المصدر واقرأ التفاصيل', 'Open the source and read more')}</a>:<span>{noSource(tr)}</span>}{logo && <p className="pt-1">{officialHref(logo.source)?<a className={link} href={officialHref(logo.source)} target="_blank" rel="noreferrer">{tr('مصدر الشعار', 'Logo source')}</a>:<span>{noSource(tr)}</span>}</p>}{logo?.provenance === 'first-party' && <p className="text-xs text-slate-500">{tr('من مصدر الشركة للتعريف بها. المصدر مش ترخيص إعادة استخدام مستقل، وحقوق العلامة لأصحابها.', 'From a company source for identification. Provenance is not a separate reuse license; trademark rights remain with the owner.')}</p>}</>}
  </div>
}

export default function BrandReference({ tr }) {
  const BOYCOTT_BRAND_REFERENCE = useBrandReference()
  const [term, setTerm] = useState('')
  const [expanded, setExpanded] = useState(false)
  const rows = BOYCOTT_BRAND_REFERENCE.filter(row => brandReferenceMatches(row, term)).sort((a, b) => (term.trim() ? 0 : brandProminenceRank(a.brand) - brandProminenceRank(b.brand)) || Number(Boolean(brandLogoFor(canonicalBrandKey(b.brand)))) - Number(Boolean(brandLogoFor(canonicalBrandKey(a.brand)))))
  const shown = term.trim() || expanded ? rows : rows.slice(0, 8)
  return <section className="space-y-3 rounded-3xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2" aria-label={tr('الشركات والعلامات ومصادر المقاطعة', 'Companies, brands and boycott sources')}>
    <div><h2 className="text-base font-extrabold text-nile dark:text-white">{tr('الشركات والعلامات', 'Companies and brands')}</h2><p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-300">{tr('اختار الشركة عشان تشوف السبب والمصدر وتاريخ المراجعة. اللي من غير حكم معلوماتنا عنه مش كفاية، وده مش حكم بعدم المقاطعة.', 'Open a company for its reason, source and review date. Unconfirmed means not enough evidence, not not-boycotted.')}</p></div>
    <input className="min-h-11 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm dark:border-night-line dark:bg-night" type="search" value={term} maxLength={60} onChange={event => setTerm(event.target.value)} aria-label={tr('ابحث عن شركة بالعربي أو الإنجليزي', 'Search a company in Arabic or English')} placeholder={tr('مثال: ماكدونالدز أو McDonalds', 'e.g. McDonalds or ماكدونالدز')} />
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{shown.map(row => {
      const status = brandCardPresentation(row), arabic = brandAliasesFor(row.brand).find(value => /[\u0600-\u06ff]/.test(value) && canonicalBrandKey(value) !== canonicalBrandKey(row.brand))
      return <details key={row.brand + row.tier} className="group min-w-0 rounded-2xl border border-line p-3 open:col-span-full dark:border-night-line">
        <summary className="flex cursor-pointer list-none flex-col items-center gap-2 text-center group-open:flex-row group-open:flex-wrap group-open:text-start">
          <BrandMark brand={row.brand} />
          <span className="text-sm font-extrabold text-nile dark:text-white" dir="auto">{row.brand}</span>
          {arabic && <span className="text-xs text-slate-500">{arabic}</span>}
          {(status.ar || status.en) && <span className={'rounded-lg px-2 py-1 text-xs font-bold leading-5 ' + BRAND_STATUS_TONES[status.tone]}>{tr(status.ar, status.en)}</span>}
        </summary>
        <div className="mt-3 border-t border-line pt-3 dark:border-night-line"><BrandSourceDetails row={row} tr={tr} /></div>
      </details>
    })}</div>
    {!rows.length && <p role="status" className="text-sm">{tr('لا توجد في قوائم المقاطعة اللي بنراجعها.', 'Not on the boycott lists we review.')}</p>}
    {!term.trim() && rows.length > shown.length && <button className={link + ' text-sm'} type="button" onClick={() => setExpanded(true)}>{tr('عرض كل الشركات', 'Show all companies')}</button>}
    <p className="text-xs leading-5 text-slate-500">{tr('الشعارات للتعريف بالشركات فقط، ولا تعني رعاية أو تأييدًا. حقوق العلامات لأصحابها.', 'Logos identify companies only and do not imply sponsorship or endorsement. Trademarks belong to their owners.')}</p>
  </section>
}
