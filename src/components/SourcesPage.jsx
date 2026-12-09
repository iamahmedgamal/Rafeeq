import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { BUILTIN } from '../data/services.js'
import MAP from '../data/serviceSourceMap.js'
import { arDate } from '../utils/dateFormat.js'
import { hostOf, catalogueName } from '../utils/officialLinks.js'
import { feeSourceHref, feeStateOf } from '../utils/feeState.js'

// Every source the app holds, in one place. The service screens show the papers, the fees and one link to the
// authority; where each number and each line came from lives here, so a citation is never printed twice and a
// missing one is visible as missing instead of being filled with something plausible.
const SERVICES = (MAP && MAP.services) || {}
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))

function feeSources(service) {
  const out = []
  const take = list => {
    for (const f of Array.isArray(list) ? list : []) {
      const url = feeSourceHref(f) || ''
      const date = isDate(f.sourceDate) ? f.sourceDate : ''
      const state = feeStateOf(f)
      if (url || date || state) out.push({ label: String(f.label || ''), url, date, state })
    }
  }
  take(service.fees)
  for (const v of Array.isArray(service.variants) ? service.variants : []) take(v.fees)
  // One page, one sentence about that page: when several fees were read off the same undated page, the
  // explanation is printed against the first of them instead of repeating under every fee.
  const said = new Set()
  for (const fee of out) {
    if (!fee.state) continue
    const key = [fee.url || '', fee.state.badge, fee.state.line].join('|')
    if (said.has(key)) fee.state = null
    else said.add(key)
  }
  return out
}

export default function SourcesPage({ lang = 'ar' }) {
  const [query, setQuery] = useState('')
  const en = lang === 'en'
  const rows = useMemo(() => BUILTIN.map(service => {
    const entry = SERVICES[service.id] || {}
    // A page the map marks noPage was checked and does not back the service - a «قريباً» page is not a source,
    // so it is named in the note and never offered as a link.
    const page = !service.noPage && entry.page && /^https:\/\//.test(String(entry.page.url || '')) ? entry.page : null
    // A page the flag rules out is still a page somebody read on a day: hiding it left the note quoting a read date
    // for a page the row never showed, and the absence sentence then read as "no source at all" while the fees
    // under it each carried their own page. It is named as what it is instead of disappearing.
    const readPage = !page && entry.page && /^https:\/\//.test(String(entry.page.url || '')) ? entry.page : null
    const lines = (Array.isArray(entry.kept) ? entry.kept : []).map(k => ({ text: String(k.text || ''), sources: Array.isArray(k.sources) ? k.sources : [] }))
    const fees = feeSources(service)
    return {
      id: service.id,
      name: service.name,
      page,
      readPage,
      lines,
      fees,
      // Whether the row shows a source of its own somewhere below: a missing service page must not be printed as
      // "this service has no source" when a fee or a document line right under it names its page.
      sourced: lines.some(l => l.sources.length > 0) || fees.some(f => f.url),
      note: String(service.noPage ? (service.noPageNote || entry.screenKept || '') : (service.sourceNote || entry.screenKept || '')),
      manual: service.contentEdit && service.contentEdit.verification === 'unconfirmed'
        ? { url: /^https:\/\//.test(String(service.contentEdit.sourceUrl || '')) ? service.contentEdit.sourceUrl : '', note: String(service.contentEdit.source || ''), date: isDate(String(service.contentEdit.recordedAt || '').slice(0, 10)) ? String(service.contentEdit.recordedAt).slice(0, 10) : '' }
        : null,
      hosts: [page && hostOf(page.url), ...(Array.isArray(service.extraSources) ? service.extraSources.map(hostOf) : [])].filter(Boolean),
      // 9 Dec, Ahmed: the page said «كل سطر معاه تاريخ قراءة صفحته» and the collapsed rows showed a service and a
      // host only, so the date lived one tap deeper than the sentence promised. The row now carries it.
      read: page && isDate(page.readDate) ? page.readDate : ''
    }
  }), [])
  const term = query.trim().toLowerCase()
  const shown = term ? rows.filter(row => {
    const hay = [row.name, row.page ? hostOf(row.page.url) : '', ...row.hosts, ...row.lines.map(l => l.text), ...row.fees.map(f => f.label + ' ' + f.url), row.note].join(' ').toLowerCase()
    return hay.includes(term)
  }) : rows
  // A page on the portal or the service-centre directory is not the body's own page, so it is counted apart
  // and named for what it is on its row, the same way the service screen names it.
  const isCataloguePage = r => !!(r.page && catalogueName(hostOf(r.page.url)))
  const totals = rows.reduce((a, r) => ({ lines: a.lines + r.lines.length, fees: a.fees + r.fees.length, bodyPages: a.bodyPages + (r.page && !isCataloguePage(r) ? 1 : 0), cataloguePages: a.cataloguePages + (isCataloguePage(r) ? 1 : 0) }), { lines: 0, fees: 0, bodyPages: 0, cataloguePages: 0 })
  return <div className="space-y-3 text-xs leading-7 text-slate-600 dark:text-slate-300">
    <p className="rounded-2xl bg-mint-wash/60 p-3 font-bold text-nile dark:bg-brand/15 dark:text-mint">
      {en ? 'Every source behind every line, in one place.' : 'كل مصدر وراء كل سطر، في مكان واحد.'}
    </p>
    <p data-testid="sources-totals">
      {en ? `${totals.bodyPages} services with a page on the body's own site · ${totals.cataloguePages} with a page on a portal or a directory only · ${totals.lines} document lines sourced · ${totals.fees} fees with a page or a date`
        : `${totals.bodyPages} خدمة ليها صفحة على موقع الجهة · ${totals.cataloguePages} صفحتها على بوابة أو دليل بس · ${totals.lines} سطر موثّق · ${totals.fees} رسم ليه صفحة أو تاريخ`}
    </p>
    <label className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-3 dark:border-night-line dark:bg-night-2">
      <Search size={15} aria-hidden="true" />
      <input data-testid="sources-search" value={query} onChange={e => setQuery(e.target.value)} placeholder={en ? 'Search a service, a site or a line' : 'دوّر على خدمة، موقع، أو سطر'}
        className="w-full bg-transparent py-2 text-sm outline-none" />
    </label>
    <p>{en ? 'A page being linked does not confirm that a fee or a procedure is current. Each line carries the date its page was read.' : 'وجود الرابط مش تأكيد إن الرسم أو الإجراء ساري. كل سطر معاه تاريخ قراءة صفحته.'}</p>
    <ul className="space-y-2">
      {shown.map(row => <li key={row.id} className="rounded-xl border border-line dark:border-night-line">
        <details data-testid={'sources-service-' + row.id}>
          <summary className="flex min-h-12 cursor-pointer items-start justify-between gap-2 p-3 font-bold text-nile dark:text-white">
            <span className="min-w-0">{row.name}</span>
            <span className="shrink-0 text-end text-xs font-normal text-slate-500 dark:text-slate-400">
              {row.page ? hostOf(row.page.url) : (en ? 'no page' : 'مفيش صفحة')}
              {row.page && <span data-testid="sources-row-date" className="mt-0.5 block">{row.read ? (en ? 'read ' : 'اتقرأت ') + arDate(row.read) : (en ? 'no read date' : 'مفيش تاريخ قراءة')}</span>}
            </span>
          </summary>
          <div className="space-y-2 px-3 pb-3">
            {row.page
              ? <p data-testid="sources-page-line">
                  <a href={row.page.url} target="_blank" rel="noreferrer" className="break-words font-bold text-brand underline dark:text-mint">{String(row.page.title || hostOf(row.page.url))}</a>
                  {' · '}{isCataloguePage(row) ? <>{catalogueName(hostOf(row.page.url))} (<bdi dir="ltr">{hostOf(row.page.url)}</bdi>)</> : <bdi dir="ltr">{hostOf(row.page.url)}</bdi>}
                  {' · '}{isDate(row.page.readDate) ? (en ? 'read ' : 'اتقرأت ') + arDate(row.page.readDate) : (en ? 'no read date' : 'مفيش تاريخ قراءة')}
                </p>
              : <p data-testid="sources-no-page" className="text-amber-800 dark:text-amber-200">
                  {row.sourced
                    ? (en ? 'No published page explains this service. Every row below carries the page its figure was read from.' : 'مفيش صفحة منشورة بتشرح الخدمة دي. كل رقم تحت معاه الصفحة اللي اتقرأ منها.')
                    : (en ? 'No published page for this service, and no other source in the record.' : 'مفيش صفحة منشورة للخدمة دي، ومفيش مصدر تاني في السجل.')}
                </p>}
            {row.readPage && <p data-testid="sources-read-page" className="text-slate-500 dark:text-slate-400">
              {en ? 'The page that was read: ' : 'الصفحة اللي اتقرأت: '}
              <a href={row.readPage.url} target="_blank" rel="noreferrer" className="break-words underline"><bdi dir="ltr">{hostOf(row.readPage.url)}</bdi></a>
              {isDate(row.readPage.readDate) ? <> {' · '}{en ? 'read ' : 'اتقرأت '}{arDate(row.readPage.readDate)}</> : <> {' · '}{en ? 'no read date' : 'مفيش تاريخ قراءة'}</>}
              {' — '}{en ? 'it does not explain this service.' : 'مش بتشرح الخدمة دي.'}
            </p>}
            {row.note && <p className="text-slate-500 dark:text-slate-400">{row.note}</p>}
            {row.manual && <p data-testid="sources-manual-edit">
              {en ? 'Manually edited and not confirmed. Input source: ' : 'تعديل يدوي لسه ما اتأكدش. مصدر الإدخال: '}
              {row.manual.url ? <a href={row.manual.url} target="_blank" rel="noreferrer" className="break-words underline"><bdi dir="ltr">{row.manual.url}</bdi></a> : row.manual.note}
              {row.manual.date ? <> {' · '}{en ? 'recorded ' : 'اتسجل '}<bdi dir="auto">{arDate(row.manual.date)}</bdi></> : null}
            </p>}
            {row.lines.length > 0 && <div>
              <p className="font-bold">{en ? 'Document lines and the page that prints each one' : 'سطور الأوراق والصفحة اللي بتنشرها'} ({row.lines.length})</p>
              <ul className="mt-1 space-y-1">
                {row.lines.map((line, i) => <li key={i} className="rounded-lg bg-paper p-2 dark:bg-night">
                  <span>{line.text}</span>
                  {line.sources.length > 0
                    ? <span className="mt-1 block">{line.sources.map((src, j) => <a key={j} href={src.url} target="_blank" rel="noreferrer" className="me-2 break-words underline"><bdi dir="ltr">{hostOf(src.url)}</bdi></a>)}</span>
                    : <span className="mt-1 block text-amber-800 dark:text-amber-200">{en ? 'no page recorded for this line' : 'مفيش صفحة مسجلة للسطر ده'}</span>}
                </li>)}
              </ul>
            </div>}
            {row.fees.length > 0 && <div>
              <p className="font-bold">{en ? 'Fees and where each one was read' : 'الرسوم ومنين اتقرأت'} ({row.fees.length})</p>
              <ul className="mt-1 space-y-1">
                {row.fees.map((fee, i) => <li key={i} className="flex flex-wrap items-center gap-x-2">
                  <span className="font-bold">{fee.label || (en ? 'fee' : 'رسم')}</span>
                  {fee.url ? <a href={fee.url} target="_blank" rel="noreferrer" className="break-words underline"><bdi dir="ltr">{hostOf(fee.url)}</bdi></a> : <span className="text-amber-800 dark:text-amber-200">{en ? 'no page' : 'مفيش صفحة'}</span>}
                  {fee.date ? <span className="text-slate-500 dark:text-slate-400">{en ? 'reviewed ' : 'مُراجع '}<bdi dir="auto">{arDate(fee.date)}</bdi></span> : <span className="text-slate-500 dark:text-slate-400">{en ? 'no date' : 'مفيش تاريخ'}</span>}
                  {fee.state && <span className="block text-slate-500 dark:text-slate-400">{fee.state.badge}{' — '}{fee.state.line}</span>}
                </li>)}
              </ul>
            </div>}
          </div>
        </details>
      </li>)}
    </ul>
    {shown.length === 0 && <p data-testid="sources-empty">{en ? 'Nothing matches that search.' : 'مفيش حاجة بالبحث ده.'}</p>}
  </div>
}
